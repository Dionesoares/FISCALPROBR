"use client"

import { toast } from "sonner"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { controlClass, Field } from "@/components/bits"
import { clientesDoEscritorio, currentUser, ehEscritorio, empresaEmFoco } from "@/lib/domain"
import { dateBR, formatCnpj } from "@/lib/format"
import { useStore } from "@/lib/store"

export default function EmpresaConfigPage() {
  const { state, setState } = useStore()
  const escritorio = ehEscritorio(currentUser(state))
  const empresa = empresaEmFoco(state) || (escritorio ? clientesDoEscritorio(state)[0] : null)
  const [nomeCert, setNomeCert] = useState(empresa?.certificado_nome || "")
  const [validade, setValidade] = useState(empresa?.certificado_validade || "")
  if (!empresa) return <p className="text-sm text-muted-foreground">Nenhuma empresa vinculada ao seu usuário. Peça ao escritório para cadastrar o seu e-mail na empresa.</p>
  return (
    <section className="max-w-xl space-y-4 rounded-xl border border-card-line bg-card p-4">
      <h2 className="font-heading text-lg font-bold">{empresa.razao_social}</h2>
      <p className="text-[13px] text-muted-foreground">{formatCnpj(empresa.cnpj)} · {empresa.cidade}/{empresa.uf} · IM {empresa.im || "não informada"}</p>
      <p className="text-[13px]">Regime: {empresa.regime === "simples" ? "Simples Nacional" : empresa.regime === "presumido" ? "Lucro Presumido" : "Lucro Real"}</p>
      <Field label="Arquivo do certificado A1 (somente o nome)">
        <input className={controlClass} value={nomeCert} onChange={(event) => setNomeCert(event.target.value)} placeholder="certificado.pfx" />
      </Field>
      <Field label="Válido até"><input className={controlClass} type="date" value={validade} onChange={(event) => setValidade(event.target.value)} /></Field>
      <p className="text-[12px] text-muted-foreground">O arquivo fica citado aqui e não é enviado a lugar nenhum. Validade atual: {dateBR(empresa.certificado_validade)}.</p>
      <Button onClick={() => {
        setState((current) => ({
          ...current,
          clientes: current.clientes.map((cliente) => cliente.id === empresa.id ? { ...cliente, certificado_nome: nomeCert, certificado_validade: validade } : cliente),
        }))
        toast.success("Certificado atualizado nesta cópia.")
      }}>Salvar certificado</Button>
    </section>
  )
}
