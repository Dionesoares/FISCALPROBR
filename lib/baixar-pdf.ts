import { toast } from "sonner"
import { certificadoDaEmpresa } from "@/lib/certificado-sessao"
import { digits } from "@/lib/format"
import type { Cliente, Nota } from "@/lib/types"

export async function baixarPdfOficial(nota: Nota, clientes: Array<Cliente>) {
  const chave = String(nota.chave || "").replace(/\D/g, "")
  if (!/^\d{50}$/.test(chave)) {
    toast.error("O PDF oficial fica disponível depois que o Emissor Nacional autorizar a NFS-e.")
    return
  }
  const cnpj = digits(nota.cliente_cnpj || nota.cnpj_emitente)
  const cliente = clientes.find((item) => digits(item.cnpj) === cnpj)
  const guardado = certificadoDaEmpresa(cnpj, cliente)
  if (!guardado) {
    toast.error("Salve o certificado digital A1 da empresa para baixar o PDF oficial do Emissor Nacional.")
    return
  }
  const resposta = await fetch("/api/nfse/danfse", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ certificado: guardado.base64, senha: guardado.senha, chave }),
  })
  if (!resposta.ok) {
    const dados = await resposta.json().catch(() => null)
    toast.error(dados?.error || "O Emissor Nacional não devolveu o PDF oficial desta NFS-e.")
    return
  }
  const arquivo = await resposta.blob()
  if (!arquivo.size || arquivo.type.includes("json")) {
    toast.error("O Emissor Nacional não devolveu o PDF oficial desta NFS-e.")
    return
  }
  const url = URL.createObjectURL(arquivo)
  const link = document.createElement("a")
  link.href = url
  link.download = `${chave}.pdf`
  link.click()
  URL.revokeObjectURL(url)
}
