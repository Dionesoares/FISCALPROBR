import https from "node:https"
import { gunzipSync } from "node:zlib"
import { abrirPfx } from "@/lib/sefin"
import { chavesCanceladas, motivoCancelamento, notaDoXml, type NotaPortal } from "@/lib/nfse-portal"
import { digits } from "@/lib/format"

const LOTES_POR_CHAMADA = 12

export type LotePortal = {
  notas: NotaPortal[]
  canceladas: string[]
  motivos: Record<string, string>
  proximoNsu: number
  completo: boolean
}

export async function baixarLotePortal(arquivo: Buffer, senha: string, cnpj: string, nsuInicial = 0): Promise<LotePortal> {
  const consulta = digits(cnpj)
  if (consulta.length !== 14) throw new Error("Informe o CNPJ da empresa para carregar as notas do Emissor Nacional.")
  const certificado = abrirPfx(arquivo, senha)
  const notas: NotaPortal[] = []
  const canceladas = new Map<string, string>()
  let nsu = Math.max(0, nsuInicial)
  let completo = false
  for (let lote = 0; lote < LOTES_POR_CHAMADA; lote += 1) {
      const resposta = await consultar(certificado, `/contribuintes/DFe/${nsu}?lote=true&cnpjConsulta=${consulta}`)
      if (resposta.status === 404 || resposta.dados?.StatusProcessamento === "NENHUM_DOCUMENTO_LOCALIZADO") {
        completo = true
        break
      }
      if (resposta.status < 200 || resposta.status >= 300 || resposta.dados?.StatusProcessamento === "REJEICAO") {
        throw new Error(mensagens(resposta.dados) || "O ambiente nacional não devolveu as notas desta empresa.")
      }
      const documentos = lista(resposta.dados?.LoteDFe)
      if (!documentos.length) {
        completo = true
        break
      }
      let maior = nsu
      for (const documento of documentos) {
        const numero = Number(documento.NSU ?? documento.nsu)
        if (Number.isFinite(numero) && numero > maior) maior = numero
        const xml = abrirXml(String(documento.ArquivoXml || documento.arquivoXml || ""))
        if (!xml) continue
        const motivo = motivoCancelamento(xml)
        for (const chave of chavesCanceladas(xml)) canceladas.set(chave, motivo || canceladas.get(chave) || "")
        const nota = notaDoXml(xml, consulta)
        if (nota) notas.push(nota)
      }
      if (maior <= nsu) {
        completo = true
        break
      }
      nsu = maior
  }
  return { notas, canceladas: [...canceladas.keys()], motivos: Object.fromEntries(canceladas), proximoNsu: nsu, completo }
}

function consultar(certificado: { keyPem: string; certPem: string }, path: string) {
  return consultarUmaVez(certificado, path).catch((erro: Error) => {
    if (!/interrompida|ECONN|socket|timed out|reset|hang up/i.test(erro.message)) throw erro
    return consultarUmaVez(certificado, path)
  })
}

function consultarUmaVez(certificado: { keyPem: string; certPem: string }, path: string) {
  const agente = new https.Agent({
    key: certificado.keyPem,
    cert: certificado.certPem,
    minVersion: "TLSv1.2",
    maxVersion: "TLSv1.2",
    ALPNProtocols: ["http/1.1"],
    keepAlive: false,
  })
  return new Promise<{ status: number; dados: Record<string, unknown> | null }>((resolve, reject) => {
    const requisicao = https.request(
      {
        hostname: "adn.nfse.gov.br",
        servername: "adn.nfse.gov.br",
        path,
        method: "GET",
        headers: { Accept: "application/json", Connection: "close", "User-Agent": "FISCALPROBR/1.0" },
        agent: agente,
        timeout: 30000,
      },
      (resposta) => {
        const partes: Buffer[] = []
        resposta.on("data", (parte) => partes.push(Buffer.isBuffer(parte) ? parte : Buffer.from(parte)))
        resposta.on("end", () => {
          agente.destroy()
          resolve({ status: resposta.statusCode || 0, dados: lerJson(Buffer.concat(partes), String(resposta.headers["content-encoding"] || "")) })
        })
      },
    )
    requisicao.on("timeout", () => requisicao.destroy(new Error("O ambiente nacional não respondeu a tempo.")))
    requisicao.on("error", (erro) => {
      agente.destroy()
      const texto = erro.message || ""
      if (/certificate|alert|handshake|unknown ca/i.test(texto)) {
        reject(new Error("A Receita Federal não aceitou este certificado na conexão. Use o certificado digital A1 da empresa."))
        return
      }
      if (/tempo/i.test(texto)) {
        reject(erro)
        return
      }
      reject(new Error("Não foi possível consultar as notas no Emissor Nacional. A conexão foi interrompida."))
    })
    requisicao.end()
  })
}

function lerJson(bruto: Buffer, encoding: string) {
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

function lista(valor: unknown) {
  return Array.isArray(valor) ? (valor as Record<string, unknown>[]) : []
}

function abrirXml(conteudo: string) {
  if (!conteudo) return ""
  try {
    return gunzipSync(Buffer.from(conteudo, "base64")).toString("utf8")
  } catch {
    return ""
  }
}

function mensagens(dados: Record<string, unknown> | null) {
  const erros = dados?.Erros || dados?.erros
  if (!Array.isArray(erros)) return ""
  return erros
    .map((item) => {
      if (!item || typeof item !== "object") return ""
      const registro = item as Record<string, unknown>
      return [registro.Codigo || registro.codigo, registro.Descricao || registro.descricao].filter(Boolean).join(" — ")
    })
    .filter(Boolean)
    .join(" ")
}
