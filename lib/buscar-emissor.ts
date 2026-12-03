import type { CadastroEmpresa } from "@/lib/cadastro-nacional"

export async function arquivoParaBase64(arquivo: File) {
  const bytes = new Uint8Array(await arquivo.arrayBuffer())
  let binario = ""
  for (let indice = 0; indice < bytes.length; indice += 1) binario += String.fromCharCode(bytes[indice])
  return btoa(binario)
}

export async function buscarNoEmissor(documento: string, certificado: string, senha: string) {
  const resposta = await fetch("/api/nfse/cadastro", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ documento, certificado, senha }),
  })
  const dados = await resposta.json().catch(() => null)
  if (!resposta.ok) throw new Error(dados?.error || "Não foi possível consultar o Emissor Nacional.")
  return dados as CadastroEmpresa
}
