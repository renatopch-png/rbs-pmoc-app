// Check-in / check-out do atendimento: hora de chegada e de saída do técnico
// no local, com a localização do celular (GPS). Fica gravado na OS e aparece
// no relatório PMOC como comprovação de que o serviço foi feito no local.

// Pega a localização atual. Nunca falha: se o técnico negar a permissão,
// o GPS demorar ou o aparelho não tiver, devolve null e o horário é gravado
// mesmo assim.
export function capturarLocalizacao(tempoMax = 15000) {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({
        lat: Number(pos.coords.latitude.toFixed(6)),
        lng: Number(pos.coords.longitude.toFixed(6)),
        precisao: Math.round(pos.coords.accuracy || 0),
      }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: tempoMax, maximumAge: 60000 },
    );
  });
}

export const linkMapa = (local) =>
  local && local.lat != null ? `https://www.google.com/maps?q=${local.lat},${local.lng}` : "";

export function duracaoFmt(min) {
  if (min == null || Number.isNaN(min)) return "";
  const m = Math.max(0, Math.round(min));
  const h = Math.floor(m / 60);
  return h ? `${h}h${String(m % 60).padStart(2, "0")}` : `${m} min`;
}

export const horaFmt = (iso) =>
  iso ? new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "—";

// Monta o objeto gravado na OS. Se o técnico esqueceu o check-out, a hora de
// saída é a hora em que ele salvou a OS (sem localização).
export function fecharCheckin(checkin) {
  if (!checkin?.inicio) return null;
  const fim = checkin.fim || new Date().toISOString();
  const duracaoMin = Math.round((new Date(fim) - new Date(checkin.inicio)) / 60000);
  return {
    inicio: checkin.inicio,
    fim,
    duracaoMin,
    localInicio: checkin.localInicio || null,
    localFim: checkin.localFim || null,
    checkoutAutomatico: !checkin.fim,
  };
}

// Guarda o check-in no próprio celular enquanto a OS não é salva, para não
// perder o horário se a página recarregar ou o técnico sair e voltar.
const chave = (id) => `rbs.checkin.${id}`;
export function lerCheckinLocal(id) {
  try { return JSON.parse(localStorage.getItem(chave(id)) || "null"); } catch { return null; }
}
export function gravarCheckinLocal(id, valor) {
  try {
    if (valor) localStorage.setItem(chave(id), JSON.stringify(valor));
    else localStorage.removeItem(chave(id));
  } catch { /* sem armazenamento local: segue só na memória */ }
}
