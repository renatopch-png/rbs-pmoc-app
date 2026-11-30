import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { deleteDoc, doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { CalendarClock, ChevronDown, ChevronRight, ChevronUp, ArrowUpRight, Eye, FileText, HandCoins, ReceiptText, RefreshCw, RotateCcw, ShieldCheck, Trash2, Wrench } from "lucide-react";
import { db } from "../../services/firebase";
import { useAuth } from "../../context/AuthContext";
import { paraData } from "../../lib/agenda";
import { CORES_STATUS, STATUS, brl, numeroFmt, resumoPagamento } from "../../lib/orcamentos";
import FinanceiroOrcamento from "./FinanceiroOrcamento";

function Acao({ icone: Icone, rotulo, cor, ...props }) {
  return (
    <button {...props} className="flex flex-1 items-center justify-center gap-2 rounded-lg p-2 text-sm font-bold text-rbs-navy hover:bg-slate-50">
      <span className={`flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br text-white ${cor}`}><Icone size={15} /></span>
      {rotulo}
    </button>
  );
}

export default function LinhaOrcamento({ o, ocultarValor = false, aoMudar }) {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState("");
  const fechado = o.status === "Aprovado" || o.status === "Concluído";
  const Seta = aberto ? ChevronUp : ChevronDown;
  const [mudandoStatus, setMudandoStatus] = useState(false);
  const [financeiro, setFinanceiro] = useState(null);
  const { recebido, saldo } = resumoPagamento(o);

  async function mudarStatus(novo) {
    if (novo === o.status) return setMudandoStatus(false);
    if (novo === "Concluído" && saldo > 0.009 && !window.confirm(`Ainda faltam ${brl(saldo)} a receber. Concluir mesmo assim?`)) return;
    try {
      const dados = { status: novo };
      if (novo === "Concluído") dados.concluidoEm = serverTimestamp();
      if (novo === "Aprovado" && !o.aprovadoEm) dados.aprovadoEm = serverTimestamp();
      await updateDoc(doc(db, "orcamentos", o.id), dados);
      setMudandoStatus(false);
      aoMudar();
    } catch (e) {
      setErro("Não foi possível mudar o status: " + e.message);
    }
  }

  async function reabrir() {
    if (!window.confirm(`Reabrir o orçamento #${numeroFmt(o.numero)}? Ele voltará para Rascunho.`)) return;
    try {
      await updateDoc(doc(db, "orcamentos", o.id), { status: "Rascunho" });
      aoMudar();
    } catch (e) {
      setErro("Não foi possível reabrir: " + e.message);
    }
  }

  async function excluir() {
    if (!window.confirm(`Excluir o orçamento #${numeroFmt(o.numero)}? Esta ação não pode ser desfeita.`)) return;
    try {
      await deleteDoc(doc(db, "orcamentos", o.id));
      aoMudar();
    } catch (e) {
      setErro("Não foi possível excluir: " + e.message);
    }
  }

  return (
    <li className="rounded-xl border border-slate-100 bg-white shadow-sm">
      <button aria-expanded={aberto} aria-label={`Orçamento ${numeroFmt(o.numero)} de ${o.clienteNome}`} onClick={() => setAberto((a) => !a)} className="flex w-full items-center gap-3 p-3 text-left">
        <FileText size={20} className="shrink-0 text-blue-600" />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 font-bold text-rbs-navy">
            #{numeroFmt(o.numero)}
            <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${CORES_STATUS[o.status] || CORES_STATUS.Rascunho}`}>{o.status}</span>
          </span>
          <span className="block truncate text-sm font-semibold text-slate-700">{o.clienteNome}</span>
          <span className="block text-xs text-slate-500">{o.qtdServicos || 1} item(ns) • {paraData(o.criadoEm)?.toLocaleDateString("pt-BR")}</span>
          {recebido > 0 && !ocultarValor && (
            <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${saldo > 0.009 ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>
              {saldo > 0.009 ? `Recebido ${brl(recebido)} • falta ${brl(saldo)}` : "💰 Pago"}
            </span>
          )}
          {Number(o.valorGasto) > 0 && !ocultarValor && (
            <span className="ml-1 mt-0.5 inline-block rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-800">
              Gastos {brl(o.valorGasto)} • Lucro {brl(recebido - Number(o.valorGasto))}
            </span>
          )}
        </span>
        <span className="font-extrabold text-green-700">{ocultarValor ? "•••••" : brl(o.valorTotal)}</span>
        <Seta size={18} className="shrink-0 text-blue-700" />
      </button>
      {aberto && (
        <div className="space-y-2 border-t border-slate-100 p-3">
          <Link to={`/orcamentos/${o.id}`} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
            <Wrench size={15} /> Abrir orçamento <ChevronRight size={16} className="ml-auto text-slate-400" />
          </Link>
          <div className={`grid gap-2 ${isAdmin ? "grid-cols-3" : "grid-cols-1"}`}>
            <button onClick={() => setMudandoStatus((m) => !m)} className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-700 py-2.5 text-sm font-bold text-white shadow-sm">
              <RefreshCw size={16} /> Status
            </button>
            {isAdmin && (
              <button onClick={() => setFinanceiro("receber")} className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-br from-emerald-500 to-green-700 py-2.5 text-sm font-bold text-white shadow-sm">
                <HandCoins size={16} /> Receber
              </button>
            )}
            {isAdmin && (
              <button onClick={() => setFinanceiro("gasto")} className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-br from-red-500 to-red-700 py-2.5 text-sm font-bold text-white shadow-sm">
                <ArrowUpRight size={16} /> Gasto
              </button>
            )}
          </div>
          {mudandoStatus && (
            <div className="flex flex-wrap gap-1 rounded-xl bg-slate-50 p-2">
              {STATUS.map((st) => (
                <button key={st} onClick={() => mudarStatus(st)} aria-pressed={o.status === st}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold ${CORES_STATUS[st]} ${o.status === st ? "ring-2 ring-blue-600" : ""}`}>{st}</button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-1">
            {fechado && <Acao icone={ReceiptText} rotulo="Recibo" cor="from-emerald-500 to-green-700" onClick={() => navigate(`/orcamentos/${o.id}/recibo`)} />}
            {fechado && <Acao icone={CalendarClock} rotulo={o.preventivoId ? "Agendado" : "Agendar"} cor="from-orange-500 to-red-600" onClick={() => navigate("/preventivo", { state: o.preventivoId ? { abrirId: o.preventivoId } : { deOrcamento: o } })} />}
            {fechado && <Acao icone={ShieldCheck} rotulo="Garantia" cor="from-amber-500 to-yellow-700" onClick={() => navigate(`/orcamentos/${o.id}/garantia`)} />}
            <Acao icone={Eye} rotulo="Ver/Baixar" cor="from-blue-500 to-blue-700" onClick={() => navigate(`/orcamentos/${o.id}/pdf`)} />
            {o.status !== "Rascunho" && <Acao icone={RotateCcw} rotulo="Reabrir" cor="from-slate-500 to-slate-700" onClick={reabrir} />}
            {isAdmin && <Acao icone={Trash2} rotulo="Excluir" cor="from-red-500 to-red-700" onClick={excluir} />}
          </div>
          {erro && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm font-semibold text-red-800">{erro}</p>}
        </div>
      )}
      {financeiro && <FinanceiroOrcamento o={o} modoInicial={financeiro} aoFechar={() => { setFinanceiro(null); aoMudar(); }} aoSalvar={() => { setFinanceiro(null); aoMudar(); }} />}
    </li>
  );
}
