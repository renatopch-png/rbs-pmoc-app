import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { db } from "../../services/firebase";
import {
  collection, addDoc, getDocs, deleteDoc, doc,
  updateDoc, orderBy, query, serverTimestamp, where,
} from "firebase/firestore";
import {
  buscarCNPJ, buscarCEP, montarEndereco, formatarCNPJ, formatarCEP, soDigitos,
} from "../../lib/consultaCadastro";

const FORM_VAZIO = {
  nome: "", edificio: "", endereco: "", contato: "", telefone: "",
  cnpj: "", razaoSocial: "", cep: "",
};

export default function ListaClientes() {
  const [clientes, setClientes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [form, setForm] = useState(FORM_VAZIO);
  const [busca, setBusca] = useState("");
  // Número e complemento só servem para montar o endereço a partir do CEP.
  const [numero, setNumero] = useState("");
  const [complemento, setComplemento] = useState("");
  const [consulta, setConsulta] = useState({ tipo: "", msg: "", carregando: "" });

  async function carregar() {
    setCarregando(true);
    const q = query(collection(db, "clientes"), orderBy("nome"));
    const snap = await getDocs(q);
    setClientes(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    setCarregando(false);
  }

  useEffect(() => { carregar(); }, []);

  function limparConsulta() {
    setNumero("");
    setComplemento("");
    setConsulta({ tipo: "", msg: "", carregando: "" });
  }

  function abrirNovo() {
    setForm(FORM_VAZIO);
    limparConsulta();
    setEditandoId(null);
    setMostrarForm(true);
  }

  function abrirEdicao(cliente) {
    setForm({
      nome: cliente.nome || "",
      edificio: cliente.edificio || "",
      endereco: cliente.endereco || "",
      contato: cliente.contato || "",
      telefone: cliente.telefone || "",
      cnpj: cliente.cnpj || "",
      razaoSocial: cliente.razaoSocial || "",
      cep: cliente.cep || "",
    });
    limparConsulta();
    setEditandoId(cliente.id);
    setMostrarForm(true);
  }

  async function consultarCNPJ() {
    setConsulta({ tipo: "", msg: "", carregando: "cnpj" });
    try {
      const d = await buscarCNPJ(form.cnpj);
      setForm((f) => ({
        ...f,
        cnpj: formatarCNPJ(f.cnpj),
        razaoSocial: d.razaoSocial,
        // Não apaga o que já foi digitado: só preenche campos vazios.
        nome: f.nome.trim() ? f.nome : d.nomeFantasia || d.razaoSocial,
        telefone: f.telefone.trim() ? f.telefone : d.telefone,
        endereco: d.endereco || f.endereco,
        cep: d.cep || f.cep,
      }));
      const ativa = !d.situacao || d.situacao.toUpperCase() === "ATIVA";
      setConsulta({
        tipo: ativa ? "ok" : "aviso",
        msg: ativa
          ? `✅ Dados da Receita preenchidos: ${d.razaoSocial}`
          : `⚠️ Atenção: situação do CNPJ na Receita é "${d.situacao}". Dados preenchidos mesmo assim.`,
        carregando: "",
      });
    } catch (e) {
      setConsulta({ tipo: "erro", msg: e.message, carregando: "" });
    }
  }

  async function consultarCEP() {
    setConsulta({ tipo: "", msg: "", carregando: "cep" });
    try {
      const d = await buscarCEP(form.cep);
      setForm((f) => ({
        ...f,
        cep: formatarCEP(d.cep),
        endereco: montarEndereco({ ...d, numero: numero.trim(), complemento: complemento.trim() }),
      }));
      setConsulta({
        tipo: "ok",
        msg: numero.trim()
          ? "✅ Endereço preenchido pelo CEP."
          : "✅ Endereço preenchido. Dica: digite o número antes de buscar para ele entrar no endereço.",
        carregando: "",
      });
    } catch (e) {
      setConsulta({ tipo: "erro", msg: e.message, carregando: "" });
    }
  }

  async function salvar() {
    if (!form.nome.trim()) return;
    const dados = {
      ...form,
      cnpj: soDigitos(form.cnpj) ? formatarCNPJ(form.cnpj) : "",
      cep: soDigitos(form.cep) ? formatarCEP(form.cep) : "",
    };
    if (editandoId) {
      await updateDoc(doc(db, "clientes", editandoId), dados);
    } else {
      // Em cliente novo, campos opcionais vazios não são gravados.
      const novo = Object.fromEntries(
        Object.entries(dados).filter(([k, v]) => !["cnpj", "razaoSocial", "cep"].includes(k) || v)
      );
      await addDoc(collection(db, "clientes"), {
        ...novo,
        criadoEm: serverTimestamp(),
      });
    }
    setMostrarForm(false);
    carregar();
  }

  async function excluir(id) {
    // Evita deixar equipamentos e contratos "órfãos" (sem cliente).
    const [eqs, contratos] = await Promise.all([
      getDocs(query(collection(db, "equipamentos"), where("clienteId", "==", id))),
      getDocs(query(collection(db, "preventivos"), where("clienteId", "==", id))).catch(() => ({ size: 0 })),
    ]);
    const vinculos = [eqs.size && `${eqs.size} equipamento(s)`, contratos.size && `${contratos.size} contrato(s)`].filter(Boolean);
    const aviso = vinculos.length
      ? `Este cliente tem ${vinculos.join(" e ")} vinculados. Eles ficarão sem cliente.\n\nExcluir mesmo assim?`
      : "Excluir este cliente?";
    if (!confirm(aviso)) return;
    await deleteDoc(doc(db, "clientes", id));
    carregar();
  }

  const termo = busca.trim().toLowerCase();
  const termoDig = soDigitos(busca);
  const filtrados = !termo
    ? clientes
    : clientes.filter((c) =>
        [c.nome, c.razaoSocial, c.edificio, c.endereco, c.contato]
          .some((v) => String(v || "").toLowerCase().includes(termo))
        || (termoDig.length >= 3 && soDigitos(c.cnpj).includes(termoDig))
      );

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold text-rbs">Clientes e Edifícios</h1>
        <button
          onClick={abrirNovo}
          className="bg-rbs text-white rounded-lg px-4 py-2 text-sm font-semibold"
        >
          + Novo Cliente
        </button>
      </div>

      {mostrarForm && (
        <div className="bg-white rounded-xl shadow p-5 mb-4 space-y-3">
          {/* Busca automática: CNPJ na Receita e endereço pelo CEP */}
          <div className="rounded-lg bg-blue-50 border border-blue-100 p-3 space-y-2">
            <p className="text-xs font-semibold text-rbs">⚡ Preencher automático</p>
            <div className="flex gap-2">
              <input
                className="flex-1 min-w-0 border rounded-lg p-2 text-sm bg-white"
                placeholder="CNPJ da empresa"
                inputMode="numeric"
                value={form.cnpj}
                onChange={(e) => setForm({ ...form, cnpj: formatarCNPJ(e.target.value) })}
              />
              <button
                type="button"
                onClick={consultarCNPJ}
                disabled={soDigitos(form.cnpj).length !== 14 || !!consulta.carregando}
                className="bg-rbs text-white rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap disabled:opacity-40"
              >
                {consulta.carregando === "cnpj" ? "Buscando..." : "🔎 Buscar CNPJ"}
              </button>
            </div>
            <div className="flex gap-2">
              <input
                className="w-28 border rounded-lg p-2 text-sm bg-white"
                placeholder="CEP"
                inputMode="numeric"
                value={form.cep}
                onChange={(e) => setForm({ ...form, cep: formatarCEP(e.target.value) })}
              />
              <input
                className="w-16 border rounded-lg p-2 text-sm bg-white"
                placeholder="Nº"
                value={numero}
                onChange={(e) => setNumero(e.target.value)}
              />
              <input
                className="flex-1 min-w-0 border rounded-lg p-2 text-sm bg-white"
                placeholder="Compl."
                value={complemento}
                onChange={(e) => setComplemento(e.target.value)}
              />
            </div>
            <button
              type="button"
              onClick={consultarCEP}
              disabled={soDigitos(form.cep).length !== 8 || !!consulta.carregando}
              className="w-full border border-rbs text-rbs bg-white rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-40"
            >
              {consulta.carregando === "cep" ? "Buscando..." : "📍 Preencher endereço pelo CEP"}
            </button>
            {consulta.msg && (
              <p
                className={`text-xs ${
                  consulta.tipo === "erro" ? "text-red-600" : consulta.tipo === "aviso" ? "text-amber-700" : "text-green-700"
                }`}
              >
                {consulta.msg}
              </p>
            )}
          </div>
          <input
            className="w-full border rounded-lg p-2 text-sm"
            placeholder="Nome do cliente / empresa"
            value={form.nome}
            onChange={(e) => setForm({ ...form, nome: e.target.value })}
          />
          <input
            className="w-full border rounded-lg p-2 text-sm"
            placeholder="Razão social (opcional)"
            value={form.razaoSocial}
            onChange={(e) => setForm({ ...form, razaoSocial: e.target.value })}
          />
          <input
            className="w-full border rounded-lg p-2 text-sm"
            placeholder="Edifício / ambiente"
            value={form.edificio}
            onChange={(e) => setForm({ ...form, edificio: e.target.value })}
          />
          <input
            className="w-full border rounded-lg p-2 text-sm"
            placeholder="Endereço"
            value={form.endereco}
            onChange={(e) => setForm({ ...form, endereco: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              className="border rounded-lg p-2 text-sm"
              placeholder="Contato (nome)"
              value={form.contato}
              onChange={(e) => setForm({ ...form, contato: e.target.value })}
            />
            <input
              className="border rounded-lg p-2 text-sm"
              placeholder="Telefone"
              value={form.telefone}
              onChange={(e) => setForm({ ...form, telefone: e.target.value })}
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={salvar}
              className="bg-rbs text-white rounded-lg px-4 py-2 text-sm font-semibold"
            >
              Salvar
            </button>
            <button
              onClick={() => setMostrarForm(false)}
              className="border rounded-lg px-4 py-2 text-sm"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {clientes.length > 5 && (
        <input
          className="w-full border rounded-lg p-2 text-sm mb-3 bg-white"
          placeholder="🔍 Procurar por nome, CNPJ ou endereço"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      )}

      <div className="bg-white rounded-xl shadow">
        {carregando && <p className="p-5 text-sm text-gray-500">Carregando...</p>}
        {!carregando && clientes.length === 0 && (
          <p className="p-5 text-sm text-gray-500">Nenhum cliente cadastrado ainda.</p>
        )}
        {!carregando && clientes.length > 0 && filtrados.length === 0 && (
          <p className="p-5 text-sm text-gray-500">Nenhum cliente encontrado para “{busca}”.</p>
        )}
        {filtrados.map((c) => (
          <div key={c.id} className="p-4 border-b last:border-0 flex justify-between items-center">
            <div>
              <p className="font-semibold text-sm">{c.nome}</p>
              <p className="text-xs text-gray-500">
                {c.edificio} {c.endereco && `— ${c.endereco}`}
              </p>
              {c.cnpj && <p className="text-xs text-gray-400">CNPJ {c.cnpj}</p>}
            </div>
            <div className="flex gap-2">
              <Link
                to={`/manutencoes?cliente=${c.id}`}
                className="text-xs text-sky-700 font-semibold"
              >
                🔧 Manutenções
              </Link>
              <Link
                to={`/relatorios/pmoc-consolidado/${c.id}`}
                className="text-xs text-blue-800 font-semibold"
              >
                📄 PMOC Consolidado
              </Link>
              <button
                onClick={() => abrirEdicao(c)}
                className="text-xs text-rbs font-semibold"
              >
                Editar
              </button>
              <button
                onClick={() => excluir(c.id)}
                className="text-xs text-red-600 font-semibold"
              >
                Excluir
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
