import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

export type Notificacao = {
  id: string
  nome: string
  email: string
  telefone: string
  empresa: string
  plano: string
  criado_em: string
  status: "novo" | "contatado" | "cadastrado"
}

type Arquivo = {
  links: Record<string, string>
  notificacoes: Notificacao[]
}

const arquivo = join(process.cwd(), "data", "comercial.json")

function ler(): Arquivo {
  try {
    const salvo = JSON.parse(readFileSync(arquivo, "utf8")) as Arquivo
    return { links: salvo.links || {}, notificacoes: Array.isArray(salvo.notificacoes) ? salvo.notificacoes : [] }
  } catch {
    return { links: {}, notificacoes: [] }
  }
}

function gravar(conteudo: Arquivo) {
  try {
    mkdirSync(join(process.cwd(), "data"), { recursive: true })
    writeFileSync(arquivo, JSON.stringify(conteudo, null, 2))
  } catch {
    throw new Error("Este servidor não consegue guardar o arquivo de pagamentos. Os links e as notificações ficam em data/comercial.json no servidor que permanece ligado.")
  }
}

export function linksDePagamento() {
  return ler().links
}

export function salvarLinks(links: Record<string, string>) {
  const atual = ler()
  atual.links = links
  gravar(atual)
  return atual.links
}

export function listarNotificacoes() {
  return ler().notificacoes.sort((a, b) => b.criado_em.localeCompare(a.criado_em))
}

export function criarNotificacao(entrada: Omit<Notificacao, "id" | "criado_em" | "status">) {
  const atual = ler()
  const notificacao: Notificacao = {
    ...entrada,
    id: `aviso-${Date.now().toString(36)}`,
    criado_em: new Date().toISOString(),
    status: "novo",
  }
  atual.notificacoes = [notificacao, ...atual.notificacoes].slice(0, 500)
  gravar(atual)
  return notificacao
}

export function atualizarNotificacao(id: string, status: Notificacao["status"]) {
  const atual = ler()
  atual.notificacoes = atual.notificacoes.map((item) => (item.id === id ? { ...item, status } : item))
  gravar(atual)
  return atual.notificacoes.find((item) => item.id === id) || null
}
