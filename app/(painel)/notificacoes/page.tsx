"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { NovaEmpresa } from "@/components/nova-empresa"
import { EmptyState } from "@/components/bits"
import type { Notificacao } from "@/lib/comercial-store"
import { currentUser } from "@/lib/domain"
import { digits } from "@/lib/format"
import { useStore } from "@/lib/store"

export default function NotificacoesPage() {
  const { state } = useStore()
  const admin = currentUser(state)?.role === "admin"
  const [lista, setLista] = useState<Notificacao[]>([])
  const [lead, setLead] = useState<Notificacao | null>(null)

  async function carregar() {
    const resposta = await fetch("/api/notificacoes")
    const data = await resposta.json().catch(() => ({ notificacoes: [] }))
    if (!resposta.ok) {
      toast.error(data.error || "Não foi possível carregar as notificações.")
      setLista([])
      return
    }
    setLista(data.notificacoes || [])
  }

  useEffect(() => {
    if (admin) void carregar()
  }, [admin])

  async function marcar(id: string, status: Notificacao["status"]) {
    const resposta = await fetch("/api/notificacoes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    })
    if (!resposta.ok) {
      toast.error("Não foi possível atualizar a notificação.")
      return
    }
    await carregar()
  }

  if (!admin) return <EmptyState title="Notificações do administrador" text="Somente o administrador vê os contatos que chegaram pelos links de pagamento." />

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-heading text-xl font-bold">Notificações</h2>
        <p className="text-[13px] text-slate-500">Pessoas que confirmaram o contato depois de pagar pelo link da Stripe. Entre em contato e finalize o cadastro para liberar o acesso.</p>
      </div>
      {lista.length === 0 ? <EmptyState title="Nenhum contato recebido" text="Quando alguém pagar e confirmar os dados, o contato aparece aqui." /> : (
        <div className="grid gap-3">
          {lista.map((item) => {
            const fone = digits(item.telefone)
            return (
              <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-heading text-[15px] font-bold">{item.nome}</h3>
                    <p className="text-[13px] text-slate-600">{item.empresa || "Empresa não informada"} · {item.plano}</p>
                    <p className="mt-1 text-[13px]">{item.email}{item.telefone ? ` · ${item.telefone}` : ""}</p>
                    <p className="mt-1 text-[12px] capitalize text-slate-400">{item.status} · {new Date(item.criado_em).toLocaleString("pt-BR")}</p>
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    <a className="inline-flex h-8 items-center rounded-lg border border-slate-200 px-2.5 text-[12px] font-medium" href={`mailto:${item.email}`}>E-mail</a>
                    {fone && <a className="inline-flex h-8 items-center rounded-lg border border-slate-200 px-2.5 text-[12px] font-medium" href={`https://wa.me/55${fone}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
                    <Button size="sm" variant="outline" onClick={() => void marcar(item.id, "contatado")}>Marcar contato</Button>
                    <Button size="sm" onClick={() => setLead(item)}>Finalizar cadastro</Button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
      <NovaEmpresa
        open={!!lead}
        onOpenChange={(open) => !open && setLead(null)}
        inicial={lead ? { razao_social: lead.empresa || lead.nome, nome_fantasia: lead.nome, email: lead.email, telefone: lead.telefone } : null}
        onSaved={() => {
          if (lead) void marcar(lead.id, "cadastrado")
          setLead(null)
        }}
      />
    </div>
  )
}
