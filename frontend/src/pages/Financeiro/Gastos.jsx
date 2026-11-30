import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { auth, db } from "../../services/firebase";
import { useAuth } from "../../context/AuthContext";
import { brl, numeroFmt } from "../../lib/orcamentos";
import { lerColecao } from "../../lib/modulos";
import { CATEGORIAS, FORMAS_PAGAMENTO, dataDoLancamento, deInputData, paraCentavos, paraInputData } from "../../lib/financeiro";
import LancamentoForm from "./LancamentoForm";
import { useFinanceiro, useOcultarValores } from "./useFinanceiro";

const CAMPO = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";
const NOME_MES = (d) => d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

const vazio = () => ({ categoria: "", descricao: "", valor: "", data: paraInputData(new Date()), formaPagamento: "Pix", orcamentoId: "" });

export default function Gastos() {
  const { isAdmin } = useAuth();
  const { lancamentos, carregando, erro, recarregar } = useFinanceiro();
  const [ocultar] = useOcultarValores();
  const [form, setForm] = useState(vazio);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [ok, setOk] = useState("");
  const [desvioMes, setDesvioMes] = useState(0);
  const [editar, setEditar] = useState(null);
  const [orcamentos, setOrcamentos] = useState([]);
  const mudar = (c, v) => setForm((f) => ({ ...f, [c]: v }));
  const v = (x) => (ocultar ? "R$ •••••" : brl(x));

  useEffect(() => {
    lerColecao("orcamentos").then((l) => setOrcamentos(
      l.filter((o) => o.status === "Aprovado" || o.status === "Concluído").sort((a, b) => (b.numero || 0) - (a.numero || 0)),
    )).catch(() => {});
  }, []);

  const ref = new Date();
  const mesInicio = new Date(ref.getFullYear(), ref.getMonth() + desvioMes, 1);
  const mesFim = new Date(ref.getFullYear(), ref.getMonth() + desvioMes + 1, 1);

  const gastosMes = useMemo(() => lancamentos.filter((l) => {
    const d = dataDoLancamento(l);
    return l.tipo === "saida" && d && d >= mesInicio && d < mesFim;
  }), [lancamentos, desvioMes]); // eslint-disable-line

  const total = gastosMes.reduce((t, l) => t + paraCentavos(l.valor), 0) / 100;
  const porCategoria = useMemo(() => {
    const m = {};
    gastosMes.forEach((l) => { m[l.categoria || "Outros"] = (m[l.categoria || "Outros"] || 0) + paraCentavos(l.valor); });
    return Object.entries(m).map(([c, cent]) => [c, cent / 100]).sort((a, b) => b[1] - a[1]);
  }, [gastosMes]);

  async function salvar(e) {
    e.preventDefault();
    const valor = Number(String(form.valor).replace(",", "."));
    if (!form.categoria) return setAviso("Escolha a categoria do gasto.");
    if (!(valor > 0)) return setAviso("Informe um valor maior que zero.");
    setSalvando(true);
    setAviso("");
    const orc = orcamentos.find((o) => o.id === form.orcamentoId);
    try {
      await addDoc(collection(db, "lancamentos"), {
        tipo: "saida",
        categoria: form.categoria,
        descricao: form.descricao.trim() || form.categoria + (orc ? ` - Orç. #${numeroFmt(orc.numero)} ${orc.clienteNome}` : ""),
        valor,
        data: deInputData(form.data),
        formaPagamento: form.formaPagamento,
        orcamentoId: orc?.id || null,
        criadoEm: serverTimestamp(),
        atualizadoEm: serverTimestamp(),
        criadoPor: auth.currentUser?.uid || null,
      });
      setOk(`Gasto de ${brl(valor)} lançado ✅`);
      setForm((f) => ({ ...vazio(), data: f.data, formaPagamento: f.formaPagamento }));
      setTimeout(() => setOk(""), 3000);
      recarregar();
    } catch (e2) {
      setAviso("Não foi possível salvar: " + e2.message);
    } finally {
      setSalvando(false);
    }
  }

  if (!isAdmin) return <div className="mx-auto mt-10 max-w-md rounded-2xl bg-white p-8 text-center text-sm text-gray-600 shadow-sm">O Financeiro é restrito ao administrador.</div>;

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <header className="flex items-center gap-2">
        <Link to="/financeiro" aria-label="Voltar" className="rounded-full bg-white p-2 text-slate-600 shadow-sm"><ArrowLeft size={18} /></Link>
        <div>
          <h1 className="text-2xl font-extrabold text-rbs-navy">Gastos</h1>
          <p className="text-sm text-slate-500">Lance materiais, combustível e demais despesas</p>
        </div>
      </header>

      <form onSubmit={salvar} className="space-y-3 rounded-2xl bg-white p-4 shadow-sm">
        <p className="font-extrabold text-rbs-navy">Lançar gasto</p>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIAS.saida.map((c) => (
            <button key={c} type="button" aria-pressed={form.categoria === c} onClick={() => mudar("categoria", c)}
              className={`rounded-full px-3 py-1.5 text-xs font-bold ${form.categoria === c ? "bg-red-600 text-white" : "bg-slate-100 text-slate-700"}`}>{c}</button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-xs font-semibold text-slate-600">Valor (R$)
            <input inputMode="decimal" className={`${CAMPO} mt-1 text-base font-bold`} placeholder="0,00" value={form.valor} onChange={(e) => mudar("valor", e.target.value)} />
          </label>
          <label className="block text-xs font-semibold text-slate-600">Data
            <input type="date" className={`${CAMPO} mt-1`} value={form.data} onChange={(e) => mudar("data", e.target.value)} />
          </label>
        </div>
        <label className="block text-xs font-semibold text-slate-600">Descrição (opcional)
          <input className={`${CAMPO} mt-1`} placeholder="Ex.: 2 kg de R-410A, tubo 1/4 x 3/8" value={form.descricao} onChange={(e) => mudar("descricao", e.target.value)} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-xs font-semibold text-slate-600">Pagamento
            <select className={`${CAMPO} mt-1`} value={form.formaPagamento} onChange={(e) => mudar("formaPagamento", e.target.value)}>
              {FORMAS_PAGAMENTO.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
          <label className="block text-xs font-semibold text-slate-600">Obra / orçamento (opcional)
            <select className={`${CAMPO} mt-1`} value={form.orcamentoId} onChange={(e) => mudar("orcamentoId", e.target.value)}>
              <option value="">Nenhum</option>
              {orcamentos.map((o) => <option key={o.id} value={o.id}>#{numeroFmt(o.numero)} {o.clienteNome}</option>)}
            </select>
          </label>
        </div>
        {(aviso || erro) && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm font-semibold text-red-800">{aviso || erro}</p>}
        {ok && <p className="rounded-lg bg-emerald-50 p-2 text-sm font-semibold text-emerald-800">{ok}</p>}
        <button disabled={salvando} className="w-full rounded-xl bg-gradient-to-br from-red-500 to-red-700 py-3 text-sm font-bold text-white disabled:opacity-50">
          {salvando ? "Salvando..." : "Salvar gasto"}
        </button>
      </form>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <button aria-label="Mês anterior" onClick={() => setDesvioMes((m) => m - 1)} className="rounded-lg bg-slate-100 p-2"><ChevronLeft size={18} /></button>
          <div className="text-center">
            <p className="text-sm font-bold capitalize text-rbs-navy">{NOME_MES(mesInicio)}</p>
            <p className="text-2xl font-extrabold text-red-600">{v(total)}</p>
            <p className="text-xs text-slate-500">{gastosMes.length} gasto(s)</p>
          </div>
          <button aria-label="Próximo mês" onClick={() => setDesvioMes((m) => m + 1)} className="rounded-lg bg-slate-100 p-2"><ChevronRight size={18} /></button>
        </div>
        {porCategoria.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {porCategoria.map(([c, val]) => (
              <li key={c} className="text-sm">
                <div className="flex justify-between"><span className="font-semibold text-slate-700">{c}</span><b className="text-red-600">{v(val)}</b></div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-red-500" style={{ width: `${total > 0 ? (val / total) * 100 : 0}%` }} /></div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="mb-2 font-extrabold text-rbs-navy">Gastos do mês</h2>
        {carregando ? <p className="text-sm text-slate-500">Carregando...</p> : gastosMes.length === 0 ? (
          <p className="py-3 text-center text-sm text-slate-500">Nenhum gasto neste mês.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {gastosMes.map((l) => (
              <li key={l.id}>
                <button onClick={() => setEditar(l)} className="flex w-full items-center gap-2 py-2 text-left">
                  <ArrowUpRight size={18} className="shrink-0 text-red-600" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-rbs-navy">{l.descricao}</span>
                    <span className="text-xs text-slate-500">{l.categoria} • {l.formaPagamento} • {dataDoLancamento(l)?.toLocaleDateString("pt-BR")}</span>
                  </span>
                  <span className="text-sm font-extrabold text-red-600">{ocultar ? "•••••" : `- ${brl(l.valor)}`}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {editar && <LancamentoForm inicial={editar} aoFechar={() => setEditar(null)} aoSalvar={() => { setEditar(null); recarregar(); }} />}
    </div>
  );
}
