import { digits } from "@/lib/format"

type Guardado = {
  nome: string
  base64: string
  senha: string
}

const sessao = new Map<string, Guardado>()

export async function guardarCertificado(cnpj: string, arquivo: File, senha: string) {
  const chave = digits(cnpj)
  if (chave.length !== 14) return
  const bytes = new Uint8Array(await arquivo.arrayBuffer())
  let binario = ""
  for (let indice = 0; indice < bytes.length; indice += 1) binario += String.fromCharCode(bytes[indice])
  sessao.set(chave, { nome: arquivo.name, base64: btoa(binario), senha })
}

export function certificadoDaEmpresa(cnpj: string) {
  return sessao.get(digits(cnpj)) || null
}
