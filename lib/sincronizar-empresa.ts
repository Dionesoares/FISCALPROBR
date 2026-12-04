import { certificadoDaEmpresa } from "@/lib/certificado-sessao"
import type { NotaPortal } from "@/lib/nfse-portal"
import type { Cliente } from "@/lib/types"

export async function baixarNotasDaEmpresa(
  cliente: Pick<Cliente, "cnpj" | "certificado_nome" | "certificado_conteudo" | "certificado_senha">,
  aoReceber: (notas: NotaPortal[], canceladas: string[], motivos: Record<string, string>) => void,
) {
  const guardado = certificadoDaEmpresa(cliente.cnpj, cliente)
  if (!guardado) return { ok: false as const, error: "Salve o certificado digital A1 desta empresa para carregar as notas do Emissor Nacional." }
  let nsu = 0
  for (let pagina = 0; pagina < 40; pagina += 1) {
    const resposta = await fetch("/api/nfse/sincronizar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ certificado: guardado.base64, senha: guardado.senha, cnpj: cliente.cnpj, nsu }),
    })
    const dados = await resposta.json().catch(() => null)
    if (!resposta.ok) return { ok: false as const, error: String(dados?.error || "O Emissor Nacional não devolveu as notas.") }
    aoReceber((dados?.notas || []) as NotaPortal[], (dados?.canceladas || []) as string[], (dados?.motivos || {}) as Record<string, string>)
    if (dados?.completo) return { ok: true as const }
    const proximo = Number(dados?.proximoNsu) || 0
    if (proximo <= nsu) return { ok: true as const }
    nsu = proximo
  }
  return { ok: true as const }
}
