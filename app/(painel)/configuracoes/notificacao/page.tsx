"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { controlClass, Field } from "@/components/bits"
import { avisoDe, clientesDoEscritorio, currentUser, ehEscritorio, empresaEmFoco } from "@/lib/domain"
import { useStore } from "@/lib/store"

export default function NotificacaoPage() {
  const { state, setState } = useStore()
  const empresa = empresaEmFoco(state) || (ehEscritorio(currentUser(state)) ? clientesDoEscritorio(state)[0] : null)
  const [form, setForm] = useState(empresa ? avisoDe(state, empresa.id) : null)
  if (!empresa || !form) return <p className="text-sm">Nenhuma empresa vinculada ao seu usuário.</p>
  return (
    <section className="max-w-xl space-y-3 rounded-xl border border-card-line bg-card p-4">
      <h2 className="font-heading font-bold">Como você quer ser avisado a cada nota nova</h2>
      {(["push", "email", "whatsapp"] as const).map((canal) => (
        <label key={canal} className="flex items-center gap-2 text-[13px] capitalize">
          <input type="checkbox" checked={form[canal]} onChange={(event) => setForm({ ...form, [canal]: event.target.checked })} /> {canal === "push" ? "Notificação no navegador" : canal}
        </label>
      ))}
      <Field label="E-mails de destino"><input className={controlClass} value={form.emails} onChange={(event) => setForm({ ...form, emails: event.target.value })} /></Field>
      <Field label="WhatsApp de destino"><input className={controlClass} value={form.whatsapp_destino} onChange={(event) => setForm({ ...form, whatsapp_destino: event.target.value })} /></Field>
      <div className="rounded-lg bg-muted p-3 text-[13px]">Prévia: Olá! Chegou uma nova NFS-e de {empresa.razao_social}.</div>
      <Button onClick={() => { setState((current) => ({ ...current, avisos: { ...current.avisos, [empresa.id]: form } })); toast.success("Avisos atualizados.") }}>Salvar avisos</Button>
    </section>
  )
}
