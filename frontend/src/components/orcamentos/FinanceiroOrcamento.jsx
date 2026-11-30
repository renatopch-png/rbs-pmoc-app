import { useState } from "react";
import { collection, doc, serverTimestamp, writeBatch } from "firebase/firestore";
import { CheckCircle2, Trash2, X } from "lucide-react";
import { auth, db } from "../../services/firebase";
import { FORMAS_PAGAMENTO, deInputData, paraInputData } from "../../lib/financeiro";
import { brl, numeroFmt, resumoPagamento } from "../../lib/orcamentos";

const CAMPO = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm";
const TIPOS = ["Sinal", "Parcela", "Quitação"];

// Recebimentos do orçamento: cada um vira também uma ENTRADA no Financeiro.
export default function FinanceiroOrcamento({ o, aoFechar, aoSalvar }) {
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

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-slate-50 p-2"><p className="text-xs text-slate-500">Total</p><p className="text-sm font-extrabold text-rbs-navy">{brl(total)}</p></div>
          <div className="rounded-xl bg-emerald-50 p-2"><p className="text-xs text-emerald-700">Recebido</p><p className="text-sm font-extrabold text-emerald-700">{brl(recebido)}</p></div>
          <div className="rounded-xl bg-amber-50 p-2"><p className="text-xs text-amber-700">Falta</p><p className="text-sm font-extrabold text-amber-700">{brl(saldo)}</p></div>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full bg-emerald-500" style={{ width: `${total > 0 ? Math.min(100, (recebido / total) * 100) : 0}%` }} />
        </div>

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
        {erro && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm font-semibold text-red-800">{erro}</p>}
        <p className="text-xs text-slate-500">Cada recebimento entra automaticamente como entrada no Financeiro.</p>
      </div>
    </div>
  );
}
