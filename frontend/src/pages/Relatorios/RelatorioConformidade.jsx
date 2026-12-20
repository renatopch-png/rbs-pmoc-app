import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../services/firebase";
import { DADOS_RBS } from "../../services/ServicoWhatsApp";
import { paraData } from "../../lib/agenda";
import { dataBR, lerColecao, linkWhatsApp, proximaManutencaoEquipamento } from "../../lib/modulos";
import { gerarArquivoPdfRbs, gerarPdfRbs } from "../../lib/pdfRbs";

// Relatório de Conformidade PMOC (somente leitura).
// Mostra ao cliente/síndico, numa página, se o PMOC está em dia: índice de
// conformidade, situação de cada equipamento e a grade dos últimos 12 meses
// com as manutenções executadas. Não grava nada no banco.

const AZUL = "#0B5394";
const AZUL_CLARO = "#EFF6FF";
const CINZA = "#374151";
const MUTED = "#6b7280";
const BORDA = "#e5e7eb";

const SITUACOES = {
  atrasado: { rotulo: "Atrasado", fundo: "#fee2e2", cor: "#991b1b" },
  breve: { rotulo: "Vence em breve", fundo: "#fef3c7", cor: "#92400e" },
  emdia: { rotulo: "Em dia", fundo: "#d1fae5", cor: "#065f46" },
  sem: { rotulo: "Sem registro", fundo: "#f1f5f9", cor: "#475569" },
};

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const nomeEq = (e) => [e.nome || e.tipo || "Equipamento", e.capacidade].filter(Boolean).join(" • ");
const chaveMes = (d) => `${d.getFullYear()}-${d.getMonth()}`;

// Últimos 12 meses, do mais antigo ao atual.
function ultimos12Meses(hoje = new Date()) {
  const lista = [];
  for (let i = 11; i >= 0; i -= 1) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    lista.push({ chave: chaveMes(d), rotulo: MESES[d.getMonth()], ano: String(d.getFullYear()).slice(2), inicio: d });
  }
  return lista;
}

function situacaoDe(r) {
  if (!r.ultima && !r.contrato) return "sem";
  if (r.dias === null) return "sem";
  if (r.dias < 0) return "atrasado";
  if (r.dias <= 15) return "breve";
  return "emdia";
}

function Selo({ situacao }) {
  const s = SITUACOES[situacao];
  return (
    <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 999, fontSize: 10, fontWeight: 700, background: s.fundo, color: s.cor, whiteSpace: "nowrap" }}>
      {s.rotulo}
    </span>
  );
}

export default function RelatorioConformidade() {
  const { clienteId } = useParams();
  const navigate = useNavigate();
  const corpo = useRef(null);
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState("");
  const [gerando, setGerando] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const snap = await getDoc(doc(db, "clientes", clienteId));
        if (!snap.exists()) { setErro("Cliente não encontrado."); return; }
        const [equipamentos, ordens, preventivos] = await Promise.all(["equipamentos", "ordens_servico", "preventivos"].map(lerColecao));
        const eqs = equipamentos.filter((e) => e.clienteId === clienteId)
          .sort((a, b) => nomeEq(a).localeCompare(nomeEq(b), "pt-BR"));
        const ids = new Set(eqs.map((e) => e.id));
        const os = ordens.filter((o) => ids.has(o.equipamentoId));
        setDados({ cliente: { id: snap.id, ...snap.data() }, equipamentos: eqs, ordens: os, preventivos });
      } catch (e) {
        setErro(`Não foi possível carregar: ${e.message}`);
      }
    })();
  }, [clienteId]);

  const r = useMemo(() => {
    if (!dados) return null;
    const meses = ultimos12Meses();
    const inicioPeriodo = meses[0].inicio;
    const linhas = dados.equipamentos.map((e) => {
      const prox = proximaManutencaoEquipamento(e, dados.ordens, dados.preventivos);
      const porMes = {};
      dados.ordens.filter((o) => o.equipamentoId === e.id).forEach((o) => {
        const d = paraData(o.dataExecucao);
        if (!d || d < inicioPeriodo) return;
        const k = chaveMes(d);
        porMes[k] = porMes[k] || { p: 0, c: 0 };
        if (o.tipoAtendimento === "Corretiva") porMes[k].c += 1; else porMes[k].p += 1;
      });
      return { e, ...prox, situacao: situacaoDe(prox), porMes };
    });
    const conta = (s) => linhas.filter((l) => l.situacao === s).length;
    const total = linhas.length;
    const conformes = conta("emdia") + conta("breve");
    const osPeriodo = dados.ordens.filter((o) => { const d = paraData(o.dataExecucao); return d && d >= inicioPeriodo; });
    const corretivas = osPeriodo.filter((o) => o.tipoAtendimento === "Corretiva").length;
    return {
      meses, linhas, total,
      indice: total ? Math.round((conformes / total) * 100) : 0,
      emdia: conta("emdia"), breve: conta("breve"), atrasado: conta("atrasado"), sem: conta("sem"),
      osPeriodo: osPeriodo.length, preventivas: osPeriodo.length - corretivas, corretivas,
    };
  }, [dados]);

  if (erro) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="font-semibold text-red-900">{erro}</p>
        <button onClick={() => navigate(-1)} className="mt-4 rounded-xl bg-red-800 px-4 py-2 text-sm font-semibold text-white">Voltar</button>
      </div>
    );
  }
  if (!dados || !r) return <p className="p-6 text-center text-sm text-slate-500">Carregando relatório…</p>;

  const { cliente } = dados;
  const hoje = new Date();
  const nomeArquivo = `Conformidade-PMOC-${(cliente.nome || "cliente").replace(/[^\p{L}\p{N} _-]/gu, "").trim().replace(/\s+/g, "-")}-${hoje.toISOString().slice(0, 10)}.pdf`;
  const corIndice = r.indice >= 90 ? "#047857" : r.indice >= 70 ? "#b45309" : "#b91c1c";
  const periodoTxt = `${r.meses[0].rotulo}/${r.meses[0].ano} a ${r.meses[11].rotulo}/${r.meses[11].ano}`;

  async function baixar() {
    setGerando(true);
    try { await gerarPdfRbs(corpo.current, nomeArquivo); } finally { setGerando(false); }
  }

  async function compartilhar() {
    const mensagem = `Olá! Segue o Relatório de Conformidade do PMOC (${cliente.nome}): ${r.indice}% dos equipamentos com manutenção em dia. RBS Refrigeração e Elétrica.`;
    setGerando(true);
    try {
      const arquivo = await gerarArquivoPdfRbs(corpo.current, nomeArquivo);
      if (navigator.canShare?.({ files: [arquivo] })) {
        try {
          await navigator.share({ files: [arquivo], title: "Conformidade PMOC", text: mensagem });
        } catch (e) {
          if (e?.name !== "AbortError") throw e;
        }
        return;
      }
    } catch {
      // Sem compartilhamento de arquivo: cai no método abaixo.
    } finally {
      setGerando(false);
    }
    await baixar();
    window.open(linkWhatsApp(cliente.telefone, `${mensagem} O PDF vai anexo nesta conversa.`), "_blank");
  }

  const th = { padding: "5px 6px", textAlign: "left", fontSize: 10, color: "#fff", background: AZUL, fontWeight: 700 };
  const td = { padding: "5px 6px", fontSize: 10, borderBottom: `1px solid ${BORDA}`, verticalAlign: "middle" };

  return (
    <div className="mx-auto max-w-[210mm] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button onClick={() => navigate(-1)} className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700">← Voltar</button>
        <div className="flex flex-wrap gap-2">
          <button onClick={compartilhar} disabled={gerando || r.total === 0} className="rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">📲 Enviar</button>
          <button onClick={baixar} disabled={gerando || r.total === 0} className="rounded-xl bg-rbs px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{gerando ? "Gerando…" : "📥 Baixar PDF"}</button>
        </div>
      </div>

      {r.total === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">Este cliente ainda não tem equipamentos cadastrados.</p>
      )}

      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
        <div ref={corpo} style={{ fontFamily: "Arial, sans-serif", color: CINZA, background: "#fff", padding: 16, minWidth: 640 }}>
          <div style={{ borderBottom: `3px solid ${AZUL}`, paddingBottom: 8, marginBottom: 12 }}>
            <p style={{ fontSize: 18, fontWeight: 800, color: AZUL, margin: 0 }}>RELATÓRIO DE CONFORMIDADE PMOC</p>
            <p style={{ fontSize: 11, color: MUTED, margin: "2px 0 0" }}>Situação das manutenções • período {periodoTxt} • emitido em {hoje.toLocaleDateString("pt-BR")}</p>
          </div>

          <div style={{ display: "flex", gap: 12, marginBottom: 12, flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 260px", background: AZUL_CLARO, borderRadius: 8, padding: 10, fontSize: 11 }}>
              <p style={{ margin: 0, fontWeight: 800, fontSize: 13, color: AZUL }}>{cliente.nome}</p>
              {cliente.edificio && <p style={{ margin: "2px 0 0" }}>{cliente.edificio}</p>}
              {cliente.endereco && <p style={{ margin: "2px 0 0" }}>{cliente.endereco}</p>}
              {cliente.cnpj && <p style={{ margin: "2px 0 0" }}>CNPJ/CPF: {cliente.cnpj}</p>}
              <p style={{ margin: "6px 0 0", color: MUTED }}>Resp. técnico: {DADOS_RBS.responsavelTecnico} — {DADOS_RBS.tituloTecnico} • {DADOS_RBS.registroTecnico}</p>
            </div>
            <div className="evitar" style={{ flex: "0 0 170px", border: `2px solid ${corIndice}`, borderRadius: 8, padding: 10, textAlign: "center" }}>
              <p style={{ margin: 0, fontSize: 10, fontWeight: 700, color: MUTED, textTransform: "uppercase" }}>Índice de conformidade</p>
              <p style={{ margin: "2px 0", fontSize: 34, fontWeight: 900, color: corIndice, lineHeight: 1.1 }}>{r.indice}%</p>
              <div style={{ height: 8, background: "#e5e7eb", borderRadius: 999, overflow: "hidden" }}>
                <div style={{ width: `${r.indice}%`, height: "100%", background: corIndice }} />
              </div>
              <p style={{ margin: "4px 0 0", fontSize: 10, color: MUTED }}>{r.emdia + r.breve} de {r.total} equipamentos em dia</p>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 6, marginBottom: 12 }}>
            {[
              ["Equipamentos", r.total, AZUL],
              ["Em dia", r.emdia, "#065f46"],
              ["Vence em 15 dias", r.breve, "#92400e"],
              ["Atrasados", r.atrasado, "#991b1b"],
              ["Sem registro", r.sem, "#475569"],
              ["OS no período", `${r.osPeriodo}`, AZUL],
            ].map(([rot, val, cor]) => (
              <div key={rot} style={{ border: `1px solid ${BORDA}`, borderRadius: 8, padding: "6px 4px", textAlign: "center" }}>
                <p style={{ margin: 0, fontSize: 18, fontWeight: 800, color: cor }}>{val}</p>
                <p style={{ margin: 0, fontSize: 9, color: MUTED }}>{rot}</p>
              </div>
            ))}
          </div>

          <p style={{ fontSize: 12, fontWeight: 800, color: AZUL, margin: "0 0 4px" }}>1. Situação por equipamento</p>
          <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 14 }}>
            <thead>
              <tr>
                <th style={th}>Equipamento</th><th style={th}>Local</th><th style={th}>Periodicidade</th>
                <th style={th}>Última</th><th style={th}>Próxima</th><th style={th}>Situação</th>
              </tr>
            </thead>
            <tbody>
              {r.linhas.map((l) => (
                <tr key={l.e.id}>
                  <td style={td}><b>{nomeEq(l.e)}</b>{(l.e.marca || l.e.modelo) && <span style={{ color: MUTED }}><br />{[l.e.marca, l.e.modelo].filter(Boolean).join(" ")}</span>}</td>
                  <td style={td}>{l.e.local || "—"}</td>
                  <td style={td}>{l.periodicidade}{l.contrato ? " (contrato)" : ""}</td>
                  <td style={td}>{l.ultima ? l.ultima.toLocaleDateString("pt-BR") : "—"}</td>
                  <td style={td}>{l.proxima ? dataBR(l.proxima) : "—"}{l.dias !== null && l.dias < 0 ? <span style={{ color: "#991b1b" }}><br />{-l.dias} dias atrás</span> : null}</td>
                  <td style={td}><Selo situacao={l.situacao} /></td>
                </tr>
              ))}
            </tbody>
          </table>

          <p style={{ fontSize: 12, fontWeight: 800, color: AZUL, margin: "0 0 4px" }}>2. Manutenções executadas nos últimos 12 meses</p>
          <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 4 }}>
            <thead>
              <tr>
                <th style={th}>Equipamento</th>
                {r.meses.map((m) => <th key={m.chave} style={{ ...th, textAlign: "center", padding: "5px 2px" }}>{m.rotulo}<br />{m.ano}</th>)}
              </tr>
            </thead>
            <tbody>
              {r.linhas.map((l) => (
                <tr key={l.e.id}>
                  <td style={{ ...td, maxWidth: 150 }}>{nomeEq(l.e)}{l.e.local ? ` — ${l.e.local}` : ""}</td>
                  {r.meses.map((m) => {
                    const x = l.porMes[m.chave];
                    const marca = x ? [x.p ? "P" : "", x.c ? "C" : ""].filter(Boolean).join("+") : "";
                    const fundo = !x ? "#fff" : x.p ? "#d1fae5" : "#ffedd5";
                    const cor = !x ? MUTED : x.p ? "#065f46" : "#9a3412";
                    return <td key={m.chave} style={{ ...td, textAlign: "center", padding: "5px 2px", background: fundo, color: cor, fontWeight: 700 }}>{marca || "·"}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p style={{ fontSize: 9, color: MUTED, margin: "0 0 14px" }}>
            P = preventiva • C = corretiva • · = sem registro no mês. No período: {r.preventivas} preventiva(s) e {r.corretivas} corretiva(s).
          </p>

          <div className="evitar" style={{ border: `1px solid ${BORDA}`, borderRadius: 8, padding: 10, fontSize: 9.5, color: MUTED, lineHeight: 1.5 }}>
            <p style={{ margin: "0 0 4px", fontWeight: 800, color: CINZA, fontSize: 10.5 }}>Critério e base legal</p>
            <p style={{ margin: 0 }}>
              <b>Em dia:</b> próxima manutenção ainda não vencida (pelo contrato preventivo ou pela última OS + periodicidade do equipamento).{" "}
              <b>Vence em breve:</b> vence nos próximos 15 dias. <b>Atrasado:</b> data já passou. <b>Sem registro:</b> equipamento sem OS nem contrato.
              O índice considera em conformidade os equipamentos “Em dia” e “Vence em breve”.
            </p>
            <p style={{ margin: "4px 0 0" }}>
              Lei nº 13.589/2018 (obrigatoriedade do PMOC em ambientes climatizados de uso público e coletivo) • Portaria MS nº 3.523/1998 (PMOC e responsável técnico) •
              Resolução Anvisa RE nº 9/2003 (padrões referenciais de qualidade do ar interior). As análises laboratoriais da qualidade do ar previstas na RE nº 9 não fazem parte deste relatório.
            </p>
          </div>

          <div className="evitar" style={{ marginTop: 28, textAlign: "center", fontSize: 10 }}>
            <div style={{ width: 240, borderTop: `1px solid ${CINZA}`, margin: "0 auto 4px" }} />
            <p style={{ margin: 0, fontWeight: 700 }}>{DADOS_RBS.responsavelTecnico}</p>
            <p style={{ margin: 0, color: MUTED }}>{DADOS_RBS.tituloTecnico} • {DADOS_RBS.registroTecnico}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
