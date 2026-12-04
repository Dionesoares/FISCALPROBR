import { NextResponse } from "next/server"
import { baixarPdfOficial } from "@/lib/danfse-nacional"

export const runtime = "nodejs"
export const maxDuration = 60

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const senha = String(body?.senha || "")
  const arquivo = Buffer.from(String(body?.certificado || ""), "base64")
  const chave = String(body?.chave || "").replace(/\D/g, "")
  if (!senha || arquivo.length < 32) {
    return NextResponse.json({ error: "Salve o certificado digital A1 da empresa para baixar o PDF oficial." }, { status: 400 })
  }
  try {
    const pdf = await baixarPdfOficial(arquivo, senha, chave)
    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${chave}.pdf"`,
      },
    })
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "O Emissor Nacional não devolveu o PDF oficial desta NFS-e."
    return NextResponse.json({ error: mensagem }, { status: 422 })
  }
}
