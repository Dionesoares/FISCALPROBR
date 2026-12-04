import https from "node:https"
import { gunzipSync, gzipSync } from "node:zlib"
import forge from "node-forge"
import { SignedXml } from "xml-crypto"
import { escolherNumeroLivre, idDps, montarDps, type PedidoDps } from "@/lib/dps"
import { digits } from "@/lib/format"

const SEFIN_HOST = "sefin.nfse.gov.br"
const SEFIN_PATH = "/SefinNacional/nfse"

export type ResultadoEmissao = {
  chave: string
  xml: string
  protocolo: string
  numero: string
}

type CertificadoAberto = {
  keyPem: string
  certPem: string
}

export function abrirPfx(arquivo: Buffer, senha: string): CertificadoAberto {
  let pacote
  try {
    const binario = forge.util.createBuffer(arquivo.toString("binary"))
    pacote = forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(binario), false, senha)
  } catch {
    throw new Error("Não foi possível abrir o certificado. Confira o arquivo A1 e a senha de acesso.")
  }
  const certificados = pacote.getBags({ bagType: forge.pki.oids.certBag })[forge.pki.oids.certBag] || []
  const chaves =
    pacote.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag })[forge.pki.oids.pkcs8ShroudedKeyBag] ||
    pacote.getBags({ bagType: forge.pki.oids.keyBag })[forge.pki.oids.keyBag] ||
    []
  const comCertificado = certificados.filter((item) => item.cert)
  const chave = chaves.find((item) => item.key)?.key
  const certificado = comCertificado.find((item) => mesmaChave(item.cert, chave))?.cert || comCertificado[0]?.cert
  if (!certificado || !chave) throw new Error("O arquivo não contém um certificado digital A1.")
  if (certificado.validity.notAfter.getTime() < Date.now()) throw new Error("Este certificado digital está vencido.")
  const cadeia = [certificado, ...comCertificado.flatMap((item) => item.cert && item.cert !== certificado ? [item.cert] : [])]
  return {
    keyPem: forge.pki.privateKeyToPem(chave),
    certPem: cadeia.map((item) => forge.pki.certificateToPem(item)).join(""),
  }
}

function mesmaChave(certificado: forge.pki.Certificate | undefined, chave: forge.pki.PrivateKey | undefined) {
  if (!certificado || !chave) return false
  const publica = certificado.publicKey as forge.pki.rsa.PublicKey
  const privada = chave as forge.pki.rsa.PrivateKey
  return Boolean(publica?.n && privada?.n && publica.n.compareTo(privada.n) === 0)
}

export function assinarDps(xml: string, id: string, certificado: CertificadoAberto) {
  const assinatura = new SignedXml({
    privateKey: certificado.keyPem,
    publicCert: certificado.certPem,
  })
  assinatura.signatureAlgorithm = "http://www.w3.org/2001/04/xmldsig-more#rsa-sha256"
  assinatura.canonicalizationAlgorithm = "http://www.w3.org/TR/2001/REC-xml-c14n-20010315"
  assinatura.addReference({
    xpath: "//*[local-name(.)='infDPS']",
    uri: `#${id}`,
    digestAlgorithm: "http://www.w3.org/2001/04/xmlenc#sha256",
    transforms: [
      "http://www.w3.org/2000/09/xmldsig#enveloped-signature",
      "http://www.w3.org/TR/2001/REC-xml-c14n-20010315",
    ],
  })
  assinatura.computeSignature(xml, {
    location: { reference: "//*[local-name(.)='infDPS']", action: "after" },
  })
  const assinado = assinatura.getSignedXml()
  if (!assinatura.checkSignature(assinado)) throw new Error("A assinatura da DPS não conferiu antes do envio.")
  return assinado.startsWith("<?xml") ? assinado : `<?xml version="1.0" encoding="UTF-8"?>${assinado}`
}

export async function emitirNaSefin(pedido: PedidoDps, arquivo: Buffer, senha: string): Promise<ResultadoEmissao> {
  const certificado = abrirPfx(arquivo, senha)
  const inicio = await proximoNumeroLivre(certificado, pedido)
  let ultimo = "O ambiente nacional recusou a DPS."
  for (let incremento = 0; incremento < 8; incremento += 1) {
    const numero = String(inicio + incremento)
    try {
      return await transmitirDps(certificado, { ...pedido, numero })
    } catch (error) {
      ultimo = error instanceof Error ? error.message : ultimo
      if (!/E0014/.test(ultimo)) throw error
    }
  }
  throw new Error(ultimo)
}

async function proximoNumeroLivre(certificado: CertificadoAberto, pedido: PedidoDps) {
  const inicio = Number(digits(pedido.numero)) || 1
  try {
    return await escolherNumeroLivre(inicio, (numero) => dpsJaEmitida(certificado, pedido, numero))
  } catch {
    return inicio
  }
}

function dpsJaEmitida(certificado: CertificadoAberto, pedido: PedidoDps, numero: number) {
  const { id } = idDps(pedido.cLocEmi, pedido.cnpj, String(numero))
  return new Promise<boolean | null>((resolve) => {
    const agente = new https.Agent({
      key: certificado.keyPem,
      cert: certificado.certPem,
      ALPNProtocols: ["http/1.1"],
      keepAlive: false,
    })
    const requisicao = https.request(
      {
        hostname: SEFIN_HOST,
        path: `/SefinNacional/dps/${id}`,
        method: "HEAD",
        headers: { Accept: "application/json", "User-Agent": "FISCALPROBR/1.0" },
        agent: agente,
        timeout: 20000,
      },
      (resposta) => {
        resposta.resume()
        resposta.on("end", () => {
          agente.destroy()
          const status = resposta.statusCode || 0
          if (status >= 200 && status < 300) resolve(true)
          else if (status === 404) resolve(false)
          else resolve(null)
        })
      },
    )
    requisicao.on("timeout", () => {
      requisicao.destroy()
      resolve(null)
    })
    requisicao.on("error", () => {
      agente.destroy()
      resolve(null)
    })
    requisicao.end()
  })
}

async function transmitirDps(certificado: CertificadoAberto, pedido: PedidoDps): Promise<ResultadoEmissao> {
  const dps = montarDps(pedido)
  const xml = assinarDps(dps.xml, dps.id, certificado)
  const corpo = JSON.stringify({ dpsXmlGZipB64: gzipSync(Buffer.from(xml, "utf8")).toString("base64") })
  const resposta = await postar(certificado, corpo)
  return lerRespostaEmissao(resposta.status, resposta.texto, dps.id, pedido.numero)
}

export function lerRespostaEmissao(status: number, corpo: string, protocoloFallback = "", numero = ""): ResultadoEmissao {
  const dados = json(corpo)
  const mensagem = mensagens(dados)
  if (status < 200 || status >= 300 || mensagem) {
    const textoLivre = dados ? "" : corpo.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 240)
    if (/access is denied|credentials that you supplied/i.test(textoLivre)) {
      throw new Error("A Receita Federal não aceitou este certificado na conexão. Use o certificado digital A1 da empresa.")
    }
    throw new Error(mensagem || textoLivre || `O ambiente nacional recusou a DPS (${status}).`)
  }
  const xmlNota = abrirXmlNota(buscar(dados, "nfseXmlGZipB64"))
  const chave = buscar(dados, "chaveAcesso") || chaveDoXml(xmlNota)
  if (!/^[0-9]{50}$/.test(chave) || !/<NFSe[\s>]/.test(xmlNota)) {
    throw new Error("O ambiente nacional respondeu sem a NFS-e autorizada.")
  }
  return { chave, xml: xmlNota, protocolo: buscar(dados, "idDps") || protocoloFallback, numero }
}

async function codigoMunicipio(nome: string, uf: string) {
  const sigla = uf.trim().toUpperCase()
  if (!nome.trim() || sigla.length !== 2) throw new Error("Informe o município e a UF.")
  const resposta = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${sigla}/municipios`, { cache: "force-cache" })
  if (!resposta.ok) throw new Error("Não foi possível consultar o código do município no IBGE.")
  const lista = (await resposta.json()) as { id: number; nome: string }[]
  const alvo = normalizar(nome)
  const achou = lista.find((item) => normalizar(item.nome) === alvo)
  if (!achou) throw new Error(`Não encontrei o município ${nome}/${sigla} na tabela do IBGE.`)
  return String(achou.id)
}

function normalizar(valor: string) {
  return valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim()
}

export async function completarCodigos(pedido: Omit<PedidoDps, "cLocEmi" | "cMunToma" | "dhEmi"> & { cidade: string; uf: string; municipio: string; ufTomador: string }) {
  const cLocEmi = await codigoMunicipio(pedido.cidade, pedido.uf)
  const cMunToma = pedido.semTomador ? cLocEmi : await codigoMunicipio(pedido.municipio, pedido.ufTomador)
  return { cLocEmi, cMunToma, dhEmi: agoraBrasil() }
}

function agoraBrasil() {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Araguaina",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date())
  const ler = (tipo: string) => partes.find((parte) => parte.type === tipo)?.value || "00"
  return `${ler("year")}-${ler("month")}-${ler("day")}T${ler("hour")}:${ler("minute")}:${ler("second")}-03:00`
}

function postar(certificado: CertificadoAberto, corpo: string) {
  return new Promise<{ status: number; texto: string }>((resolve, reject) => {
    const agente = new https.Agent({
      key: certificado.keyPem,
      cert: certificado.certPem,
      ALPNProtocols: ["http/1.1"],
      keepAlive: false,
    })
    const requisicao = https.request(
      {
        hostname: SEFIN_HOST,
        path: SEFIN_PATH,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "User-Agent": "FISCALPROBR/1.0",
          "Content-Length": Buffer.byteLength(corpo),
        },
        agent: agente,
        timeout: 60000,
      },
      (resposta) => {
        const partes: Buffer[] = []
        resposta.on("data", (parte) => partes.push(Buffer.isBuffer(parte) ? parte : Buffer.from(parte)))
        resposta.on("end", () => {
          let bruto = Buffer.concat(partes)
          const encoding = String(resposta.headers["content-encoding"] || "")
          if (encoding.includes("gzip") || (bruto.length > 2 && bruto[0] === 0x1f && bruto[1] === 0x8b)) {
            try {
              bruto = Buffer.from(gunzipSync(bruto))
            } catch {
              bruto = Buffer.concat(partes)
            }
          }
          resolve({ status: resposta.statusCode || 0, texto: bruto.toString("utf8") })
        })
      },
    )
    requisicao.on("timeout", () => requisicao.destroy(new Error("O ambiente nacional não respondeu a tempo.")))
    requisicao.on("error", (erro) => {
      const texto = erro.message || ""
      if (/certificate|alert|handshake|unknown ca/i.test(texto)) {
        reject(new Error("A Receita Federal não aceitou este certificado na conexão. Use o certificado digital A1 da empresa."))
        return
      }
      reject(new Error("Não foi possível falar com o ambiente nacional da NFS-e."))
    })
    requisicao.write(corpo)
    requisicao.end()
  })
}

function json(corpo: string) {
  try {
    const dados = JSON.parse(corpo) as unknown
    return dados && typeof dados === "object" ? dados as Record<string, unknown> : null
  } catch {
    return null
  }
}

function buscar(dados: unknown, nome: string): string {
  const alvo = nome.toLowerCase()
  const fila = [dados]
  while (fila.length) {
    const atual = fila.shift()
    if (!atual || typeof atual !== "object") continue
    for (const [chave, valor] of Object.entries(atual)) {
      if (chave.toLowerCase() === alvo && typeof valor === "string" && valor) return valor
      if (valor && typeof valor === "object") fila.push(valor)
    }
  }
  return ""
}

function abrirXmlNota(compactado: string) {
  if (!compactado) return ""
  const bytes = Buffer.from(compactado.replace(/\s/g, ""), "base64")
  try {
    return gunzipSync(bytes).toString("utf8")
  } catch {
    const texto = bytes.toString("utf8")
    return texto.includes("<") ? texto : ""
  }
}

function mensagens(dados: Record<string, unknown> | null) {
  const lista = dados?.erros || dados?.Erros
  if (!Array.isArray(lista)) return ""
  return lista
    .map((item) => {
      if (!item || typeof item !== "object") return ""
      const registro = item as Record<string, unknown>
      const codigo = String(registro.codigo || registro.Codigo || "")
      const descricao = String(registro.descricao || registro.Descricao || registro.mensagem || registro.Mensagem || "")
      return [codigo, descricao].filter(Boolean).join(" — ")
    })
    .filter(Boolean)
    .join(" ")
}

function chaveDoXml(xml: string) {
  const id = xml.match(/<infNFSe[^>]*Id="NFS(\d{50})"/)?.[1]
  return id || digits(xml.match(/<infNFSe[^>]*Id="([^"]+)"/)?.[1] || "")
}
