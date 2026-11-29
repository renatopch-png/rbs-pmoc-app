// Medições técnicas registradas na execução da OS (tensão, corrente,
// temperaturas e pressões). Ficam no campo opcional `medicoes` da OS:
// OS antigas, sem esse campo, continuam funcionando normalmente.

export const CAMPOS_MEDICAO = [
  { id: "tensao", rotulo: "Tensão", unidade: "V", dica: "Ex.: 220" },
  { id: "corrente", rotulo: "Corrente", unidade: "A", dica: "Ex.: 4,8" },
  { id: "correnteNominal", rotulo: "Corrente nominal (placa)", unidade: "A", dica: "Etiqueta do aparelho" },
  { id: "tempRetorno", rotulo: "Temp. de retorno (ar que entra)", unidade: "°C", dica: "Ex.: 24" },
  { id: "tempInsuflamento", rotulo: "Temp. de insuflamento (ar que sai)", unidade: "°C", dica: "Ex.: 13" },
  { id: "tempExterna", rotulo: "Temp. externa", unidade: "°C", dica: "Opcional" },
  { id: "pressaoSuccao", rotulo: "Pressão de sucção", unidade: "psi", dica: "Opcional" },
  { id: "pressaoDescarga", rotulo: "Pressão de descarga", unidade: "psi", dica: "Opcional" },
];

// Aceita vírgula ou ponto ("4,8" ou "4.8").
export function numero(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export const fmt = (n) =>
  n === null || n === undefined ? "" : String(Math.round(n * 10) / 10).replace(".", ",");

export function temMedicoes(m) {
  return !!m && CAMPOS_MEDICAO.some((c) => numero(m[c.id]) !== null);
}

// Remove vazios e guarda os números já convertidos.
export function limparMedicoes(m) {
  const saida = {};
  for (const c of CAMPOS_MEDICAO) {
    const n = numero(m?.[c.id]);
    if (n !== null) saida[c.id] = n;
  }
  return saida;
}

const TENSOES = [127, 220, 380];

// Avaliação automática com faixas usuais de campo. Serve de alerta para o
// técnico, não substitui o diagnóstico nem os dados do fabricante.
export function avaliarMedicoes(m) {
  const alertas = [];
  if (!m) return { deltaT: null, alertas };
  const tensao = numero(m.tensao);
  const corrente = numero(m.corrente);
  const nominal = numero(m.correnteNominal);
  const ret = numero(m.tempRetorno);
  const ins = numero(m.tempInsuflamento);

  let deltaT = null;
  if (ret !== null && ins !== null) {
    deltaT = ret - ins;
    if (deltaT < 8) {
      alertas.push({ nivel: "atencao", texto: `Diferença de temperatura (ΔT) de ${fmt(deltaT)} °C, abaixo da faixa usual (8 a 14 °C). Verificar carga de gás, filtros e serpentina.` });
    } else if (deltaT > 14) {
      alertas.push({ nivel: "atencao", texto: `Diferença de temperatura (ΔT) de ${fmt(deltaT)} °C, acima da faixa usual (8 a 14 °C). Verificar vazão de ar (filtro, turbina, serpentina suja).` });
    } else {
      alertas.push({ nivel: "ok", texto: `ΔT de ${fmt(deltaT)} °C dentro da faixa usual (8 a 14 °C).` });
    }
  }

  if (tensao !== null) {
    const ref = TENSOES.reduce((a, b) => (Math.abs(b - tensao) < Math.abs(a - tensao) ? b : a));
    const desvio = ((tensao - ref) / ref) * 100;
    if (Math.abs(desvio) > 10) {
      alertas.push({ nivel: "atencao", texto: `Tensão de ${fmt(tensao)} V, ${fmt(Math.abs(desvio))}% ${desvio > 0 ? "acima" : "abaixo"} de ${ref} V (tolerância usual ±10%).` });
    } else {
      alertas.push({ nivel: "ok", texto: `Tensão de ${fmt(tensao)} V dentro da tolerância de ${ref} V (±10%).` });
    }
  }

  if (corrente !== null && nominal !== null && nominal > 0) {
    const pct = (corrente / nominal) * 100;
    if (pct > 110) {
      alertas.push({ nivel: "atencao", texto: `Corrente em ${fmt(pct)}% da nominal (${fmt(corrente)} A de ${fmt(nominal)} A). Possível sobrecarga.` });
    } else {
      alertas.push({ nivel: "ok", texto: `Corrente em ${fmt(pct)}% da nominal (${fmt(corrente)} A de ${fmt(nominal)} A).` });
    }
  }

  return { deltaT, alertas };
}
