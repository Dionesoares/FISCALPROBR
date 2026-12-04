import type { Nota } from "@/lib/types"

export function baixarXml(nota: Nota) {
  if (!nota.xml_conteudo) return false
  const blob = new Blob([nota.xml_conteudo], { type: "application/xml;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `${nota.chave || `NFSe-${nota.numero || "sem-numero"}`}.xml`
  link.click()
  URL.revokeObjectURL(url)
  return true
}
