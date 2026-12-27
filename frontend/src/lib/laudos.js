import { doc, runTransaction } from "firebase/firestore";
import { db } from "../services/firebase";

export const TIPOS_LAUDO = [
  "Laudo Técnico",
  "Relatório de Visita Técnica",
  "Relatório de Manutenção Corretiva",
  "Parecer Técnico",
  "Laudo de Vistoria / Inspeção",
  "Relatório de Comissionamento (Startup)",
  "Relatório de Sistema Fotovoltaico",
  "Relatório de Qualidade do Ar Interior (RE-9)",
];

// Qualidade do Ar Interior — Resolução RE nº 9/2003 (Anvisa), exigida pela
// Lei 13.589/2018 junto com o PMOC. Análise semestral.
export const TIPO_QAI = "Relatório de Qualidade do Ar Interior (RE-9)";
export const NORMAS_QAI = "Resolução RE nº 9/2003 (Anvisa) • Lei 13.589/2018 (PMOC) • Portaria MS 3.523/98 • NBR 16401-3";
export const OBJETIVO_QAI = "Avaliar a qualidade do ar interior dos ambientes climatizados artificialmente, comparando os parâmetros medidos com os Valores Máximos Recomendáveis (VMR) e as faixas de conforto da Resolução RE nº 9/2003 da Anvisa, conforme a Lei 13.589/2018.";

export const STATUS_LAUDO = ["Rascunho", "Finalizado", "Enviado"];
export const CORES_LAUDO = {
  Rascunho: "bg-slate-100 text-slate-700",
  Finalizado: "bg-emerald-100 text-emerald-800",
  Enviado: "bg-blue-100 text-blue-800",
};

// Modelos de medição para preencher a tabela com um toque.
export const MODELOS_MEDICAO = {
  "Climatização (Split / Self)": [
    { parametro: "Tensão de alimentação", unidade: "V", referencia: "220 ± 10%" },
    { parametro: "Corrente do compressor", unidade: "A", referencia: "≤ RLA placa" },
    { parametro: "Pressão de sucção", unidade: "psig", referencia: "" },
    { parametro: "Pressão de descarga", unidade: "psig", referencia: "" },
    { parametro: "Temperatura de insuflamento", unidade: "°C", referencia: "" },
    { parametro: "Temperatura de retorno", unidade: "°C", referencia: "" },
    { parametro: "ΔT (retorno − insuflamento)", unidade: "K", referencia: "8 a 12" },
    { parametro: "Superaquecimento", unidade: "K", referencia: "5 a 7" },
    { parametro: "Sub-resfriamento", unidade: "K", referencia: "4 a 7" },
  ],
  "Qualidade do Ar RE-9 (verão)": [
    { chave: "fungos_int", parametro: "Fungos — ar interno", unidade: "UFC/m³", referencia: "≤ 750", max: 750 },
    { chave: "fungos_ext", parametro: "Fungos — ar externo (referência)", unidade: "UFC/m³", referencia: "" },
    { chave: "rel_ie", parametro: "Relação fungos interno/externo (I/E)", unidade: "", referencia: "≤ 1,5", max: 1.5 },
    { parametro: "Dióxido de carbono (CO₂)", unidade: "ppm", referencia: "≤ 1000", max: 1000 },
    { parametro: "Aerodispersóides totais", unidade: "µg/m³", referencia: "≤ 80", max: 80 },
    { parametro: "Temperatura de bulbo seco", unidade: "°C", referencia: "23 a 26", min: 23, max: 26 },
    { parametro: "Umidade relativa do ar", unidade: "%", referencia: "40 a 65", min: 40, max: 65 },
    { parametro: "Velocidade do ar (1,5 m do piso)", unidade: "m/s", referencia: "≤ 0,25", max: 0.25 },
    { parametro: "Renovação de ar por pessoa", unidade: "m³/h/pessoa", referencia: "≥ 27", min: 27 },
  ],
  "Qualidade do Ar RE-9 (inverno)": [
    { chave: "fungos_int", parametro: "Fungos — ar interno", unidade: "UFC/m³", referencia: "≤ 750", max: 750 },
    { chave: "fungos_ext", parametro: "Fungos — ar externo (referência)", unidade: "UFC/m³", referencia: "" },
    { chave: "rel_ie", parametro: "Relação fungos interno/externo (I/E)", unidade: "", referencia: "≤ 1,5", max: 1.5 },
    { parametro: "Dióxido de carbono (CO₂)", unidade: "ppm", referencia: "≤ 1000", max: 1000 },
    { parametro: "Aerodispersóides totais", unidade: "µg/m³", referencia: "≤ 80", max: 80 },
    { parametro: "Temperatura de bulbo seco", unidade: "°C", referencia: "20 a 22", min: 20, max: 22 },
    { parametro: "Umidade relativa do ar", unidade: "%", referencia: "35 a 65", min: 35, max: 65 },
    { parametro: "Velocidade do ar (1,5 m do piso)", unidade: "m/s", referencia: "≤ 0,25", max: 0.25 },
    { parametro: "Renovação de ar por pessoa", unidade: "m³/h/pessoa", referencia: "≥ 27", min: 27 },
  ],
  "Refrigeração comercial": [
    { parametro: "Temperatura da câmara", unidade: "°C", referencia: "" },
    { parametro: "Pressão de sucção", unidade: "psig", referencia: "" },
    { parametro: "Pressão de descarga", unidade: "psig", referencia: "" },
    { parametro: "Corrente do compressor", unidade: "A", referencia: "≤ RLA placa" },
    { parametro: "Superaquecimento", unidade: "K", referencia: "" },
  ],
  "Elétrica / Quadro de comando": [
    { parametro: "Tensão F-F", unidade: "V", referencia: "" },
    { parametro: "Tensão F-N", unidade: "V", referencia: "" },
    { parametro: "Corrente por fase (L1/L2/L3)", unidade: "A", referencia: "" },
    { parametro: "Resistência de aterramento", unidade: "Ω", referencia: "≤ 10 (recomendado)" },
    { parametro: "Resistência de isolamento", unidade: "MΩ", referencia: "≥ 1 (NBR 5410)" },
    { parametro: "Temperatura de conexões (termografia)", unidade: "°C", referencia: "" },
  ],
  "Fotovoltaico (NBR 16274)": [
    { parametro: "Voc da string", unidade: "V", referencia: "Conforme projeto" },
    { parametro: "Isc da string", unidade: "A", referencia: "Conforme projeto" },
    { parametro: "Resistência de isolamento (+/− para terra)", unidade: "MΩ", referencia: "≥ 1" },
    { parametro: "Continuidade do aterramento", unidade: "Ω", referencia: "" },
    { parametro: "Potência AC do inversor", unidade: "kW", referencia: "" },
    { parametro: "Geração do mês", unidade: "kWh", referencia: "Estimativa do projeto" },
  ],
};

// "1.234,5" / "0,25" / "750" -> número (ou null).
export function numeroMedido(v) {
  if (v === undefined || v === null || v === "") return null;
  let t = String(v).trim().replace(/\s/g, "");
  if (t.includes(",") || /^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "").replace(",", ".");
  const n = parseFloat(t.replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : null;
}

const temLimite = (x) => typeof x === "number" && Number.isFinite(x);

// "conforme" | "nao_conforme" | null (sem limite numérico ou sem valor).
export function avaliarMedicao(m) {
  if (!m || (!temLimite(m.min) && !temLimite(m.max))) return null;
  const n = numeroMedido(m.valor);
  if (n === null) return null;
  if (temLimite(m.min) && n < m.min) return "nao_conforme";
  if (temLimite(m.max) && n > m.max) return "nao_conforme";
  return "conforme";
}

export function resumoConformidade(medicoes = []) {
  let conformes = 0;
  let naoConformes = 0;
  medicoes.forEach((m) => {
    const r = avaliarMedicao(m);
    if (r === "conforme") conformes += 1;
    if (r === "nao_conforme") naoConformes += 1;
  });
  return { avaliadas: conformes + naoConformes, conformes, naoConformes };
}

// Calcula a relação I/E quando os fungos interno e externo estão preenchidos.
export function recalcularRelacaoIE(medicoes = []) {
  const int = numeroMedido(medicoes.find((m) => m.chave === "fungos_int")?.valor);
  const ext = numeroMedido(medicoes.find((m) => m.chave === "fungos_ext")?.valor);
  if (int === null || !ext) return medicoes;
  const rel = (int / ext).toFixed(2).replace(".", ",");
  return medicoes.map((m) => (m.chave === "rel_ie" ? { ...m, valor: rel } : m));
}

export const SELO_CONFORMIDADE = {
  conforme: { texto: "Conforme", curto: "✅", classe: "bg-emerald-100 text-emerald-800", cor: "#047857", fundo: "#D1FAE5" },
  nao_conforme: { texto: "Não conforme", curto: "⚠️", classe: "bg-red-100 text-red-700", cor: "#B91C1C", fundo: "#FEE2E2" },
};

// Modelo da RE-9 conforme a época do ano (out–mar: verão; abr–set: inverno).
export function modeloQAIPorData(data) {
  const mes = data ? Number(String(data).slice(5, 7)) : new Date().getMonth() + 1;
  return mes >= 4 && mes <= 9 ? "Qualidade do Ar RE-9 (inverno)" : "Qualidade do Ar RE-9 (verão)";
}

export function proximoNumeroLaudo() {
  const ref = doc(db, "contadores", "laudos");
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const numero = (snap.exists() ? snap.data().ultimo || 0 : 0) + 1;
    tx.set(ref, { ultimo: numero });
    return numero;
  });
}
