import { pedidoAdmin } from "@/lib/admin-session"
import { linksDePagamento, salvarLinks } from "@/lib/comercial-store"
import { PLANOS_SITE } from "@/lib/planos-site"

export const runtime = "nodejs"

export async function GET() {
  const links = linksDePagamento()
  return Response.json({
    planos: PLANOS_SITE.map((plano) => ({ ...plano, stripe_link: links[plano.id] || "" })),
  })
}

export async function PUT(request: Request) {
  if (!process.env.ADMIN_PASSWORD) return Response.json({ error: "O acesso do administrador ainda não foi configurado." }, { status: 503 })
  if (!pedidoAdmin(request)) return Response.json({ error: "Entre de novo como administrador para salvar os links." }, { status: 401 })
  const body = await request.json().catch(() => null) as { links?: Record<string, string> } | null
  const links: Record<string, string> = {}
  for (const plano of PLANOS_SITE) {
    const valor = String(body?.links?.[plano.id] || "").trim()
    if (!valor) {
      links[plano.id] = ""
      continue
    }
    let url: URL
    try {
      url = new URL(valor)
    } catch {
      return Response.json({ error: `O link do plano ${plano.nome} não é um endereço válido.` }, { status: 400 })
    }
    if (url.protocol !== "https:") return Response.json({ error: `O link do plano ${plano.nome} precisa começar com https.` }, { status: 400 })
    links[plano.id] = url.toString()
  }
  try {
    salvarLinks(links)
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Não foi possível salvar os links." }, { status: 500 })
  }
  return Response.json({ links })
}
