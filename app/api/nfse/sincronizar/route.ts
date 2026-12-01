import { NextResponse } from "next/server"
import { baixarLotePortal } from "@/lib/adn"
import { digits } from "@/lib/format"

export const runtime = "nodejs"
export const maxDuration = 60

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const senha = String(body?.senha || "")
  const arquivo = Buffer.from(String(body?.certificado || ""), "base64")
  if (!senha || arquivo.length < 32) {
    return NextResponse.json({ error: "Selecione o certificado digital A1 e informe a senha de acesso." }, { status: 400 })
  }
  try {
    const lote = await baixarLotePortal(arquivo, senha, digits(String(body?.cnpj || "")), Number(body?.nsu) || 0)
    return NextResponse.json(lote)
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Não foi possível carregar as notas do Emissor Nacional."
    return NextResponse.json({ error: mensagem }, { status: 422 })
  }
}
