import { CAMPOS_MEDICAO, avaliarMedicoes, numero, fmt, temMedicoes } from "../lib/medicoes";

// Formulário de medições na execução da OS (todos os campos são opcionais).
export function FormMedicoes({ valores, onChange }) {
  const { deltaT, alertas } = avaliarMedicoes(valores);
  const set = (id, v) => onChange({ ...valores, [id]: v });
  return (
    <div className="bg-white rounded-xl shadow p-5 mb-4">
      <h2 className="font-semibold">Medições técnicas (opcional)</h2>
      <p className="text-xs text-gray-500 mb-3">
        Registre o que mediu. O app calcula o ΔT e avisa se algo saiu da faixa usual. Tudo aparece no relatório do cliente e no PMOC.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {CAMPOS_MEDICAO.map((c) => (
          <label key={c.id} className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase text-gray-600">{c.rotulo}</span>
            <div className="flex items-center rounded-lg border focus-within:ring-2 focus-within:ring-blue-300">
              <input
                type="text"
                inputMode="decimal"
                className="w-full min-w-0 rounded-lg p-2 text-sm outline-none"
                placeholder={c.dica}
                value={valores[c.id] ?? ""}
                onChange={(e) => set(c.id, e.target.value.replace(/[^0-9.,-]/g, ""))}
              />
              <span className="shrink-0 pr-2 text-xs font-semibold text-gray-500">{c.unidade}</span>
            </div>
          </label>
        ))}
      </div>
      {deltaT !== null && (
        <p className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-900">
          ΔT (retorno − insuflamento): {fmt(deltaT)} °C
        </p>
      )}
      {alertas.length > 0 && (
        <ul className="mt-2 space-y-1">
          {alertas.map((a, i) => (
            <li key={i} className={`rounded-lg px-3 py-2 text-xs ${a.nivel === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>
              {a.nivel === "ok" ? "✅ " : "⚠️ "}{a.texto}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function linhas(m) {
  const { deltaT } = avaliarMedicoes(m);
  const ls = CAMPOS_MEDICAO.filter((c) => numero(m[c.id]) !== null).map((c) => [c.rotulo, `${fmt(numero(m[c.id]))} ${c.unidade}`]);
  if (deltaT !== null) ls.push(["ΔT (retorno − insuflamento)", `${fmt(deltaT)} °C`]);
  return ls;
}

// Bloco para os relatórios em PDF (estilos inline, como no restante do PDF).
export function BlocoMedicoesPDF({ medicoes }) {
  if (!temMedicoes(medicoes)) return null;
  const { alertas } = avaliarMedicoes(medicoes);
  return (
    <div style={{ marginBottom: "20px", padding: "15px", backgroundColor: "#eff6ff", borderLeft: "4px solid #1d4ed8" }}>
      <h2 style={{ fontSize: "14px", fontWeight: "bold", margin: "0 0 10px 0" }}>📏 MEDIÇÕES TÉCNICAS</h2>
      <table style={{ width: "100%", fontSize: "11px", borderCollapse: "collapse" }}>
        <tbody>
          {linhas(medicoes).map(([r, v]) => (
            <tr key={r} style={{ borderBottom: "1px solid #dbeafe" }}>
              <td style={{ padding: "5px 6px" }}>{r}</td>
              <td style={{ padding: "5px 6px", textAlign: "right", fontWeight: "bold" }}>{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {alertas.length > 0 && (
        <div style={{ marginTop: "8px", fontSize: "10.5px" }}>
          {alertas.map((a, i) => (
            <div key={i} style={{ color: a.nivel === "ok" ? "#047857" : "#b45309", margin: "2px 0" }}>
              {a.nivel === "ok" ? "✓" : "⚠"} {a.texto}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Versão compacta para a lista de OS.
export function ResumoMedicoes({ medicoes }) {
  if (!temMedicoes(medicoes)) return null;
  const { alertas } = avaliarMedicoes(medicoes);
  const atencao = alertas.filter((a) => a.nivel !== "ok");
  return (
    <div className="mb-4">
      <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Medições</h3>
      <div className="flex flex-wrap gap-1.5">
        {linhas(medicoes).map(([r, v]) => (
          <span key={r} className="rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-900">
            {r.split(" (")[0]}: <strong>{v}</strong>
          </span>
        ))}
      </div>
      {atencao.map((a, i) => (
        <p key={i} className="mt-1 text-xs text-amber-800">⚠️ {a.texto}</p>
      ))}
    </div>
  );
}
