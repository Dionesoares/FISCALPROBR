"use client"

import Link from "next/link"
import { clientesDoEscritorio, currentUser, ehEscritorio, empresaEmFoco } from "@/lib/domain"
import { dateBR, money } from "@/lib/format"
import { useStore } from "@/lib/store"

export default function PlanoConfigPage() {
  const { state } = useStore()
  const escritorio = ehEscritorio(currentUser(state))
  const empresa = empresaEmFoco(state)
  if (escritorio && !empresa) {
    return (
      <section className="rounded-xl border border-card-line bg-card p-4">
        <h2 className="font-heading font-bold">Licença do escritório</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">{clientesDoEscritorio(state).filter((item) => !item.arquivado).length} empresas atendidas nesta conta.</p>
        <Link href="/planos" className="mt-3 inline-block text-[13px] font-semibold text-primary">Ver planos e cobranças</Link>
      </section>
    )
  }
  if (!empresa) return <p className="text-sm">Nenhuma empresa vinculada ao seu usuário.</p>
  const cobrancas = state.cobrancas.filter((item) => item.cliente_email === empresa.email)
  return (
    <section className="max-w-xl space-y-3 rounded-xl border border-card-line bg-card p-4">
      <h2 className="font-heading font-bold">Plano atual</h2>
      <p className="text-[13px]">{money(empresa.plano_valor)} por mês · {empresa.situacao_pagamento.replaceAll("_", " ")}</p>
      <h3 className="pt-2 text-[13px] font-semibold">Cobranças</h3>
      {cobrancas.length === 0 ? <p className="text-[12px] text-muted-foreground">Nenhuma cobrança registrada.</p> : cobrancas.map((item) => (
        <p key={item.id} className="text-[13px]">{item.plano_nome} · {money(item.valor)} · vence {dateBR(item.vencimento)} · {item.status}</p>
      ))}
    </section>
  )
}
