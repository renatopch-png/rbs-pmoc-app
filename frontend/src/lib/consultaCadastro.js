// Consulta de CNPJ (BrasilAPI, dados públicos da Receita Federal) e de CEP
// (ViaCEP, com BrasilAPI como reserva) para preencher o cadastro do cliente.
// As duas APIs são gratuitas, sem chave e aceitam chamadas direto do navegador.

export const soDigitos = (v) => String(v || "").replace(/\D/g, "");

// Confere os dígitos verificadores do CNPJ.
export function cnpjValido(valor) {
  const c = soDigitos(valor);
  if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
  const dv = (base) => {
    let soma = 0;
    let peso = base.length - 7;
    for (const n of base) {
      soma += Number(n) * peso--;
      if (peso < 2) peso = 9;
    }
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  const d1 = dv(c.slice(0, 12));
  const d2 = dv(c.slice(0, 12) + d1);
  return c.endsWith(`${d1}${d2}`);
}

export function formatarCNPJ(valor) {
  const c = soDigitos(valor).slice(0, 14);
  return c
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

export function formatarCEP(valor) {
  const c = soDigitos(valor).slice(0, 8);
  return c.length > 5 ? `${c.slice(0, 5)}-${c.slice(5)}` : c;
}

function formatarTelefone(dddNumero) {
  const t = soDigitos(dddNumero);
  if (t.length < 10) return "";
  const ddd = t.slice(0, 2);
  const num = t.slice(2);
  return num.length === 9
    ? `(${ddd}) ${num.slice(0, 5)}-${num.slice(5)}`
    : `(${ddd}) ${num.slice(0, 4)}-${num.slice(4)}`;
}

// Deixa "RUA DAS FLORES" como "Rua das Flores".
function nomeProprio(txt) {
  const minusculas = ["da", "das", "de", "do", "dos", "e"];
  return String(txt || "")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((p, i) => (i > 0 && minusculas.includes(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)))
    .join(" ");
}

// Monta o endereço no formato usado no app:
// "Rua X, 10 / sala 2 – Bairro, Cidade/UF – CEP 00000-000"
export function montarEndereco({ logradouro, numero, complemento, bairro, cidade, uf, cep }) {
  const rua = [logradouro, numero].filter(Boolean).join(", ");
  const ruaCompl = [rua, complemento].filter(Boolean).join(" / ");
  const cidadeUf = [cidade, uf].filter(Boolean).join("/");
  const local = [bairro, cidadeUf].filter(Boolean).join(", ");
  const partes = [ruaCompl, local].filter(Boolean);
  if (soDigitos(cep).length === 8) partes.push(`CEP ${formatarCEP(cep)}`);
  return partes.join(" – ");
}

async function buscarJSON(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (r.status === 404 || r.status === 400) return null;
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

// Retorna { razaoSocial, nomeFantasia, telefone, cep, endereco, situacao } ou lança erro com mensagem amigável.
export async function buscarCNPJ(valor) {
  const c = soDigitos(valor);
  if (!cnpjValido(c)) throw new Error("CNPJ inválido. Confira os 14 números.");
  let d;
  try {
    d = await buscarJSON(`https://brasilapi.com.br/api/cnpj/v1/${c}`);
  } catch {
    throw new Error("Não consegui consultar agora. Verifique a internet e tente de novo.");
  }
  if (!d) throw new Error("CNPJ não encontrado na Receita Federal.");
  // Às vezes o tipo ("RUA") já vem dentro do logradouro: não repete.
  const tipo = String(d.descricao_tipo_de_logradouro || "").trim();
  const rua = String(d.logradouro || "").trim();
  const logradouro = nomeProprio(
    tipo && !rua.toUpperCase().startsWith(tipo.toUpperCase() + " ") ? `${tipo} ${rua}` : rua
  );
  return {
    razaoSocial: d.razao_social || "",
    nomeFantasia: d.nome_fantasia || "",
    telefone: formatarTelefone(d.ddd_telefone_1),
    cep: formatarCEP(d.cep),
    situacao: d.descricao_situacao_cadastral || "",
    endereco: montarEndereco({
      logradouro,
      numero: d.numero === "S/N" ? "s/n" : d.numero || "",
      complemento: nomeProprio(d.complemento),
      bairro: nomeProprio(d.bairro),
      cidade: nomeProprio(d.municipio),
      uf: d.uf,
      cep: d.cep,
    }),
  };
}

// Retorna { logradouro, bairro, cidade, uf, cep } ou lança erro com mensagem amigável.
export async function buscarCEP(valor) {
  const c = soDigitos(valor);
  if (c.length !== 8) throw new Error("CEP deve ter 8 números.");
  let falhou = false;
  try {
    const d = await buscarJSON(`https://viacep.com.br/ws/${c}/json/`);
    if (d && !d.erro) {
      return { logradouro: d.logradouro, bairro: d.bairro, cidade: d.localidade, uf: d.uf, cep: c };
    }
  } catch {
    falhou = true;
  }
  try {
    const d = await buscarJSON(`https://brasilapi.com.br/api/cep/v1/${c}`);
    if (d) return { logradouro: d.street, bairro: d.neighborhood, cidade: d.city, uf: d.state, cep: c };
  } catch {
    falhou = true;
  }
  throw new Error(
    falhou ? "Não consegui consultar agora. Verifique a internet e tente de novo." : "CEP não encontrado."
  );
}
