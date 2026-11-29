import { dateBR, dateTimeBR, formatDoc, money } from "@/lib/format"
import type { Nota } from "@/lib/types"

export async function baixarDanfse(nota: Nota) {
  const { jsPDF } = await import("jspdf")
  const doc = new jsPDF({ unit: "mm", format: "a4" })
  doc.setFontSize(11)
  doc.text("DANFSe · Documento Auxiliar da NFS-e", 12, 16)
  doc.setFontSize(8)
  doc.setTextColor(90)
  doc.text("Município emissor · Ambiente Nacional · demonstração local", 12, 21)
  doc.setTextColor(20)
  doc.setFontSize(9)
  doc.text(`NFS-e nº ${nota.numero || "—"} · Série ${nota.serie || "1"}`, 198, 16, { align: "right" })
  doc.text(`Situação: ${nota.situacao.toUpperCase()}`, 198, 21, { align: "right" })

  let y = 32
  const section = (title: string) => {
    doc.setFillColor(238, 243, 255)
    doc.rect(12, y - 4, 186, 6, "F")
    doc.setFontSize(8)
    doc.setTextColor(0, 60, 160)
    doc.text(title.toUpperCase(), 14, y)
    doc.setTextColor(20)
    y += 8
  }
  const row = (label: string, value: string, x = 14) => {
    doc.setFontSize(7)
    doc.setTextColor(90)
    doc.text(label.toUpperCase(), x, y)
    doc.setFontSize(9)
    doc.setTextColor(20)
    doc.text(value || "—", x, y + 4, { maxWidth: 90 })
  }

  section("Chave de acesso")
  doc.setFontSize(8)
  doc.text(nota.chave || "Disponível depois da transmissão", 14, y)
  y += 8
  section("Prestador do serviço")
  row("Razão social", nota.emitente)
  row("CNPJ", formatDoc(nota.cnpj_emitente), 120)
  y += 12
  section("Tomador do serviço")
  row("Nome / razão social", nota.tomador)
  row("CPF / CNPJ", formatDoc(nota.tomador_documento), 120)
  y += 12
  section("Serviço prestado")
  doc.setFontSize(9)
  doc.text(nota.descricao || "—", 14, y, { maxWidth: 180 })
  y += 12
  row("Código de tributação", nota.codigo_tributacao_nacional || "—")
  row("NBS", nota.nbs || "—", 70)
  row("Competência", dateBR(nota.competencia), 120)
  row("Emissão", dateBR(nota.emissao), 160)
  y += 12
  section("Valores e tributos")
  row("Valor do serviço", money(nota.valor))
  row("Alíquota ISSQN", `${nota.iss_aliquota || 0}%`, 70)
  row("IBS/CBS", nota.ibs_cbs ? `CST ${nota.cst_ibs_cbs || "—"}` : "Não destacado", 120)
  y += 12
  section("Autorização")
  row("Protocolo", nota.protocolo || "—")
  row("Transmitida em", nota.transmitida_em ? dateTimeBR(nota.transmitida_em) : "—", 90)
  y += 14
  if (nota.situacao === "cancelada") {
    doc.setTextColor(180, 30, 30)
    doc.text(`NFS-e CANCELADA${nota.motivo_cancelamento ? ` · ${nota.motivo_cancelamento}` : ""}`, 12, y, {
      maxWidth: 186,
    })
  }
  doc.setTextColor(110)
  doc.setFontSize(7)
  doc.text(
    "Documento gerado localmente pelo FISCALPROBR a partir dos dados da nota. Não é o DANFSe oficial do ambiente nacional.",
    12,
    286,
    { maxWidth: 186 },
  )
  doc.save(`NFS-e-${nota.numero || "sem-numero"}-serie-${nota.serie || "1"}.pdf`)
}

export function baixarXml(nota: Nota) {
  if (!nota.xml_conteudo) return false
  const blob = new Blob([nota.xml_conteudo], { type: "application/xml;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `NFS-e-${nota.numero || "sem-numero"}.xml`
  link.click()
  URL.revokeObjectURL(url)
  return true
}
