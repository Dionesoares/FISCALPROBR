import https from "node:https"
import { gunzipSync } from "node:zlib"
import { abrirPfx } from "@/lib/sefin"

export async function baixarPdfOficial(arquivo: Buffer, senha: string, chave: string) {
  if (!/^\d{50}$/.test(chave)) throw new Error("A chave de acesso da NFS-e é necessária para baixar o PDF oficial.")
  const certificado = abrirPfx(arquivo, senha)
  const api = await obter(certificado, `/danfse/${chave}`).catch(() => null)
  const pdfApi = api ? pdfDaResposta(api.corpo, api.encoding) : null
  if (pdfApi) return pdfApi
  const portal = await baixarNoPortal(certificado, chave).catch((erro: unknown) => {
    if (erro instanceof Error && /certificado|Receita Federal/i.test(erro.message)) throw erro
    return null
  })
  if (portal) return portal
  if (api?.status === 401 || api?.status === 403) {
    throw new Error("O Emissor Nacional não autorizou o download deste PDF com o certificado informado.")
  }
  if (api?.status === 404) throw new Error("O Emissor Nacional não encontrou o PDF desta NFS-e.")
  throw new Error((api && mensagem(api.corpo, api.encoding)) || "O Emissor Nacional não devolveu o PDF oficial desta NFS-e.")
}

async function baixarNoPortal(certificado: { keyPem: string; certPem: string }, chave: string) {
  const entrada = await seguir(certificado, "https://www.nfse.gov.br/EmissorNacional/Certificado", "")
  const arquivo = await seguir(certificado, `https://www.nfse.gov.br/EmissorNacional/Notas/Download/DANFSe/${chave}`, entrada.cookies)
  return pdfDaResposta(arquivo.corpo, arquivo.encoding)
}

export function pdfDaResposta(bruto: Buffer, encoding = "") {
  const corpo = abrir(bruto, encoding)
  const inicio = corpo.indexOf("%PDF")
  if (inicio >= 0 && inicio < 32) return inicio === 0 ? corpo : corpo.subarray(inicio)
  try {
    const json = JSON.parse(corpo.toString("utf8")) as unknown
    return pdfDe(json)
  } catch {
    return null
  }
}

async function seguir(certificado: { keyPem: string; certPem: string }, inicio: string, cookies: string) {
  let url = inicio
  let sessao = cookies
  for (let passo = 0; passo < 8; passo += 1) {
    const resposta = await pedir(certificado, url, sessao)
    sessao = resposta.cookies
    if (resposta.status >= 300 && resposta.status < 400 && resposta.location) {
      url = new URL(resposta.location, url).toString()
      continue
    }
    return resposta
  }
  throw new Error("O Emissor Nacional não concluiu o acesso com o certificado.")
}

function pedir(certificado: { keyPem: string; certPem: string }, url: string, cookies: string) {
  const alvo = new URL(url)
  const agente = new https.Agent({
    key: certificado.keyPem,
    cert: certificado.certPem,
    minVersion: "TLSv1.2",
    maxVersion: "TLSv1.2",
    ALPNProtocols: ["http/1.1"],
    keepAlive: false,
  })
  return new Promise<{ status: number; location: string; cookies: string; corpo: Buffer; encoding: string }>((resolve, reject) => {
    const requisicao = https.request(
      {
        protocol: alvo.protocol,
        hostname: alvo.hostname,
        port: alvo.port || undefined,
        servername: alvo.hostname,
        path: `${alvo.pathname}${alvo.search}`,
        method: "GET",
        headers: {
          Accept: "application/pdf, text/html, */*",
          Connection: "close",
          "User-Agent": "FISCALPROBR/1.0",
          ...(cookies ? { Cookie: cookies } : {}),
        },
        agent: agente,
        timeout: 30000,
      },
      (resposta) => {
        const partes: Buffer[] = []
        resposta.on("data", (parte) => partes.push(Buffer.isBuffer(parte) ? parte : Buffer.from(parte)))
        resposta.on("end", () => {
          agente.destroy()
          const recebidos = resposta.headers["set-cookie"]
          resolve({
            status: resposta.statusCode || 0,
            location: String(resposta.headers.location || ""),
            cookies: juntarCookies(cookies, Array.isArray(recebidos) ? recebidos : recebidos ? [recebidos] : []),
            corpo: Buffer.concat(partes),
            encoding: String(resposta.headers["content-encoding"] || ""),
          })
        })
      },
    )
    requisicao.on("timeout", () => requisicao.destroy(new Error("O Emissor Nacional não respondeu a tempo.")))
    requisicao.on("error", (erro) => {
      agente.destroy()
      if (/certificate|alert|handshake|unknown ca/i.test(erro.message || "")) {
        reject(new Error("A Receita Federal não aceitou este certificado na conexão. Use o certificado digital A1 da empresa."))
        return
      }
      reject(new Error("Não foi possível baixar o PDF no Emissor Nacional."))
    })
    requisicao.end()
  })
}

export function juntarCookies(atual: string, novos: string[]) {
  const mapa = new Map<string, string>()
  for (const parte of atual.split(";").map((item) => item.trim()).filter(Boolean)) {
    const [nome, ...resto] = parte.split("=")
    if (nome) mapa.set(nome, resto.join("="))
  }
  for (const header of novos) {
    const [nome, ...resto] = header.split(";")[0].split("=")
    if (nome?.trim()) mapa.set(nome.trim(), resto.join("="))
  }
  return [...mapa.entries()].map(([nome, valor]) => `${nome}=${valor}`).join("; ")
}

function obter(certificado: { keyPem: string; certPem: string }, path: string) {
  const agente = new https.Agent({
    key: certificado.keyPem,
    cert: certificado.certPem,
    minVersion: "TLSv1.2",
    maxVersion: "TLSv1.2",
    ALPNProtocols: ["http/1.1"],
    keepAlive: false,
  })
  return new Promise<{ status: number; corpo: Buffer; encoding: string }>((resolve, reject) => {
    const requisicao = https.request(
      {
        hostname: "adn.nfse.gov.br",
        servername: "adn.nfse.gov.br",
        path,
        method: "GET",
        headers: { Accept: "application/pdf, application/json", Connection: "close", "User-Agent": "FISCALPROBR/1.0" },
        agent: agente,
        timeout: 30000,
      },
      (resposta) => {
        const partes: Buffer[] = []
        resposta.on("data", (parte) => partes.push(Buffer.isBuffer(parte) ? parte : Buffer.from(parte)))
        resposta.on("end", () => {
          agente.destroy()
          resolve({ status: resposta.statusCode || 0, corpo: Buffer.concat(partes), encoding: String(resposta.headers["content-encoding"] || "") })
        })
      },
    )
    requisicao.on("timeout", () => requisicao.destroy(new Error("O Emissor Nacional não respondeu a tempo.")))
    requisicao.on("error", (erro) => {
      agente.destroy()
      if (/certificate|alert|handshake|unknown ca/i.test(erro.message || "")) {
        reject(new Error("A Receita Federal não aceitou este certificado na conexão. Use o certificado digital A1 da empresa."))
        return
      }
      reject(new Error("Não foi possível baixar o PDF no Emissor Nacional."))
    })
    requisicao.end()
  })
}

function pdfDe(valor: unknown): Buffer | null {
  if (typeof valor === "string") return pdfDeTexto(valor)
  if (!valor || typeof valor !== "object") return null
  for (const item of Object.values(valor)) {
    const pdf = pdfDe(item)
    if (pdf) return pdf
  }
  return null
}

function pdfDeTexto(valor: string) {
  const limpo = valor.replace(/\s/g, "")
  if (limpo.length < 40 || !/^[A-Za-z0-9+/=]+$/.test(limpo)) return null
  try {
    const bytes = Buffer.from(limpo, "base64")
    const aberto = bytes.length > 2 && bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes
    return aberto.subarray(0, 4).toString() === "%PDF" ? Buffer.from(aberto) : null
  } catch {
    return null
  }
}

function abrir(bruto: Buffer, encoding: string) {
  if (encoding.toLowerCase().includes("gzip") || (bruto.length > 2 && bruto[0] === 0x1f && bruto[1] === 0x8b)) {
    try {
      return Buffer.from(gunzipSync(bruto))
    } catch {
      return bruto
    }
  }
  return bruto
}

function mensagem(bruto: Buffer, encoding: string) {
  try {
    const json = JSON.parse(abrir(bruto, encoding).toString("utf8")) as { Erros?: Array<Record<string, string>>; erros?: Array<Record<string, string>> }
    const erros = json.Erros || json.erros || []
    return erros.map((item) => item.Descricao || item.descricao || "").filter(Boolean).join(" ")
  } catch {
    return ""
  }
}
