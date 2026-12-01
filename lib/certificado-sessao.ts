import { digits } from "@/lib/format"

type Guardado = {
  nome: string
  base64: string
  senha: string
}

type CertificadoSalvo = {
  certificado_nome?: string
  certificado_conteudo?: string
  certificado_senha?: string
}

const sessao = new Map<string, Guardado>()

export async function guardarCertificado(cnpj: string, arquivo: File, senha: string) {
  const bytes = new Uint8Array(await arquivo.arrayBuffer())
  let binario = ""
  for (let indice = 0; indice < bytes.length; indice += 1) binario += String.fromCharCode(bytes[indice])
  const guardado = { nome: arquivo.name, base64: btoa(binario), senha }
  memorizarCertificado(cnpj, guardado)
  return guardado
}

export function memorizarCertificado(cnpj: string, guardado: Guardado) {
  const chave = digits(cnpj)
  if (chave.length !== 14 || !guardado.base64 || !guardado.senha) return
  sessao.set(chave, guardado)
}

export function reidratarCertificados(clientes: Array<CertificadoSalvo & { cnpj: string }>) {
  for (const cliente of clientes) {
    const chave = digits(cliente.cnpj)
    if (sessao.has(chave)) continue
    if (!cliente.certificado_conteudo || !cliente.certificado_senha) continue
    memorizarCertificado(cliente.cnpj, {
      nome: cliente.certificado_nome || "certificado.pfx",
      base64: cliente.certificado_conteudo,
      senha: cliente.certificado_senha,
    })
  }
}

export function certificadoDaEmpresa(cnpj: string, salvo?: CertificadoSalvo | null) {
  const memoria = sessao.get(digits(cnpj))
  if (memoria) return memoria
  if (!salvo?.certificado_conteudo || !salvo.certificado_senha) return null
  const guardado = {
    nome: salvo.certificado_nome || "certificado.pfx",
    base64: salvo.certificado_conteudo,
    senha: salvo.certificado_senha,
  }
  memorizarCertificado(cnpj, guardado)
  return guardado
}
