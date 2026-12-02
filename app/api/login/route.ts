import { createHash, timingSafeEqual } from "crypto"
import { NextResponse } from "next/server"
import { cookieAdmin } from "@/lib/admin-session"

function same(left: string, right: string) {
  return timingSafeEqual(createHash("sha256").update(left).digest(), createHash("sha256").update(right).digest())
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const email = String(body?.email || "")
  const senha = String(body?.senha || "")
  const expectedEmail = process.env.ADMIN_EMAIL || ""
  const expectedSenha = process.env.ADMIN_PASSWORD || ""
  if (!expectedEmail || !expectedSenha) {
    return NextResponse.json({ error: "O acesso do administrador ainda não foi configurado." }, { status: 503 })
  }
  if (!same(email.trim().toLowerCase(), expectedEmail.trim().toLowerCase()) || !same(senha, expectedSenha)) {
    return NextResponse.json({ error: "E-mail ou senha inválidos" }, { status: 401 })
  }
  const resposta = NextResponse.json({ ok: true })
  resposta.headers.set("Set-Cookie", cookieAdmin())
  return resposta
}
