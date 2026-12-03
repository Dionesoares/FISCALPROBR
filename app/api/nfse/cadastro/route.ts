import { NextResponse } from "next/server"
import { consultarCadastroNacional } from "@/lib/cadastro-nacional"

export const runtime = "nodejs"
export const maxDuration = 30

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const senha = String(body?.senha || "")
  const arquivo = Buffer.from(String(body?.certificado || ""), "base64")
  if (!senha || arquivo.length < 32) {
    return NextResponse.json({ error: "Selecione o certificado digital A1 e informe a senha para consultar o Emissor Nacional." }, { status: 400 })
  }
  try {
    const cadastro = await consultarCadastroNacional(arquivo, senha, String(body?.documento || ""))
    return NextResponse.json(cadastro)
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Não foi possível consultar o cadastro no Emissor Nacional."
    return NextResponse.json({ error: mensagem }, { status: 422 })
  }
}
