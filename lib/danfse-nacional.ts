import https from "node:https"
import { gunzipSync } from "node:zlib"
import { abrirPfx } from "@/lib/sefin"

export async function baixarPdfOficial(arquivo: Buffer, senha: string, chave: string) {
  if (!/^\d{50}$/.test(chave)) throw new Error("A chave de acesso da NFS-e é necessária para baixar o PDF oficial.")
  const certificado = abrirPfx(arquivo, senha)
  const resposta = await obter(certificado, `/danfse/${chave}`)
  if (resposta.status === 401 || resposta.status === 403) {
    throw new Error("O Emissor Nacional não autorizou o download deste PDF com o certificado informado.")
  }
  const pdf = pdfDaResposta(resposta.corpo, resposta.encoding)
  if (pdf) return pdf
  if (resposta.status === 404) throw new Error("O Emissor Nacional não encontrou o PDF desta NFS-e.")
  throw new Error(mensagem(resposta.corpo, resposta.encoding) || "O Emissor Nacional não devolveu o PDF oficial desta NFS-e.")
}

export function pdfDaResposta(bruto: Buffer, encoding = "") {
  const corpo = abrir(bruto, encoding)
  if (corpo.subarray(0, 4).toString() === "%PDF") return corpo
  try {
    const json = JSON.parse(corpo.toString("utf8")) as unknown
    return pdfDe(json)
  } catch {
    return null
  }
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
