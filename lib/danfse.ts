import { dateBR, dateTimeBR, formatDoc, money } from "@/lib/format"
import { valoresDaNota } from "@/lib/nfse-nacional"
import type { Nota } from "@/lib/types"

const retencao: Record<string, string> = {
  "1": "Não retido",
  "2": "Retido pelo Tomador",
  "3": "Retido pelo intermediário",
}
const tributacao: Record<string, string> = {
  "1": "Operação Tributável",
  "3": "Exportação de serviço",
  "4": "Não incidência",
}

function local(municipio: string) {
  const [cidade, uf] = municipio.split("/").map((parte) => parte.trim())
  return { cidade: cidade || "—", uf: uf || "—" }
}

export async function criarDanfse(nota: Nota) {
  const { jsPDF } = await import("jspdf")
  const doc = new jsPDF({ unit: "mm", format: "a4" })
  const { cidade, uf } = local(nota.municipio_prestacao)
  const { iss, retencoes, liquido } = valoresDaNota(nota)
  const emissao = nota.transmitida_em ? dateTimeBR(nota.transmitida_em) : dateBR(nota.emissao)
  const competencia = dateBR(nota.emissao || nota.competencia)
  const situacao = nota.situacao === "cancelada" ? "NFS-e Cancelada" : nota.situacao === "autorizada" ? "NFS-e Gerada" : nota.situacao
  let y = 8

  const faixa = (titulo: string) => {
    doc.setFillColor(230, 236, 245)
    doc.rect(8, y, 194, 5.2, "F")
    doc.setFont("helvetica", "bold")
    doc.setFontSize(7.5)
    doc.setTextColor(20)
    doc.text(titulo, 10, y + 3.6)
    y += 6.4
  }
  const par = (esquerdo: [string, string], direito?: [string, string]) => {
    doc.setFont("helvetica", "bold")
    doc.setFontSize(6)
    doc.setTextColor(70)
    doc.text(esquerdo[0], 10, y)
    if (direito) doc.text(direito[0], 108, y)
    doc.setFont("helvetica", "normal")
    doc.setFontSize(8)
    doc.setTextColor(15)
    doc.text(esquerdo[1] || "—", 10, y + 3.6, { maxWidth: 92 })
    if (direito) doc.text(direito[1] || "—", 108, y + 3.6, { maxWidth: 90 })
    y += 8
  }
  const bloco = (titulo: string, linhas: Array<[[string, string], [string, string]?]>) => {
    faixa(titulo)
    linhas.forEach((linha) => par(linha[0], linha[1]))
  }

  doc.setDrawColor(180)
  doc.rect(8, y, 194, 16)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(11)
  doc.setTextColor(15)
  doc.text("DANFSe v2.0", 12, y + 6)
  doc.setFontSize(8)
  doc.text("Documento Auxiliar da NFS-e", 12, y + 11)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(7)
  doc.text(`Município: ${cidade} - ${uf}`, 110, y + 5)
  doc.text("Ambiente Gerador: Sistema Nacional NFS-e", 110, y + 9)
  doc.text("Tipo de Ambiente: Produção", 110, y + 13)
  y += 18

  faixa("CHAVE DE ACESSO DA NFS-E")
  doc.setFont("courier", "bold")
  doc.setFontSize(8)
  doc.text(nota.chave || "—", 10, y + 1)
  y += 5
  par(["NÚMERO DA NFS-E", nota.numero || "—"], ["COMPETÊNCIA DA NFS-E", competencia])
  par(["DATA E HORA DA EMISSÃO DA NFS-E", emissao], ["NÚMERO DA DPS", nota.numero || "—"])
  par(["SÉRIE DA DPS", nota.serie || "1"], ["DATA E HORA DA EMISSÃO DA DPS", emissao])
  par(["EMITENTE DA NFS-E", "Prestador"], ["SITUAÇÃO DA NFS-E", situacao])

  bloco("PRESTADOR / FORNECEDOR", [
    [["CNPJ / CPF / NIF", formatDoc(nota.cnpj_emitente)], ["Nome / Nome Empresarial", nota.emitente]],
    [["Município / Sigla UF", `${cidade} / ${uf}`], ["Telefone", "—"]],
    [["Endereço", cidade], ["E-mail", "—"]],
    [["Simples Nacional na Data de Competência", "—"], ["Regime de Apuração Tributária pelo SN", "—"]],
  ])
  bloco("TOMADOR / ADQUIRENTE", [
    [["CNPJ / CPF / NIF", formatDoc(nota.tomador_documento)], ["Nome / Nome Empresarial", nota.tomador]],
    [["Município / Sigla UF", `${cidade} / ${uf}`], ["Telefone", nota.tomador_telefone || "—"]],
    [["Endereço", nota.tomador_endereco || "—"], ["E-mail", nota.tomador_email || "—"]],
  ])
  doc.setFontSize(7)
  doc.text("O DESTINATÁRIO É O PRÓPRIO TOMADOR/ADQUIRENTE DA OPERAÇÃO", 10, y)
  y += 4
  doc.text("INTERMEDIÁRIO DA OPERAÇÃO NÃO IDENTIFICADO NA NFS-e", 10, y)
  y += 5

  bloco("SERVIÇO PRESTADO", [
    [["Código de Tributação Nacional / Municipal", nota.codigo_tributacao_nacional || "—"], ["Código da NBS", nota.nbs || "—"]],
    [["Local da Prestação / Sigla UF / País", `${cidade} / ${uf} / BR`]],
  ])
  doc.setFont("helvetica", "bold")
  doc.setFontSize(6)
  doc.setTextColor(70)
  doc.text("Descrição do Serviço", 10, y)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(8)
  doc.setTextColor(15)
  const linhas = doc.splitTextToSize(nota.descricao || "—", 190)
  doc.text(linhas, 10, y + 3.6)
  y += 4 + linhas.length * 3.4

  bloco("TRIBUTAÇÃO MUNICIPAL (ISSQN)", [
    [["Tipo de Tributação do ISSQN", tributacao[nota.iss_tributacao] || "Operação Tributável"], ["Município / Sigla UF / País de Incidência do ISSQN", `${cidade} / ${uf} / BR`]],
    [["BC ISSQN", money(nota.valor)], ["Alíquota Aplicada", `${(nota.iss_aliquota || 0).toLocaleString("pt-BR")}%`]],
    [["Retenção do ISSQN", retencao[nota.iss_retencao] || "Não retido"], ["ISSQN Apurado", money(iss)]],
  ])
  bloco("TRIBUTAÇÃO FEDERAL (EXCETO CBS)", [
    [["IRRF", "—"], ["Contribuição Previdenciária - Retida", "—"]],
    [["PIS - Débito Apuração Própria", "—"], ["COFINS - Débito Apuração Própria", "—"]],
    [["Descrição Contrib. Sociais - Retidas", "PIS/COFINS/CSLL Não Retidos"]],
  ])
  bloco("TRIBUTAÇÃO IBS / CBS", [
    [["CST / cClassTrib", nota.ibs_cbs ? `${nota.cst_ibs_cbs || "—"} / ${nota.classificacao_tributaria || "—"}` : "—"], ["Valor Total Apurado - IBS", "—"]],
    [["Alíquota - CBS", "—"], ["Valor Total Apurado - CBS", "—"]],
  ])
  bloco("VALOR TOTAL DA NFS-E", [
    [["VALOR DA OPERAÇÃO / SERVIÇO", money(nota.valor)], ["Desconto Incondicionado", "—"]],
    [["Total das Retenções (ISSQN / Federais)", money(retencoes)], ["VALOR LÍQUIDO DA NFS-e", money(liquido)]],
    [["Total do IBS/CBS", "—"], ["VALOR LÍQUIDO DA NFS-e + IBS/CBS", money(liquido)]],
  ])
  faixa("INFORMAÇÕES COMPLEMENTARES")
  doc.setFont("helvetica", "normal")
  doc.setFontSize(7)
  doc.text(`Nº NFS-e / CHAVE NFS-e: ${nota.numero || "—"} / ${nota.chave || "—"}`, 10, y)
  y += 4
  if (nota.situacao === "cancelada" && nota.motivo_cancelamento) {
    doc.text(`Cancelamento: ${nota.motivo_cancelamento}`, 10, y)
  }
  return doc
}

export async function baixarDanfse(nota: Nota) {
  const doc = await criarDanfse(nota)
  doc.save(`NFSe-${nota.numero || "sem-numero"}.pdf`)
}

export function baixarXml(nota: Nota) {
  if (!nota.xml_conteudo) return false
  const blob = new Blob([nota.xml_conteudo], { type: "application/xml;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `NFSe-${nota.numero || "sem-numero"}.xml`
  link.click()
  URL.revokeObjectURL(url)
  return true
}
