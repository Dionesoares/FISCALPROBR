import https from "node:https"
import { gunzipSync } from "node:zlib"
import { abrirPfx } from "@/lib/sefin"

export function enderecosDanfse(chave: string) {
  const restrita = chave[7] === "2"
  const producao = {
    adn: "adn.nfse.gov.br",
    certificado: "https://certificado.nfse.gov.br/EmissorNacional/Certificado",
    download: `https://www.nfse.gov.br/EmissorNacional/Notas/Download/DANFSe/${chave}`,
  }
  const homologacao = {
    adn: "adn.producaorestrita.nfse.gov.br",
    certificado: "https://certificado.producaorestrita.nfse.gov.br/EmissorNacional/Certificado",
    download: `https://www.producaorestrita.nfse.gov.br/EmissorNacional/Notas/Download/DANFSe/${chave}`,
  }
  return restrita ? [homologacao, producao] : [producao, homologacao]
}

export function loginDoPortal(download: string) {
  return download.replace(/Notas\/Download\/DANFSe\/\d{50}$/, "Certificado")
}

export function periodoDaChave(chave: string) {
  const ano = 2000 + Number(chave.slice(36, 38))
  const mes = Number(chave.slice(38, 40))
  if (ano < 2020 || mes < 1 || mes > 12) return null
  const ultimo = new Date(Date.UTC(ano, mes, 0)).getUTCDate()
  const dois = (valor: number) => String(valor).padStart(2, "0")
  return { datainicio: `01/${dois(mes)}/${ano}`, datafim: `${dois(ultimo)}/${dois(mes)}/${ano}` }
}

export function urlNotasEmitidas(origem: string, chave: string, busca = chave) {
  const url = new URL("/EmissorNacional/Notas/Emitidas", origem)
  const periodo = periodoDaChave(chave)
  url.searchParams.set("busca", busca)
  if (periodo) {
    url.searchParams.set("datainicio", periodo.datainicio)
    url.searchParams.set("datafim", periodo.datafim)
  }
  return url.toString()
}

export function hrefsDanfse(html: string, origem: string) {
  const texto = html.replace(/&amp;/g, "&")
  const mapa = new Map<string, string>()
  for (const match of texto.matchAll(/href="([^"]*\/Notas\/Download\/DANFSe\/(\d{50})[^"]*)"/gi)) {
    mapa.set(match[2], new URL(match[1], origem).toString())
  }
  for (const match of texto.matchAll(/href="([^"]*\/Notas\/Download\/NFSe\/(\d{50})[^"]*)"/gi)) {
    if (mapa.has(match[2])) continue
    mapa.set(match[2], new URL(match[1].replace(/\/NFSe\//i, "/DANFSe/"), origem).toString())
  }
  return mapa
}

export async function baixarPdfOficial(arquivo: Buffer, senha: string, chave: string) {
  if (!/^\d{50}$/.test(chave)) throw new Error("A chave de acesso da NFS-e é necessária para baixar o PDF oficial.")
  const certificado = abrirPfx(arquivo, senha)
  const destinos = enderecosDanfse(chave)
  const api = obter(certificado, destinos[0].adn, `/danfse/${chave}`).catch(() => null)
  const portal = baixarNoPortal(arquivo, senha, certificado, destinos).catch((erro: unknown) => {
    if (erro instanceof Error && /Receita Federal não aceitou/i.test(erro.message)) throw erro
    return null
  })
  const [resposta, pdfPortal] = await Promise.all([api, portal])
  if (pdfPortal) return pdfPortal
  const pdfApi = resposta ? pdfDaResposta(resposta.corpo, resposta.encoding) : null
  if (pdfApi) return pdfApi
  if (resposta?.status === 401 || resposta?.status === 403) {
    throw new Error("O Emissor Nacional não autorizou o download deste PDF com o certificado informado.")
  }
  throw new Error((resposta && mensagem(resposta.corpo, resposta.encoding)) || "O Emissor Nacional não devolveu o PDF oficial desta NFS-e.")
}

async function baixarNoPortal(arquivo: Buffer, senha: string, certificado: { keyPem: string; certPem: string }, destinos: ReturnType<typeof enderecosDanfse>) {
  const origens = ["https://www.nfse.gov.br", ...destinos.map((destino) => new URL(destino.download).origin)]
  const visitas = [...new Set(origens)]
  for (const origem of visitas) {
    try {
      const cookies = await autenticar(arquivo, senha, certificado, `${origem}/EmissorNacional/Certificado`)
      if (!cookies) continue
      const pdf = await pdfDaLista(cookies, origem, destinos[0] ? chaveDaUrl(destinos[0].download) : "")
      if (pdf) return pdf
    } catch {
      continue
    }
  }
  return null
}

function chaveDaUrl(url: string) {
  return url.match(/(\d{50})$/)?.[1] || ""
}

async function pdfDaLista(cookies: string, origem: string, chave: string) {
  if (!chave) return null
  const consultas = [urlNotasEmitidas(origem, chave, chave), urlNotasEmitidas(origem, chave, "")]
  let sessao = cookies
  for (const consulta of consultas) {
    const pagina = await pedirPortal({ url: consulta, cookies: sessao, referer: `${origem}/EmissorNacional/` }).catch(() => null)
    if (!pagina || pareceLogin(pagina.corpo)) continue
    sessao = pagina.cookies || sessao
    const html = textoHtml(pagina.corpo, pagina.encoding)
    const href = hrefsDanfse(html, origem).get(chave)
    if (!href) continue
    const arquivo = await pedirPortal({ url: href, cookies: sessao, referer: consulta })
    const pdf = await pdfOuRedirecionamento(arquivo, sessao, href)
    if (pdf) return pdf
  }
  return null
}

function textoHtml(corpo: Buffer, encoding: string) {
  const aberto = encoding.toLowerCase().includes("gzip") || (corpo.length > 2 && corpo[0] === 0x1f && corpo[1] === 0x8b) ? gunzipSync(corpo) : corpo
  return Buffer.from(aberto).toString("utf8")
}

async function autenticar(arquivo: Buffer, senha: string, certificado: { keyPem: string; certPem: string }, url: string) {
  const modos = [
    { pfx: arquivo, senha, pem: undefined },
    { pfx: undefined, senha, pem: certificado },
  ]
  for (const modo of modos) {
    const primeira = await pedirPortal({ url, cookies: "", ...modo }).catch(() => null)
    if (!primeira) continue
    if (sessaoCriada(primeira)) return primeira.cookies
    if (primeira.status < 300 || primeira.status >= 400 || !primeira.location || /\/Login/i.test(primeira.location)) continue
    const destino = new URL(primeira.location, url).toString()
    const segunda = await pedirPortal({ url: destino, cookies: primeira.cookies, ...modo }).catch(() => null)
    if (segunda && segunda.cookies && !pareceLogin(segunda.corpo)) return segunda.cookies
    if (primeira.cookies && !pareceLogin(primeira.corpo)) return primeira.cookies
  }
  return ""
}

function sessaoCriada(resposta: { status: number; location: string; cookies: string }) {
  return resposta.status >= 300 && resposta.status < 400 && /\/EmissorNacional\//i.test(resposta.location) && !/\/Login/i.test(resposta.location) && resposta.cookies.length > 0
}

async function pdfOuRedirecionamento(resposta: { status: number; location: string; cookies: string; corpo: Buffer; encoding: string }, cookies: string, origem: string) {
  const direto = pdfDaResposta(resposta.corpo, resposta.encoding)
  if (direto) return direto
  if (resposta.status < 300 || resposta.status >= 400 || !resposta.location || /\/Login/i.test(resposta.location)) return null
  const destino = new URL(resposta.location, origem).toString()
  const seguida = await pedirPortal({ url: destino, cookies: resposta.cookies || cookies })
  return pdfDaResposta(seguida.corpo, seguida.encoding)
}

function pareceLogin(corpo: Buffer) {
  const texto = corpo.subarray(0, 5000).toString("utf8")
  return /Acesso com Certificado|EmissorNacional\/Login/i.test(texto)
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

function pedirPortal(opcoes: { url: string; cookies: string; pfx?: Buffer; senha?: string; pem?: { keyPem: string; certPem: string }; referer?: string }) {
  const alvo = new URL(opcoes.url)
  const agente = new https.Agent({
    ...(opcoes.pfx ? { pfx: opcoes.pfx, passphrase: opcoes.senha ?? "" } : {}),
    ...(opcoes.pem ? { key: opcoes.pem.keyPem, cert: opcoes.pem.certPem } : {}),
    minVersion: "TLSv1.2",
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
          "User-Agent": "Mozilla/5.0 (compatible; FISCALPROBR/1.0)",
          ...(opcoes.referer ? { Referer: opcoes.referer } : {}),
          ...(opcoes.cookies ? { Cookie: opcoes.cookies } : {}),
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
            cookies: juntarCookies(opcoes.cookies, Array.isArray(recebidos) ? recebidos : recebidos ? [recebidos] : []),
            corpo: Buffer.concat(partes),
            encoding: String(resposta.headers["content-encoding"] || ""),
          })
        })
      },
    )
    requisicao.on("timeout", () => requisicao.destroy(new Error("O Emissor Nacional não respondeu a tempo.")))
    requisicao.on("error", (erro) => {
      agente.destroy()
      reject(erro)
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

function obter(certificado: { keyPem: string; certPem: string }, hostname: string, path: string) {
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
        hostname,
        servername: hostname,
        path,
        method: "GET",
        headers: { Accept: "application/pdf, application/json", Connection: "close", "User-Agent": "FISCALPROBR/1.0" },
        agent: agente,
        timeout: 8000,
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
