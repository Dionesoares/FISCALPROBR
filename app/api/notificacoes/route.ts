import { pedidoAdmin } from "@/lib/admin-session"
import { atualizarNotificacao, criarNotificacao, listarNotificacoes } from "@/lib/comercial-store"
import { PLANOS_SITE } from "@/lib/planos-site"

export const runtime = "nodejs"

export async function GET(request: Request) {
  if (!pedidoAdmin(request)) return Response.json({ error: "Entre de novo como administrador para ver as notificações." }, { status: 401 })
  return Response.json({ notificacoes: listarNotificacoes() })
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { nome?: string; email?: string; telefone?: string; empresa?: string; plano?: string } | null
  const nome = String(body?.nome || "").trim().slice(0, 120)
  const email = String(body?.email || "").trim().toLowerCase().slice(0, 160)
  const telefone = String(body?.telefone || "").trim().slice(0, 30)
  const empresa = String(body?.empresa || "").trim().slice(0, 160)
  const plano = PLANOS_SITE.some((item) => item.nome === body?.plano) ? String(body?.plano) : PLANOS_SITE[0].nome
  if (nome.length < 2 || !email.includes("@")) {
    return Response.json({ error: "Informe o nome e um e-mail válido." }, { status: 400 })
  }
  try {
    const notificacao = criarNotificacao({ nome, email, telefone, empresa, plano })
    return Response.json({ notificacao })
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Não foi possível registrar o contato." }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  if (!pedidoAdmin(request)) return Response.json({ error: "Entre de novo como administrador para atualizar a notificação." }, { status: 401 })
  const body = await request.json().catch(() => null) as { id?: string; status?: "novo" | "contatado" | "cadastrado" } | null
  if (!body?.id || !body.status) return Response.json({ error: "Notificação inválida." }, { status: 400 })
  let notificacao
  try {
    notificacao = atualizarNotificacao(body.id, body.status)
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Não foi possível atualizar a notificação." }, { status: 500 })
  }
  if (!notificacao) return Response.json({ error: "Notificação não encontrada." }, { status: 404 })
  return Response.json({ notificacao })
}
