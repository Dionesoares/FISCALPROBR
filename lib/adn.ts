import https from "node:https"
import { gunzipSync } from "node:zlib"
import { abrirPfx } from "@/lib/sefin"
import { chavesCanceladas, notaDoXml, type NotaPortal } from "@/lib/nfse-portal"
import { digits } from "@/lib/format"

const LOTES_POR_CHAMADA = 12

export type LotePortal = {
  notas: NotaPortal[]
  canceladas: string[]
  proximoNsu: number
  completo: boolean
}

export async function baixarLotePortal(arquivo: Buffer, senha: string, cnpj: string, nsuInicial = 0): Promise<LotePortal> {
  const consulta = digits(cnpj)
  if (consulta.length !== 14) throw new Error("Informe o CNPJ da empresa para carregar as notas do Emissor Nacional.")
  const certificado = abrirPfx(arquivo, senha)
  const agente = new https.Agent({
    key: certificado.keyPem,
    cert: certificado.certPem,
    ALPNProtocols: ["http/1.1"],
    keepAlive: true,
  })
  const notas: NotaPortal[] = []
  const canceladas = new Set<string>()
  let nsu = Math.max(0, nsuInicial)
  let completo = false
  try {
    for (let lote = 0; lote < LOTES_POR_CHAMADA; lote += 1) {
      const resposta = await consultar(agente, `/contribuintes/DFe/${nsu}?lote=true&cnpjConsulta=${consulta}`)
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
        for (const chave of chavesCanceladas(xml)) canceladas.add(chave)
        const nota = notaDoXml(xml, consulta)
        if (nota) notas.push(nota)
      }
      if (maior <= nsu) {
        completo = true
        break
      }
      nsu = maior
    }
  } finally {
    agente.destroy()
  }
  return { notas, canceladas: [...canceladas], proximoNsu: nsu, completo }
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
          const bruto = Buffer.concat(partes)
          const texto = (resposta.headers["content-encoding"] === "gzip" ? gunzipSync(bruto) : bruto).toString("utf8")
          let dados: Record<string, unknown> | null = null
          try {
            dados = JSON.parse(texto) as Record<string, unknown>
          } catch {
            dados = null
          }
          resolve({ status: resposta.statusCode || 0, dados })
        })
      },
    )
    requisicao.on("timeout", () => requisicao.destroy(new Error("O ambiente nacional não respondeu a tempo.")))
    requisicao.on("error", (erro) => {
      if (/certificate|alert|handshake|unknown ca/i.test(erro.message || "")) {
        reject(new Error("A Receita Federal não aceitou este certificado na conexão. Use o certificado digital A1 da empresa."))
        return
      }
      reject(new Error("Não foi possível consultar as notas no Emissor Nacional."))
    })
    requisicao.end()
  })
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
