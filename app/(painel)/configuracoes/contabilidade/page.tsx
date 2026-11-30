"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { controlClass, Field } from "@/components/bits"
import { currentUser } from "@/lib/domain"
import { digits, formatCnpj } from "@/lib/format"
import { useStore } from "@/lib/store"

export default function ContabilidadePage() {
  const { state, setState } = useStore()
  const admin = currentUser(state)?.role === "admin"
  const [form, setForm] = useState(state.escritorio)
  if (!admin) {
    return <p className="max-w-xl text-[13px] text-muted-foreground">O escritório usa o certificado {state.escritorio.certificado_validade ? `válido até ${state.escritorio.certificado_validade}` : "ainda não cadastrado"} e o CNPJ {formatCnpj(state.escritorio.cnpj)} para receber as notas pelo autXML.</p>
  }
  return (
    <section className="max-w-xl space-y-3 rounded-xl border border-card-line bg-card p-4">
      <h2 className="font-heading font-bold">Certificado A1 da contabilidade</h2>
      <p className="text-[12px] text-muted-foreground">É com este certificado que as notas de saída dos clientes chegam pela SEFAZ, pelo autXML. O arquivo não é armazenado.</p>
      <Field label="Razão social"><input className={controlClass} value={form.razao_social} onChange={(event) => setForm({ ...form, razao_social: event.target.value })} /></Field>
      <Field label="CNPJ"><input className={controlClass} value={form.cnpj} onChange={(event) => setForm({ ...form, cnpj: digits(event.target.value) })} /></Field>
      <Field label="E-mail que recebe as notas"><input className={controlClass} value={form.email_notas} onChange={(event) => setForm({ ...form, email_notas: event.target.value })} /></Field>
      <Field label="Certificado"><input className={controlClass} value={form.certificado_nome} onChange={(event) => setForm({ ...form, certificado_nome: event.target.value })} /></Field>
      <Field label="Válido até"><input className={controlClass} type="date" value={form.certificado_validade} onChange={(event) => setForm({ ...form, certificado_validade: event.target.value })} /></Field>
      <Button onClick={() => { setState((current) => ({ ...current, escritorio: form })); toast.success("Dados da contabilidade salvos.") }}>Salvar dados da contabilidade</Button>
      <div>
        <h3 className="mt-4 text-[13px] font-semibold">E-mail exclusivo de cada cliente</h3>
        <ul className="mt-2 space-y-1 text-[12px]">
          {state.clientes.map((cliente) => <li key={cliente.id}>{cliente.razao_social}: notas.{digits(cliente.cnpj).slice(0, 8)}@fiscalprobr.demo</li>)}
        </ul>
      </div>
    </section>
  )
}
