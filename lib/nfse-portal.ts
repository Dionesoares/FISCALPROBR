import { digits } from "@/lib/format"

export type NotaPortal = {
  chave: string
  numero: string
  serie: string
  emissao: string
  competencia: string
  emitente: string
  cnpj_emitente: string
  tomador: string
  tomador_documento: string
  descricao: string
  valor: number
  codigo_tributacao_nacional: string
  nbs: string
  iss_aliquota: number
  municipio_prestacao: string
  situacao: "autorizada" | "cancelada"
  xml: string
  transmitida_em: string
}

export function notaDoXml(xml: string, cnpjConsulta: string): NotaPortal | null {
  if (!/<(?:\w+:)?infNFSe\b/.test(xml)) return null
  const emitente = bloco(xml, "emit") || bloco(xml, "prest")
  const cnpjEmitente = digits(campo(emitente, "CNPJ") || campo(emitente, "CPF"))
  const consulta = digits(cnpjConsulta)
  if (cnpjEmitente && consulta && cnpjEmitente.slice(0, 8) !== consulta.slice(0, 8)) return null
  const toma = bloco(xml, "toma")
  const chave = (xml.match(/<(?:\w+:)?infNFSe\b[^>]*\bId="NFS(\d{50})"/)?.[1] || digits(campo(xml, "chNFSe"))).slice(0, 50)
  if (!/^\d{50}$/.test(chave)) return null
  const dh = campo(xml, "dhProc") || campo(xml, "dhEmi")
  const emissao = /^\d{4}-\d{2}-\d{2}/.test(dh) ? dh.slice(0, 10) : ""
  const competencia = campo(xml, "dCompet").slice(0, 10) || emissao
  const cStat = campo(xml, "cStat")
  const valor = Number(campo(xml, "vServ") || campo(xml, "vLiq") || "0")
  return {
    chave,
    numero: campo(xml, "nNFSe") || campo(xml, "nDPS") || chave.slice(-8).replace(/^0+/, "") || "0",
    serie: campo(xml, "serie") || "1",
    emissao,
    competencia,
    emitente: campo(emitente, "xNome") || "Prestador",
    cnpj_emitente: cnpjEmitente || consulta,
    tomador: campo(toma, "xNome") || "Consumidor não identificado",
    tomador_documento: digits(campo(toma, "CNPJ") || campo(toma, "CPF")),
    descricao: campo(xml, "xDescServ") || "Serviço prestado",
    valor: Number.isFinite(valor) ? valor : 0,
    codigo_tributacao_nacional: digits(campo(xml, "cTribNac")),
    nbs: campo(xml, "cNBS"),
    iss_aliquota: Number(campo(xml, "pAliqAplic") || campo(xml, "pAliq") || "0") || 0,
    municipio_prestacao: [campo(xml, "xLocPrestacao") || campo(xml, "xLocEmi"), campo(xml, "UF")].filter(Boolean).join("/"),
    situacao: cStat === "101" || cStat === "102" || cStat === "103" ? "cancelada" : "autorizada",
    xml,
    transmitida_em: dh,
  }
}

export function chavesCanceladas(xml: string) {
  if (!eventoDeCancelamento(xml)) return []
  const chaves = new Set<string>()
  for (const match of xml.matchAll(/<(?:[\w.-]+:)?chNFSe>(\d{50})<\/(?:[\w.-]+:)?chNFSe>/gi)) chaves.add(match[1])
  return [...chaves]
}

export function motivoCancelamento(xml: string) {
  if (!eventoDeCancelamento(xml)) return ""
  return campo(xml, "xMotivo") || campo(xml, "xJust")
}

function eventoDeCancelamento(xml: string) {
  const tipo = campo(xml, "tpEvento")
  return /e?101101|e?105102|e?101103|cancel/i.test(tipo) || /<(?:[\w.-]+:)?e(?:101101|105102|101103)\b/i.test(xml) || /cancelamento de nfs-e/i.test(xml)
}

function bloco(xml: string, nome: string) {
  return xml.match(new RegExp(`<(?:[\\w.-]+:)?${nome}\\b[^>]*>[\\s\\S]*?</(?:[\\w.-]+:)?${nome}>`, "i"))?.[0] || ""
}

function campo(xml: string, nome: string) {
  return xml.match(new RegExp(`<(?:[\\w.-]+:)?${nome}\\b[^>]*>([^<]*)</(?:[\\w.-]+:)?${nome}>`, "i"))?.[1]?.trim() || ""
}
