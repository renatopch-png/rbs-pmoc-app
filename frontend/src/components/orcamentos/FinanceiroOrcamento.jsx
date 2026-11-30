import { useEffect, useState } from "react";
import { addDoc, collection, deleteDoc, doc, getDocs, query, serverTimestamp, updateDoc, where, writeBatch } from "firebase/firestore";
import { ArrowUpRight, CheckCircle2, Trash2, X } from "lucide-react";
import { auth, db } from "../../services/firebase";
import { CATEGORIAS, FORMAS_PAGAMENTO, dataDoLancamento, deInputData, paraCentavos, paraInputData } from "../../lib/financeiro";
import { brl, numeroFmt, resumoPagamento } from "../../lib/orcamentos";

const CAMPO = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";
const TIPOS = ["Sinal", "Parcela", "Quitação"];

// Recebimentos do orçamento: cada um vira também uma ENTRADA no Financeiro.
export default function FinanceiroOrcamento({ o, aoFechar, aoSalvar, modoInicial = "receber" }) {
  const { total, recebido, saldo } = resumoPagamento(o);
  const recebimentos = o.recebimentos || [];
  const [form, setForm] = useState({
    tipo: recebido > 0 ? "Parcela" : "Sinal",
    valor: "",
    formaPagamento: "Pix",
    data: paraInputData(new Date()),
  });
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const mudar = (c, v) => setForm((f) => ({ ...f, [c]: v }));
  const [modo, setModo] = useState(modoInicial);
  const [gastos, setGastos] = useState([]);
  const [gForm, setGForm] = useState({ categoria: "Materiais", descricao: "", valor: "", formaPagamento: "Pix", data: paraInputData(new Date()) });
  const mudarG = (c, v) => setGForm((f) => ({ ...f, [c]: v }));
  const totalGastos = gastos.reduce((t, g) => t + paraCentavos(g.valor), 0) / 100;
  const lucro = Math.round((recebido - totalGastos) * 100) / 100;

  async function carregarGastos() {
    try {
      const snap = await getDocs(query(collection(db, "lancamentos"), where("orcamentoId", "==", o.id)));
      setGastos(snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((l) => l.tipo === "saida")
        .sort((a, b) => (dataDoLancamento(b) || 0) - (dataDoLancamento(a) || 0)));
      // Gastos lançados pela aba Gastos também contam: mantém o total do card em dia.
      const lista = snap.docs.map((d) => d.data()).filter((l) => l.tipo === "saida");
      const soma = lista.reduce((t, g) => t + paraCentavos(g.valor), 0) / 100;
      if (Math.abs(soma - (Number(o.valorGasto) || 0)) > 0.009) await sincronizarGasto(lista);
    } catch (e) {
      setErro("Não foi possível carregar os gastos: " + e.message);
    }
  }
  useEffect(() => { carregarGastos(); }, [o.id]); // eslint-disable-line

  async function sincronizarGasto(lista) {
    const soma = lista.reduce((t, g) => t + paraCentavos(g.valor), 0) / 100;
    await updateDoc(doc(db, "orcamentos", o.id), { valorGasto: soma }).catch(() => {});
  }

  async function salvarGasto(e) {
    e.preventDefault();
    const valor = Number(String(gForm.valor).replace(",", "."));
    if (!(valor > 0)) return setErro("Informe um valor maior que zero.");
    setSalvando(true);
    setErro("");
    try {
      const dados = {
        tipo: "saida",
        categoria: gForm.categoria,
        descricao: `${gForm.descricao.trim() || gForm.categoria} - Orç. #${numeroFmt(o.numero)} ${o.clienteNome}`,
        valor,
        data: deInputData(gForm.data),
        formaPagamento: gForm.formaPagamento,
        orcamentoId: o.id,
        criadoEm: serverTimestamp(),
        atualizadoEm: serverTimestamp(),
        criadoPor: auth.currentUser?.uid || null,
      };
      const ref = await addDoc(collection(db, "lancamentos"), dados);
      const lista = [{ id: ref.id, ...dados, data: dados.data }, ...gastos];
      setGastos(lista);
      await sincronizarGasto(lista);
      setGForm((f) => ({ ...f, descricao: "", valor: "" }));
    } catch (e2) {
      setErro("Não foi possível salvar o gasto: " + e2.message);
    } finally {
      setSalvando(false);
    }
  }

  async function removerGasto(g) {
    if (!window.confirm(`Excluir o gasto de ${brl(g.valor)}? Ele também sai do Financeiro.`)) return;
    try {
      await deleteDoc(doc(db, "lancamentos", g.id));
      const lista = gastos.filter((x) => x.id !== g.id);
      setGastos(lista);
      await sincronizarGasto(lista);
    } catch (e) {
      setErro("Não foi possível excluir: " + e.message);
    }
  }

  async function salvar(e) {
    e.preventDefault();
    const valor = Number(String(form.valor).replace(",", "."));
    if (!(valor > 0)) return setErro("Informe um valor maior que zero.");
    if (valor > saldo + 0.009 && !window.confirm(`O valor passa o saldo de ${brl(saldo)}. Lançar mesmo assim?`)) return;
    setSalvando(true);
    setErro("");
    try {
      const lote = writeBatch(db);
      const refLanc = doc(collection(db, "lancamentos"));
      const data = deInputData(form.data);
      lote.set(refLanc, {
        tipo: "entrada",
        descricao: `${form.tipo} - Orçamento #${numeroFmt(o.numero)} - ${o.clienteNome}`,
        categoria: "Serviços",
        valor,
        data,
        formaPagamento: form.formaPagamento,
        orcamentoId: o.id,
        criadoEm: serverTimestamp(),
        criadoPor: auth.currentUser?.uid || null,
      });
      const novo = { id: refLanc.id, lancamentoId: refLanc.id, tipo: form.tipo, valor, formaPagamento: form.formaPagamento, data: data.toISOString() };
      const lista = [...recebimentos, novo];
      const novoRecebido = Math.round(lista.reduce((t, r) => t + Math.round(Number(r.valor) * 100), 0)) / 100;
      const quitado = novoRecebido >= total - 0.009;
      const atualiza = { recebimentos: lista, valorRecebido: novoRecebido, situacaoPagamento: quitado ? "Pago" : "Parcial" };
      let concluir = false;
      if (quitado && o.status !== "Concluído") {
        concluir = window.confirm("Valor total recebido! Marcar o orçamento como CONCLUÍDO?");
        if (concluir) { atualiza.status = "Concluído"; atualiza.concluidoEm = serverTimestamp(); }
      }
      lote.update(doc(db, "orcamentos", o.id), atualiza);
      await lote.commit();
      aoSalvar();
    } catch (e2) {
      setErro("Não foi possível salvar: " + e2.message);
      setSalvando(false);
    }
  }

  async function remover(r) {
    if (!window.confirm(`Excluir o recebimento de ${brl(r.valor)}? Ele também sai do Financeiro.`)) return;
    try {
      const lista = recebimentos.filter((x) => x.id !== r.id);
      const novoRecebido = Math.round(lista.reduce((t, x) => t + Math.round(Number(x.valor) * 100), 0)) / 100;
      const lote = writeBatch(db);
      if (r.lancamentoId) lote.delete(doc(db, "lancamentos", r.lancamentoId));
      lote.update(doc(db, "orcamentos", o.id), {
        recebimentos: lista,
        valorRecebido: novoRecebido,
        situacaoPagamento: novoRecebido <= 0 ? "Pendente" : novoRecebido >= total - 0.009 ? "Pago" : "Parcial",
      });
      await lote.commit();
      aoSalvar();
    } catch (e) {
      setErro("Não foi possível excluir: " + e.message);
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Financeiro do orçamento" className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
      <div className="max-h-[92vh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-2xl bg-white p-5 sm:rounded-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-rbs-navy">Financeiro • #{numeroFmt(o.numero)}</h2>
          <button type="button" aria-label="Fechar" onClick={aoFechar} className="p-1 text-slate-500"><X size={20} /></button>
        </div>
        <p className="truncate text-sm font-semibold text-slate-600">{o.clienteNome}</p>

        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl bg-slate-50 p-2"><p className="text-xs text-slate-500">Valor do serviço</p><p className="text-sm font-extrabold text-rbs-navy">{brl(total)}</p></div>
          <div className="rounded-xl bg-amber-50 p-2"><p className="text-xs text-amber-700">Falta receber</p><p className="text-sm font-extrabold text-amber-700">{brl(saldo)}</p></div>
          <div className="rounded-xl bg-emerald-50 p-2"><p className="text-xs text-emerald-700">Recebido</p><p className="text-sm font-extrabold text-emerald-700">{brl(recebido)}</p></div>
          <div className="rounded-xl bg-red-50 p-2"><p className="text-xs text-red-700">Gastos</p><p className="text-sm font-extrabold text-red-600">- {brl(totalGastos)}</p></div>
        </div>
        <div className={`rounded-xl p-3 text-center ${lucro >= 0 ? "bg-blue-50" : "bg-red-100"}`}>
          <p className="text-xs font-semibold text-slate-600">Lucro até agora (recebido − gastos)</p>
          <p className={`text-xl font-extrabold ${lucro >= 0 ? "text-rbs-navy" : "text-red-700"}`}>{brl(lucro)}</p>
        </div>
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
          <button type="button" aria-pressed={modo === "receber"} onClick={() => setModo("receber")} className={`rounded-lg py-2 text-sm font-bold ${modo === "receber" ? "bg-emerald-600 text-white" : "text-slate-700"}`}>Recebimentos</button>
          <button type="button" aria-pressed={modo === "gasto"} onClick={() => setModo("gasto")} className={`rounded-lg py-2 text-sm font-bold ${modo === "gasto" ? "bg-red-600 text-white" : "text-slate-700"}`}>Gastos da obra</button>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full bg-emerald-500" style={{ width: `${total > 0 ? Math.min(100, (recebido / total) * 100) : 0}%` }} />
        </div>

        {modo === "receber" && <>
        {recebimentos.length > 0 && (
          <ul className="space-y-1">
            {recebimentos.map((r) => (
              <li key={r.id} className="flex items-center gap-2 rounded-lg border border-slate-100 px-3 py-2 text-sm">
                <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                <span className="flex-1"><b>{r.tipo}</b> • {r.formaPagamento} • {new Date(r.data).toLocaleDateString("pt-BR")}</span>
                <b className="text-emerald-700">{brl(r.valor)}</b>
                <button type="button" aria-label="Excluir recebimento" onClick={() => remover(r)} className="p-1 text-red-500"><Trash2 size={15} /></button>
              </li>
            ))}
          </ul>
        )}

        {saldo > 0.009 ? (
          <form onSubmit={salvar} className="space-y-3 rounded-xl border border-slate-200 p-3">
            <p className="text-sm font-extrabold text-rbs-navy">Registrar recebimento</p>
            <div className="grid grid-cols-3 gap-1">
              {TIPOS.map((t) => (
                <button key={t} type="button" aria-pressed={form.tipo === t}
                  onClick={() => setForm((f) => ({ ...f, tipo: t, valor: t === "Quitação" ? saldo.toFixed(2) : f.valor }))}
                  className={`rounded-lg py-2 text-sm font-bold ${form.tipo === t ? "bg-rbs text-white" : "bg-slate-100 text-slate-700"}`}>{t}</button>
              ))}
            </div>
            <label className="block text-sm font-semibold text-slate-700">Valor (R$)
              <input inputMode="decimal" className={`${CAMPO} mt-1`} value={form.valor} onChange={(e) => mudar("valor", e.target.value)} placeholder="0,00" />
            </label>
            <div className="flex flex-wrap gap-1">
              <button type="button" onClick={() => mudar("valor", (total * 0.5).toFixed(2))} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">50% ({brl(total * 0.5)})</button>
              <button type="button" onClick={() => setForm((f) => ({ ...f, tipo: "Quitação", valor: saldo.toFixed(2) }))} className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">Saldo total ({brl(saldo)})</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-sm font-semibold text-slate-700">Forma
                <select className={`${CAMPO} mt-1 font-normal`} value={form.formaPagamento} onChange={(e) => mudar("formaPagamento", e.target.value)}>
                  {FORMAS_PAGAMENTO.map((f) => <option key={f}>{f}</option>)}
                </select>
              </label>
              <label className="block text-sm font-semibold text-slate-700">Data
                <input type="date" className={`${CAMPO} mt-1 font-normal`} value={form.data} onChange={(e) => mudar("data", e.target.value)} />
              </label>
            </div>
            <button disabled={salvando} className="w-full rounded-lg bg-emerald-600 py-2.5 text-sm font-bold text-white disabled:opacity-50">
              {salvando ? "Salvando..." : "Salvar recebimento"}
            </button>
          </form>
        ) : (
          <p className="rounded-lg bg-emerald-50 p-3 text-center text-sm font-bold text-emerald-800">✅ Orçamento totalmente pago</p>
        )}
        </>}

        {modo === "gasto" && <>
          {gastos.length > 0 && (
            <ul className="space-y-1">
              {gastos.map((g) => (
                <li key={g.id} className="flex items-center gap-2 rounded-lg border border-slate-100 px-3 py-2 text-sm">
                  <ArrowUpRight size={16} className="shrink-0 text-red-600" />
                  <span className="min-w-0 flex-1"><b>{g.categoria}</b> • {dataDoLancamento(g)?.toLocaleDateString("pt-BR")}
                    <span className="block truncate text-xs text-slate-500">{g.descricao}</span></span>
                  <b className="text-red-600">{brl(g.valor)}</b>
                  <button type="button" aria-label="Excluir gasto" onClick={() => removerGasto(g)} className="p-1 text-red-500"><Trash2 size={15} /></button>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={salvarGasto} className="space-y-3 rounded-xl border border-slate-200 p-3">
            <p className="text-sm font-extrabold text-rbs-navy">Registrar gasto desta obra</p>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIAS.saida.map((c) => (
                <button key={c} type="button" aria-pressed={gForm.categoria === c} onClick={() => mudarG("categoria", c)}
                  className={`rounded-full px-2.5 py-1 text-xs font-bold ${gForm.categoria === c ? "bg-red-600 text-white" : "bg-slate-100 text-slate-700"}`}>{c}</button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-sm font-semibold text-slate-700">Valor (R$)
                <input inputMode="decimal" className={`${CAMPO} mt-1`} placeholder="0,00" value={gForm.valor} onChange={(e) => mudarG("valor", e.target.value)} />
              </label>
              <label className="block text-sm font-semibold text-slate-700">Data
                <input type="date" className={`${CAMPO} mt-1 font-normal`} value={gForm.data} onChange={(e) => mudarG("data", e.target.value)} />
              </label>
            </div>
            <label className="block text-sm font-semibold text-slate-700">Descrição (opcional)
              <input className={`${CAMPO} mt-1 font-normal`} placeholder="Ex.: cabo 6 mm², disjuntor, gás" value={gForm.descricao} onChange={(e) => mudarG("descricao", e.target.value)} />
            </label>
            <label className="block text-sm font-semibold text-slate-700">Forma
              <select className={`${CAMPO} mt-1 font-normal`} value={gForm.formaPagamento} onChange={(e) => mudarG("formaPagamento", e.target.value)}>
                {FORMAS_PAGAMENTO.map((f) => <option key={f}>{f}</option>)}
              </select>
            </label>
            <button disabled={salvando} className="w-full rounded-lg bg-red-600 py-2.5 text-sm font-bold text-white disabled:opacity-50">
              {salvando ? "Salvando..." : "Salvar gasto"}
            </button>
          </form>
        </>}
        {erro && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm font-semibold text-red-800">{erro}</p>}
        <p className="text-xs text-slate-500">Recebimentos e gastos entram automaticamente no Financeiro (entradas e saídas).</p>
      </div>
    </div>
  );
}
