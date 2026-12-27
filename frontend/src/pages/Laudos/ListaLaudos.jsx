import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FileText, Plus } from "lucide-react";
import { modulo } from "../../data/menu";
import { numeroFmt } from "../../lib/orcamentos";
import { CORES_LAUDO, TIPOS_LAUDO, TIPO_QAI } from "../../lib/laudos";
import { dataBR, diasAte, lerColecao } from "../../lib/modulos";

// Só o relatório de qualidade do ar mais recente de cada cliente avisa o vencimento.
function avisoQAI(l, lista) {
  if (l.tipo !== TIPO_QAI || !l.proximaAnalise) return null;
  const maisNovo = lista.find((x) => x.tipo === TIPO_QAI && (x.clienteId ? x.clienteId === l.clienteId : x.clienteNome === l.clienteNome));
  if (maisNovo && maisNovo.id !== l.id) return null;
  const dias = diasAte(l.proximaAnalise);
  if (dias === null) return null;
  if (dias < 0) return { cor: "bg-red-100 text-red-700", texto: `Análise do ar vencida há ${-dias} dia(s)` };
  if (dias <= 30) return { cor: "bg-amber-100 text-amber-800", texto: `Nova análise do ar em ${dias} dia(s)` };
  return { cor: "bg-blue-50 text-rbs", texto: `Próxima análise: ${dataBR(l.proximaAnalise)}` };
}
import { BOTAO, Badge, Busca, CAMPO, Cabecalho, Vazio } from "../../components/ui";

const MOD = modulo("/laudos");

export default function ListaLaudos() {
  const [lista, setLista] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState("");

  useEffect(() => {
    lerColecao("laudos").then((l) => {
      setLista(l.sort((a, b) => (b.numero || 0) - (a.numero || 0)));
      setCarregando(false);
    });
  }, []);

  const termo = busca.trim().toLowerCase();
  const vencidasQAI = lista.filter((l) => avisoQAI(l, lista)?.cor.includes("red")).length;
  const visiveis = lista.filter((l) => (!tipo || l.tipo === tipo)
    && (!termo || [l.clienteNome, l.assunto, l.equipamentoNome, String(l.numero)].some((t) => (t || "").toLowerCase().includes(termo))));

  return (
    <div className="mx-auto max-w-5xl space-y-3">
      <Cabecalho modulo={MOD} subtitulo="Laudos, pareceres e relatórios de visita em PDF">
        <Link to="/laudos/novo" className={BOTAO}><Plus size={16} /> Novo relatório</Link>
      </Cabecalho>

      {vencidasQAI > 0 && (
        <button type="button" onClick={() => setTipo(TIPO_QAI)} className="w-full rounded-2xl bg-red-50 p-3 text-left text-sm font-bold text-red-700">
          ⚠️ {vencidasQAI} cliente(s) com a análise de qualidade do ar (RE-9) vencida. Toque para ver.
        </button>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <Busca valor={busca} aoMudar={setBusca} placeholder="Buscar cliente, assunto, nº..." />
        <select aria-label="Tipo" className={`${CAMPO} sm:w-72`} value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="">Todos os tipos</option>
          {TIPOS_LAUDO.map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>

      {carregando ? <p className="text-sm text-slate-500">Carregando...</p> : visiveis.length === 0 ? (
        <Vazio>Nenhum relatório técnico ainda. Crie o primeiro em <b>Novo relatório</b>.</Vazio>
      ) : (
        <ul className="space-y-2">
          {visiveis.map((l) => {
            const aviso = avisoQAI(l, lista);
            return (
            <li key={l.id}>
              <Link to={`/laudos/${l.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm transition hover:shadow-md">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700"><FileText size={20} /></span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-bold text-rbs-navy">
                    #{numeroFmt(l.numero)} <span className="truncate">{l.clienteNome}</span>
                    <Badge cor={CORES_LAUDO[l.status] || CORES_LAUDO.Rascunho}>{l.status || "Rascunho"}</Badge>
                  </p>
                  <p className="truncate text-sm text-slate-700">{l.assunto || l.tipo}</p>
                  <p className="text-xs text-slate-500">{l.tipo} • {dataBR(l.dataVisita)}{l.tecnico && ` • ${l.tecnico}`}</p>
                  {aviso && <p className="mt-1"><Badge cor={aviso.cor}>{aviso.texto}</Badge></p>}
                </div>
              </Link>
            </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
