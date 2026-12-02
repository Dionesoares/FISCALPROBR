import { digits, parseMoney } from "@/lib/format"

export type LinhaPlanilha = {
  documento: string
  nome: string
  email: string
  valor: number
  descricao: string
}

export async function lerPlanilhaNfse(arquivo: ArrayBuffer, nome: string): Promise<LinhaPlanilha[]> {
  const texto = nome.toLowerCase().endsWith(".csv") ? new TextDecoder().decode(arquivo) : await textoDaPlanilha(arquivo)
  return interpretar(texto)
}

function interpretar(texto: string): LinhaPlanilha[] {
  const linhas = texto.split(/\r?\n/).filter((linha) => linha.trim())
  if (linhas.length < 2) return []
  const sep = linhas[0].includes(";") ? ";" : ","
  const cabecalho = linhas[0].split(sep).map((celula) => celula.trim().toLowerCase().replace(/^"|"$/g, ""))
  const indice = (nomes: string[]) => cabecalho.findIndex((celula) => nomes.some((nome) => celula.includes(nome)))
  const documento = indice(["cpf", "cnpj"])
  const nome = indice(["nome"])
  const email = indice(["email", "e-mail"])
  const valor = indice(["valor"])
  const descricao = indice(["descricao", "descrição"])
  return linhas.slice(1).map((linha) => {
    const celulas = linha.split(sep).map((celula) => celula.trim().replace(/^"|"$/g, ""))
    return {
      documento: digits(celulas[documento] || ""),
      nome: celulas[nome] || "",
      email: celulas[email] || "",
      valor: parseMoney(celulas[valor] || ""),
      descricao: celulas[descricao] || "",
    }
  }).filter((linha) => linha.nome || linha.documento || linha.valor)
}

async function textoDaPlanilha(arquivo: ArrayBuffer) {
  const arquivos = await descompactar(new Uint8Array(arquivo))
  const compartilhadas = arquivos.get("xl/sharedStrings.xml")
  const planilha = arquivos.get("xl/worksheets/sheet1.xml")
  if (!planilha) throw new Error("A planilha não tem a primeira aba.")
  const textos = compartilhadas ? lerTextos(new TextDecoder().decode(compartilhadas)) : []
  return xmlParaCsv(new TextDecoder().decode(planilha), textos)
}

function lerTextos(xml: string) {
  return [...xml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((item) =>
    [...item[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((texto) => texto[1]).join(""),
  )
}

function xmlParaCsv(xml: string, textos: string[]) {
  const linhas = [...xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)].map((linha) => {
    const celulas = [...linha[1].matchAll(/<c([^>]*)>([\s\S]*?)<\/c>/g)].map((celula) => {
      const tipo = /t="([^"]+)"/.exec(celula[1])?.[1] || ""
      const valor = /<v>([\s\S]*?)<\/v>/.exec(celula[2])?.[1] || ""
      const inline = [...celula[2].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((texto) => texto[1]).join("")
      const texto = tipo === "s" ? textos[Number(valor)] || "" : inline || valor
      return `"${texto.replace(/"/g, '""')}"`
    })
    return celulas.join(";")
  })
  return linhas.join("\n")
}

async function descompactar(bytes: Uint8Array) {
  const saida = new Map<string, Uint8Array>()
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let cursor = 0
  while (cursor + 30 < bytes.length) {
    if (view.getUint32(cursor, true) !== 0x04034b50) break
    const metodo = view.getUint16(cursor + 8, true)
    const comprimido = view.getUint32(cursor + 18, true)
    const nomeTamanho = view.getUint16(cursor + 26, true)
    const extraTamanho = view.getUint16(cursor + 28, true)
    const inicio = cursor + 30 + nomeTamanho + extraTamanho
    const nome = new TextDecoder().decode(bytes.slice(cursor + 30, cursor + 30 + nomeTamanho))
    const dados = bytes.slice(inicio, inicio + comprimido)
    if (metodo === 0) saida.set(nome, dados)
    else if (metodo === 8) saida.set(nome, await inflar(dados))
    cursor = inicio + comprimido
  }
  return saida
}

async function inflar(dados: Uint8Array) {
  const copia = new Uint8Array(dados)
  const stream = new Blob([copia.buffer]).stream().pipeThrough(new DecompressionStream("deflate-raw"))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}
