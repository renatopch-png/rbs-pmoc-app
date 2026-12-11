// Correções pontuais que o Claude deixa prontas: rodam uma única vez quando o
// administrador abre o app (o id fica gravado em configuracoes/limpezas_claude).
import {
  arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where,
} from "firebase/firestore";
import { db } from "../services/firebase";
import { calcularTotais } from "../lib/orcamentos";

const normalizar = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
const casa = (nome, termos) => termos.some((t) => normalizar(nome).includes(t));

// Sr. Stephan: sai do PMOC (contrato preventivo e cobranças). O orçamento #004
// continua como está (aprovado, R$ 1.380,00), sem as 3 instalações acrescentadas.
async function stephanSairDoPmoc() {
  const termos = ["sthepan", "stephan", "stefan"];
  const feitos = [];
  const prev = await getDocs(collection(db, "preventivos"));
  const ids = new Set();
  for (const d of prev.docs) {
    if (!casa(d.data().clienteNome, termos)) continue;
    ids.add(d.id);
    await deleteDoc(d.ref);
  }
  if (ids.size) feitos.push(`${ids.size} contrato(s) PMOC removido(s)`);
  const cob = await getDocs(collection(db, "cobrancas"));
  let nCob = 0;
  for (const d of cob.docs) {
    if (ids.has(d.data().preventivoId) || casa(d.data().clienteNome, termos)) { await deleteDoc(d.ref); nCob += 1; }
  }
  if (nCob) feitos.push(`${nCob} cobrança(s) removida(s)`);
  const ID_ADICAO = "stephan-3-instalacoes-20261130";
  const orc = await getDocs(query(collection(db, "orcamentos"), where("adicoesClaude", "array-contains", ID_ADICAO)));
  for (const d of orc.docs) {
    const o = d.data();
    const itens = (o.itens || []).filter((i) => !String(i.descricao).startsWith("Instalação de split com limpeza — aparelho"));
    await updateDoc(d.ref, { itens, ...calcularTotais(itens, o.desconto || 0, o.frete || 0), qtdServicos: itens.length, atualizadoEm: serverTimestamp() });
    feitos.push("orçamento voltou ao valor original");
  }
  const criado = await getDocs(query(collection(db, "orcamentos"), where("importacaoId", "==", ID_ADICAO)));
  for (const d of criado.docs) await deleteDoc(d.ref);
  return `Sthepan retirado do PMOC${feitos.length ? ` (${feitos.join(", ")})` : ""}; orçamento #004 mantido como aprovado.`;
}


// Sr.ª Ana Marilene: se o orçamento já tinha entrado antes, ajusta o nome do
// cliente e cria o agendamento da próxima preventiva (11/06/2027).
async function marileneAgendarPreventiva() {
  const ID = "marilene-corretiva-20261211";
  const orc = await getDocs(query(collection(db, "orcamentos"), where("importacaoId", "==", ID)));
  if (orc.empty) return "Preventiva da Sr.ª Ana Marilene será agendada junto com o lançamento do orçamento.";
  const o = orc.docs[0];
  const clienteId = o.data().clienteId;
  await updateDoc(doc(db, "clientes", clienteId), { nome: "Ana Marilene", contato: "Sr.ª Ana Marilene" });
  await updateDoc(o.ref, { clienteNome: "Ana Marilene", clienteContato: "Sr.ª Ana Marilene" });
  const ref = doc(db, "servicos_equipe", `imp_${ID}`);
  await setDoc(ref, {
    titulo: "Manutenção preventiva semestral – Split Equation 18.000", funcionarioId: "", funcionarioNome: "Responsável técnico",
    clienteId, clienteNome: "Ana Marilene", data: "2027-06-11", hora: "09:00", horaFim: "11:00",
    status: "Pendente", valor: 0, comissaoPercentual: 0, comissaoValor: 0, comissaoPaga: false,
    descricao: "Próxima preventiva (6 meses após a corretiva de 11/12/2026). Verificar carga de gás, condensadora, isolamento e filtros. Valor a confirmar.",
    local: o.data().clienteEndereco || "Morro Dois Irmãos, nº 131 – Freguesia, Rio de Janeiro/RJ", telefone: "",
    orcamentoId: o.id, importacaoId: ID, criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(),
  }, { merge: true });
  return "Preventiva da Sr.ª Ana Marilene agendada para 11/06/2027 às 09:00.";
}

// Sr.ª Ana Marilene: serviço de 11/12/2026 concluído e pago (R$ 350,00 via Pix).
// Só roda depois que o orçamento existir (retorna null até lá).
async function marileneQuitar() {
  const ID = "marilene-corretiva-20261211";
  const orc = await getDocs(query(collection(db, "orcamentos"), where("importacaoId", "==", ID)));
  if (orc.empty) return null;
  const o = { id: orc.docs[0].id, ...orc.docs[0].data() };
  const total = Number(o.total) || 350;
  const recebido = Number(o.valorRecebido) || 0;
  const falta = Math.round((total - recebido) * 100) / 100;
  const atualiza = { status: "Concluído", concluidoEm: serverTimestamp(), atualizadoEm: serverTimestamp() };
  if (falta > 0.009) {
    const data = new Date("2026-12-11T12:00:00-03:00");
    const refLanc = doc(collection(db, "lancamentos"));
    await setDoc(refLanc, {
      tipo: "entrada", descricao: `Quitação - Orçamento #${String(o.numero).padStart(3, "0")} - ${o.clienteNome}`,
      categoria: "Serviços", valor: falta, data, formaPagamento: "Pix", orcamentoId: o.id,
      criadoEm: serverTimestamp(), origem: "claude",
    });
    const lista = [...(o.recebimentos || []), { id: refLanc.id, lancamentoId: refLanc.id, tipo: "Quitação", valor: falta, formaPagamento: "Pix", data: data.toISOString() }];
    Object.assign(atualiza, { recebimentos: lista, valorRecebido: total, situacaoPagamento: "Pago" });
  }
  await updateDoc(orc.docs[0].ref, atualiza);
  return `Orçamento da Sr.ª Ana Marilene marcado como CONCLUÍDO e PAGO (R$ ${total.toFixed(2).replace(".", ",")} via Pix).`;
}

const LIMPEZAS = [
  { id: "stephan-sair-pmoc-20261130", rodar: stephanSairDoPmoc },
  { id: "marilene-preventiva-20270611", rodar: marileneAgendarPreventiva },
  { id: "marilene-quitar-20261211", rodar: marileneQuitar },
];

export async function rodarLimpezas() {
  const ref = doc(db, "configuracoes", "limpezas_claude");
  const snap = await getDoc(ref);
  const feitas = new Set(snap.exists() ? snap.data().ids || [] : []);
  const msgs = [];
  for (const l of LIMPEZAS) {
    if (feitas.has(l.id)) continue;
    try {
      const msg = await l.rodar();
      if (msg === null) continue; // ainda não dá para rodar: tenta de novo depois
      msgs.push(msg);
      await setDoc(ref, { ids: arrayUnion(l.id), atualizadoEm: serverTimestamp() }, { merge: true });
    } catch (e) {
      console.error("Limpeza falhou", l.id, e);
    }
  }
  return msgs;
}
