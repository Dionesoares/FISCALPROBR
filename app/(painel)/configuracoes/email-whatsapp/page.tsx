"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { controlClass, Field } from "@/components/bits"
import { clientesDoEscritorio, comunicacaoDe, currentUser, ehEscritorio, empresaEmFoco } from "@/lib/domain"
import { useStore } from "@/lib/store"

export default function EmailPage() {
  const { state, setState } = useStore()
  const empresa = empresaEmFoco(state) || (ehEscritorio(currentUser(state)) ? clientesDoEscritorio(state)[0] : null)
  const atual = empresa ? comunicacaoDe(state, empresa.id) : null
  const [form, setForm] = useState(atual)
  if (!empresa || !form) return <p className="text-sm text-muted-foreground">Nenhuma empresa vinculada ao seu usuário.</p>
  return (
    <section className="max-w-xl space-y-4 rounded-xl border border-card-line bg-card p-4">
      <h2 className="font-heading font-bold">WhatsApp da empresa</h2>
      <p className="text-[12px] text-muted-foreground">Nesta cópia a conexão é simulada. Nenhuma mensagem sai do navegador.</p>
      <Field label="Número com DDD"><input className={controlClass} value={form.whatsapp} onChange={(event) => setForm({ ...form, whatsapp: event.target.value })} /></Field>
      <Button variant="outline" onClick={() => setForm({ ...form, whatsapp_conectado: !form.whatsapp_conectado })}>{form.whatsapp_conectado ? "Desconectar número" : "Conectar WhatsApp"}</Button>
      <h2 className="font-heading font-bold">E-mail da empresa</h2>
      <Field label="Nome que aparece"><input className={controlClass} value={form.smtp_nome} onChange={(event) => setForm({ ...form, smtp_nome: event.target.value })} /></Field>
      <Field label="E-mail"><input className={controlClass} value={form.smtp_email} onChange={(event) => setForm({ ...form, smtp_email: event.target.value })} /></Field>
      <Field label="Servidor de saída (SMTP)"><input className={controlClass} value={form.smtp_host} onChange={(event) => setForm({ ...form, smtp_host: event.target.value })} /></Field>
      <Field label="Senha do e-mail"><input className={controlClass} type="password" value={form.smtp_senha} onChange={(event) => setForm({ ...form, smtp_senha: event.target.value })} placeholder="Fica só neste navegador" /></Field>
      <Button onClick={() => {
        setState((current) => ({ ...current, comunicacao: { ...current.comunicacao, [empresa.id]: form } }))
        toast.success("Comunicação salva nesta cópia.")
      }}>Salvar</Button>
    </section>
  )
}
