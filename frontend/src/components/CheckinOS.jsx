import { useEffect, useState } from "react";
import {
  capturarLocalizacao, duracaoFmt, gravarCheckinLocal, horaFmt, lerCheckinLocal, linkMapa,
} from "../lib/checkin";

function Local({ local }) {
  if (!local) return <span className="text-xs text-gray-400">sem GPS</span>;
  return (
    <a href={linkMapa(local)} target="_blank" rel="noreferrer" className="text-xs font-semibold text-blue-700 underline">
      📍 ver no mapa{local.precisao ? ` (±${local.precisao} m)` : ""}
    </a>
  );
}

// Cartão da tela de execução: "Cheguei no local" e "Encerrar atendimento".
export function CheckinOS({ chaveLocal, valor, onChange }) {
  const [buscando, setBuscando] = useState("");
  const [agora, setAgora] = useState(Date.now());

  // Recupera um check-in feito antes de a página recarregar.
  useEffect(() => {
    const salvo = lerCheckinLocal(chaveLocal);
    if (salvo?.inicio) onChange(salvo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveLocal]);

  // Cronômetro do atendimento em andamento.
  useEffect(() => {
    if (!valor?.inicio || valor?.fim) return undefined;
    const t = setInterval(() => setAgora(Date.now()), 30000);
    return () => clearInterval(t);
  }, [valor?.inicio, valor?.fim]);

  function atualizar(novo) {
    onChange(novo);
    gravarCheckinLocal(chaveLocal, novo);
  }

  async function checkin() {
    setBuscando("inicio");
    const localInicio = await capturarLocalizacao();
    setAgora(Date.now());
    atualizar({ inicio: new Date().toISOString(), localInicio });
    setBuscando("");
  }

  async function checkout() {
    setBuscando("fim");
    const localFim = await capturarLocalizacao();
    atualizar({ ...valor, fim: new Date().toISOString(), localFim });
    setBuscando("");
  }

  function desfazer() {
    if (!window.confirm("Apagar o check-in deste atendimento?")) return;
    atualizar(null);
  }

  const emAndamento = valor?.inicio && !valor?.fim;
  const minutos = valor?.inicio
    ? ((valor.fim ? new Date(valor.fim).getTime() : agora) - new Date(valor.inicio).getTime()) / 60000
    : null;

  return (
    <div className="bg-white rounded-xl shadow p-5 mb-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-semibold">Chegada e saída no local</h2>
        {valor?.inicio && (
          <button type="button" onClick={desfazer} className="text-xs font-semibold text-gray-400 hover:text-gray-600">
            Desfazer
          </button>
        )}
      </div>

      {!valor?.inicio ? (
        <>
          <p className="text-xs text-gray-500 mb-3">
            Toque ao chegar no cliente. O app grava a hora e a localização do celular, que saem no relatório PMOC.
          </p>
          <button
            type="button"
            onClick={checkin}
            disabled={!!buscando}
            className="w-full rounded-lg bg-green-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-60"
          >
            {buscando ? "Pegando localização..." : "📍 Cheguei no local (check-in)"}
          </button>
        </>
      ) : (
        <div className="space-y-2 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-green-50 p-2">
            <span>🟢 Chegada: <strong>{horaFmt(valor.inicio)}</strong></span>
            <Local local={valor.localInicio} />
          </div>
          {valor.fim && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-2">
              <span>🏁 Saída: <strong>{horaFmt(valor.fim)}</strong></span>
              <Local local={valor.localFim} />
            </div>
          )}
          <p className="text-xs text-gray-600">
            ⏱️ Tempo de atendimento: <strong>{duracaoFmt(minutos)}</strong>{emAndamento ? " (em andamento)" : ""}
          </p>
          {emAndamento && (
            <>
              <button
                type="button"
                onClick={checkout}
                disabled={!!buscando}
                className="w-full rounded-lg bg-rbs px-4 py-3 text-sm font-bold text-white disabled:opacity-60"
              >
                {buscando ? "Pegando localização..." : "🏁 Encerrar atendimento (check-out)"}
              </button>
              <p className="text-[11px] text-gray-400">Se esquecer, a saída é marcada na hora em que a OS for salva.</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// Linha de resumo na lista de OS.
export function ResumoCheckin({ checkin }) {
  if (!checkin?.inicio) return null;
  return (
    <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900">
      <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-green-800">📍 Atendimento no local</h3>
      <p>
        Chegada {horaFmt(checkin.inicio)} • Saída {horaFmt(checkin.fim)}
        {checkin.duracaoMin != null && <> • <strong>{duracaoFmt(checkin.duracaoMin)}</strong></>}
      </p>
      <div className="mt-1 flex flex-wrap gap-3">
        {checkin.localInicio && (
          <a href={linkMapa(checkin.localInicio)} target="_blank" rel="noreferrer" className="text-xs font-semibold text-blue-700 underline">
            Local da chegada
          </a>
        )}
        {checkin.localFim && (
          <a href={linkMapa(checkin.localFim)} target="_blank" rel="noreferrer" className="text-xs font-semibold text-blue-700 underline">
            Local da saída
          </a>
        )}
      </div>
    </div>
  );
}

// Linhas no cabeçalho do relatório PMOC (PDF).
export function LinhasCheckinPDF({ checkin }) {
  if (!checkin?.inicio) return null;
  const estilo = { fontSize: "12px", color: "#666" };
  return (
    <>
      <div style={estilo}>
        Atendimento no local: chegada <strong>{horaFmt(checkin.inicio)}</strong> • saída{" "}
        <strong>{horaFmt(checkin.fim)}</strong>
        {checkin.duracaoMin != null && <> • duração <strong>{duracaoFmt(checkin.duracaoMin)}</strong></>}
      </div>
      {checkin.localInicio && (
        <div style={estilo}>
          Localização (GPS):{" "}
          <a href={linkMapa(checkin.localInicio)} style={{ color: "#1d4ed8" }}>
            {checkin.localInicio.lat}, {checkin.localInicio.lng}
          </a>
          {checkin.localInicio.precisao ? ` (±${checkin.localInicio.precisao} m)` : ""}
        </div>
      )}
    </>
  );
}
