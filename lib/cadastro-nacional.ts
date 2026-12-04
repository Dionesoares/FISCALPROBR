import https from "node:https"
import { gunzipSync } from "node:zlib"
import { abrirPfx } from "@/lib/sefin"
import { digits } from "@/lib/format"

export type CadastroEmpresa = {
  documento: string
  razao_social: string
  nome_fantasia: string
  im: string
  cep: string
  logradouro: string
  numero: string
  bairro: string
  cidade: string
  uf: string
  regime: "" | "simples"
  situacao: string
}

const UFS: Record<string, string> = {
  "11": "RO", "12": "AC", "13": "AM", "14": "RR", "15": "PA", "16": "AP", "17": "TO",
  "21": "MA", "22": "PI", "23": "CE", "24": "RN", "25": "PB", "26": "PE", "27": "AL",
  "28": "SE", "29": "BA", "31": "MG", "32": "ES", "33": "RJ", "35": "SP", "41": "PR",
  "42": "SC", "43": "RS", "50": "MS", "51": "MT", "52": "GO", "53": "DF",
}

export async function consultarCadastroNacional(arquivo: Buffer, senha: string, documento: string): Promise<CadastroEmpresa> {
  const inscricao = digits(documento)
  if (inscricao.length !== 11 && inscricao.length !== 14) {
    throw new Error("Informe o CPF com 11 dígitos ou o CNPJ com 14 dígitos.")
  }
  const certificado = abrirPfx(arquivo, senha)
  const agente = new https.Agent({
    key: certificado.keyPem,
    cert: certificado.certPem,
    ALPNProtocols: ["http/1.1"],
    keepAlive: false,
  })
  try {
    const primeira = await consultar(agente, `/cnc/consulta/cad?inscricaoFederal=${inscricao}`)
    let cadastro = await cadastroDaResposta(primeira, inscricao)
    if (!cadastro && inscricao.length === 14) {
      const municipio = await codigoMunicipioDoCnpj(inscricao)
      if (municipio) {
        const segunda = await consultar(agente, `/cnc/consulta/cad?codMunicipio=${municipio}&inscricaoFederal=${inscricao}`)
        cadastro = await cadastroDaResposta(segunda, inscricao)
      }
    }
    if (!cadastro) throw new Error("O Emissor Nacional não encontrou cadastro para este CPF ou CNPJ.")
    return completarEndereco(cadastro)
  } finally {
    agente.destroy()
  }
}

async function cadastroDaResposta(resposta: { status: number; dados: Record<string, unknown> | null }, inscricao: string) {
  if (resposta.status === 401 || resposta.status === 403) {
    throw new Error("O Emissor Nacional não autorizou esta consulta com o certificado informado. Use o certificado da empresa ou de um procurador.")
  }
  if (!resposta.dados) return null
  const aviso = mensagens(resposta.dados)
  const temCadastro = Boolean(resposta.dados.StatusProcessamento || resposta.dados.statusProcessamento || listaCadastro(resposta.dados).length)
  if (resposta.status >= 400 && !temCadastro) {
    if (aviso && !/municip/i.test(aviso)) throw new Error(aviso)
    return null
  }
  return lerCadastro(resposta.dados, inscricao)
}

async function codigoMunicipioDoCnpj(cnpj: string) {
  try {
    const resposta = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`)
    if (!resposta.ok) return ""
    const dados = await resposta.json() as { codigo_municipio_ibge?: number | string; codigo_municipio?: number | string }
    const codigo = digits(String(dados.codigo_municipio_ibge || dados.codigo_municipio || ""))
    return codigo.length === 7 ? codigo : ""
  } catch {
    return ""
  }
}

export function lerCadastro(dados: Record<string, unknown>, documento: string): (CadastroEmpresa & { codigoMunicipio?: string }) | null {
  const status = String(dados.StatusProcessamento || dados.statusProcessamento || "")
  if (status === "NENHUM_DOCUMENTO_LOCALIZADO") return null
  if (status === "REJEICAO") throw new Error(mensagens(dados) || "O Emissor Nacional recusou a consulta cadastral.")
  const lista = listaCadastro(dados)
  const registros = lista.filter((item): item is Record<string, unknown> => !!item && typeof item === "object")
  const escolhido = registros.find((item) => texto(registro(item.InfCad), "SituacaoEmissaoNFSe") === "HABILITADO") || registros[0]
  if (!escolhido) return null
  const info = registro(escolhido.InfCad)
  const endereco = registro(info?.InfoEndereco || info?.Endereco)
  const municipio = String(escolhido.CodigoMunicipio || "")
  const ufCodigo = String(escolhido.CodigoUF || "")
  const opcao = String(escolhido.OpcaoSimplesNacional || info?.OpcaoSimplesNacional || "")
  return {
    documento: digits(texto(info, "Inscricao") || documento),
    razao_social: texto(info, "RazaoSocial", "Nome"),
    nome_fantasia: texto(info, "NomeFantasia"),
    im: texto(info, "InscricaoMunicipal"),
    cep: digits(texto(endereco, "CEP", "Cep")),
    logradouro: texto(endereco, "Logradouro", "xLgr", "Endereco"),
    numero: texto(endereco, "Numero", "nro"),
    bairro: texto(endereco, "Bairro", "xBairro"),
    cidade: texto(endereco, "Municipio", "xMun", "Cidade"),
    uf: (texto(endereco, "UF", "Uf") || UFS[ufCodigo] || "").toUpperCase(),
    regime: regimeDe(opcao),
    situacao: texto(info, "SituacaoEmissaoNFSe") || texto(info, "SituacaoCadastral") || status,
    codigoMunicipio: digits(municipio),
  }
}

async function completarEndereco(cadastro: CadastroEmpresa & { codigoMunicipio?: string }) {
  if ((!cadastro.cidade || !cadastro.uf) && cadastro.codigoMunicipio) {
    const municipio = await municipioIbge(cadastro.codigoMunicipio)
    cadastro.cidade = cadastro.cidade || municipio?.cidade || ""
    cadastro.uf = cadastro.uf || municipio?.uf || ""
  }
  if (cadastro.cep.length === 8 && !cadastro.logradouro) {
    const postal = await viaCep(cadastro.cep)
    if (postal) {
      cadastro.logradouro = postal.logradouro || cadastro.logradouro
      cadastro.bairro = cadastro.bairro || postal.bairro || ""
      cadastro.cidade = cadastro.cidade || postal.localidade || ""
      cadastro.uf = cadastro.uf || postal.uf || ""
    }
  }
  const { codigoMunicipio: _codigo, ...limpo } = cadastro
  return limpo
}

function regimeDe(valor: string): "" | "simples" {
  const textoLimpo = valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase()
  if (!textoLimpo || textoLimpo === "NENHUM" || textoLimpo.includes("NAO")) return ""
  if (textoLimpo.includes("SIMPLES") || textoLimpo.includes("MEI") || textoLimpo.includes("OPTANTE") || textoLimpo.includes("ME")) return "simples"
  return ""
}

function listaCadastro(dados: Record<string, unknown>) {
  for (const [chave, valor] of Object.entries(dados)) {
    if (chave.toLowerCase() === "listacadastromunicipal" && Array.isArray(valor)) return valor
  }
  return []
}

export function lerCorpo(bruto: Buffer, encoding = "") {
  let corpo = bruto
  if (encoding.toLowerCase().includes("gzip") || (corpo.length > 2 && corpo[0] === 0x1f && corpo[1] === 0x8b)) {
    try {
      corpo = Buffer.from(gunzipSync(corpo))
    } catch {
      corpo = bruto
    }
  }
  try {
    const dados = JSON.parse(corpo.toString("utf8").replace(/^\uFEFF/, "")) as unknown
    return dados && typeof dados === "object" ? dados as Record<string, unknown> : null
  } catch {
    return null
  }
}

function registro(valor: unknown) {
  return valor && typeof valor === "object" ? valor as Record<string, unknown> : null
}

function texto(origem: Record<string, unknown> | null, ...chaves: string[]) {
  if (!origem) return ""
  for (const chave of chaves) {
    const valor = origem[chave]
    if (valor !== undefined && valor !== null && String(valor).trim()) return String(valor).trim()
  }
  return ""
}

function mensagens(dados: Record<string, unknown> | null) {
  const erros = dados?.Erros || dados?.erros
  if (!Array.isArray(erros)) return ""
  return erros
    .map((item) => {
      if (!item || typeof item !== "object") return ""
      const registroErro = item as Record<string, unknown>
      return [registroErro.Codigo || registroErro.codigo, registroErro.Descricao || registroErro.descricao].filter(Boolean).join(" — ")
    })
    .filter(Boolean)
    .join(" ")
}

function consultar(agente: https.Agent, path: string) {
  return new Promise<{ status: number; dados: Record<string, unknown> | null }>((resolve, reject) => {
    const requisicao = https.request(
      {
        hostname: "adn.nfse.gov.br",
        path,
        method: "GET",
        headers: { Accept: "application/json", "User-Agent": "FISCALPROBR/1.0" },
        agent: agente,
        timeout: 30000,
      },
      (resposta) => {
        const partes: Buffer[] = []
        resposta.on("data", (parte) => partes.push(Buffer.isBuffer(parte) ? parte : Buffer.from(parte)))
        resposta.on("end", () => {
          resolve({ status: resposta.statusCode || 0, dados: lerCorpo(Buffer.concat(partes), String(resposta.headers["content-encoding"] || "")) })
        })
      },
    )
    requisicao.on("timeout", () => requisicao.destroy(new Error("O Emissor Nacional não respondeu a tempo.")))
    requisicao.on("error", (erro) => {
      if (/certificate|alert|handshake|unknown ca/i.test(erro.message || "")) {
        reject(new Error("A Receita Federal não aceitou este certificado na conexão. Use o certificado digital A1 da empresa."))
        return
      }
      reject(new Error("Não foi possível consultar o cadastro no Emissor Nacional."))
    })
    requisicao.end()
  })
}

async function municipioIbge(codigo: string) {
  try {
    const resposta = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/municipios/${codigo}`)
    if (!resposta.ok) return null
    const dados = await resposta.json() as { nome?: string; microrregiao?: { mesorregiao?: { UF?: { sigla?: string } } } }
    return { cidade: dados.nome || "", uf: dados.microrregiao?.mesorregiao?.UF?.sigla || "" }
  } catch {
    return null
  }
}

async function viaCep(cep: string) {
  try {
    const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
    if (!resposta.ok) return null
    const dados = await resposta.json() as { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string }
    if (dados.erro) return null
    return dados
  } catch {
    return null
  }
}
