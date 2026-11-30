"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { controlClass, EmptyState, Field, Metric } from "@/components/bits"
import { currentUser, gerarCobranca, marcarCobrancaPaga, salvarPlano, uid } from "@/lib/domain"
import { dateBR, money, todayISO } from "@/lib/format"
import { useStore } from "@/lib/store"
import type { Cobranca, Plano } from "@/lib/types"

export default function PlanosPage() {
  const { state, setState } = useStore()
  const admin = currentUser(state)?.role === "admin"
  const [plano, setPlano] = useState<Plano | null>(null)
  const [cobranca, setCobranca] = useState(false)
  const [form, setForm] = useState({ cliente_email: "", plano_nome: "", valor: "", vencimento: todayISO(), stripe_link: "", observacao: "" })
  const abertas = state.cobrancas.filter((item) => item.status !== "paga" && item.status !== "cancelada")
  const pagas = state.cobrancas.filter((item) => item.status === "paga")
  if (!admin) return <EmptyState title="Planos do escritório" text="A mensalidade da sua empresa aparece em Configurações > Plano." />

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric label="A receber" value={money(abertas.reduce((sum, item) => sum + item.valor, 0))} hint={`${abertas.length} cobrança(s) em aberto`} tone="amber" />
        <Metric label="Recebido" value={money(pagas.reduce((sum, item) => sum + item.valor, 0))} hint={`${pagas.length} cobrança(s) paga(s)`} tone="green" />
        <Metric label="Planos ativos" value={String(state.planos.filter((item) => item.ativo).length)} hint="disponíveis para novas cobranças" />
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => setPlano({ id: uid("plano"), nome: "", descricao: "", preco: 0, ciclo: "mensal", recursos: [], stripe_link: "", ativo: true })}>Novo plano</Button>
        <Button onClick={() => setCobranca(true)}>Nova cobrança</Button>
      </div>
      <section className="rounded-xl border border-card-line bg-card p-4">
        <h2 className="font-heading text-sm font-bold">Planos de cobrança</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {state.planos.map((item) => (
            <article key={item.id} className="rounded-lg border border-card-line p-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold">{item.nome}</h3>
                  <p className="text-[12px] text-muted-foreground">{item.descricao}</p>
                </div>
                <div className="text-right font-bold">{money(item.preco)}<div className="text-[10px] font-normal text-muted-foreground">{item.ciclo}</div></div>
              </div>
              <ul className="mt-2 text-[12px] text-muted-foreground">{item.recursos.map((recurso) => <li key={recurso}>• {recurso}</li>)}</ul>
              <Button className="mt-2" size="sm" variant="outline" onClick={() => setPlano(item)}>Editar</Button>
            </article>
          ))}
        </div>
      </section>
      <section className="overflow-hidden rounded-xl border border-card-line bg-card">
        <h2 className="border-b border-border px-4 py-3 font-heading text-sm font-bold">Cobranças</h2>
        {state.cobrancas.length === 0 ? <EmptyState title="Nenhuma cobrança gerada" text="Use Nova cobrança para registrar um vencimento." /> : (
          <table className="w-full text-left text-[13px]">
            <thead className="text-[10px] uppercase text-muted-foreground"><tr>{["Cliente", "Plano", "Vencimento", "Valor", "Status", ""].map((head) => <th key={head} className="px-3 py-2">{head}</th>)}</tr></thead>
            <tbody>
              {state.cobrancas.map((item) => (
                <tr key={item.id} className="border-t border-border">
                  <td className="px-3 py-2">{item.cliente_email}</td>
                  <td className="px-3 py-2">{item.plano_nome}</td>
                  <td className="px-3 py-2">{dateBR(item.vencimento)}</td>
                  <td className="px-3 py-2">{money(item.valor)}</td>
                  <td className="px-3 py-2 capitalize">{item.status}</td>
                  <td className="px-3 py-2 text-right">{item.status !== "paga" && <Button size="sm" variant="outline" onClick={() => { setState((current) => marcarCobrancaPaga(current, item.id)); toast.success("Cobrança marcada como paga.") }}>Marcar paga</Button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <Dialog open={!!plano} onOpenChange={(open) => !open && setPlano(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Plano de cobrança</DialogTitle></DialogHeader>
          {plano && (
            <div className="grid gap-3">
              <Field label="Nome"><input className={controlClass} value={plano.nome} onChange={(event) => setPlano({ ...plano, nome: event.target.value })} /></Field>
              <Field label="Descrição"><input className={controlClass} value={plano.descricao} onChange={(event) => setPlano({ ...plano, descricao: event.target.value })} /></Field>
              <Field label="Preço (R$)"><input className={controlClass} value={String(plano.preco)} onChange={(event) => setPlano({ ...plano, preco: Number(event.target.value.replace(",", ".")) || 0 })} /></Field>
              <Field label="Recursos (um por linha)"><textarea className={`${controlClass} h-24 py-2`} value={plano.recursos.join("\n")} onChange={(event) => setPlano({ ...plano, recursos: event.target.value.split("\n").map((item) => item.trim()).filter(Boolean) })} /></Field>
              <Field label="Link de pagamento"><input className={controlClass} placeholder="Cole o link, se houver" value={plano.stripe_link} onChange={(event) => setPlano({ ...plano, stripe_link: event.target.value })} /></Field>
            </div>
          )}
          <DialogFooter><Button onClick={() => {
            if (!plano?.nome.trim()) { toast.error("Informe o nome do plano."); return }
            setState((current) => salvarPlano(current, plano))
            toast.success("Plano salvo.")
            setPlano(null)
          }}>Salvar plano</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={cobranca} onOpenChange={setCobranca}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nova cobrança</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            <Field label="Cliente">
              <select className={controlClass} value={form.cliente_email} onChange={(event) => {
                const cliente = state.clientes.find((item) => item.email === event.target.value)
                setForm({ ...form, cliente_email: event.target.value, valor: cliente ? String(cliente.plano_valor) : form.valor })
              }}>
                <option value="">Selecione o cliente</option>
                {state.clientes.map((cliente) => <option key={cliente.id} value={cliente.email}>{cliente.razao_social}</option>)}
              </select>
            </Field>
            <Field label="Plano">
              <select className={controlClass} value={form.plano_nome} onChange={(event) => {
                const escolhido = state.planos.find((item) => item.nome === event.target.value)
                setForm({ ...form, plano_nome: event.target.value, valor: escolhido ? String(escolhido.preco) : form.valor, stripe_link: escolhido?.stripe_link || "" })
              }}>
                <option value="">Selecione o plano</option>
                {state.planos.map((item) => <option key={item.id}>{item.nome}</option>)}
              </select>
            </Field>
            <Field label="Valor (R$)"><input className={controlClass} value={form.valor} onChange={(event) => setForm({ ...form, valor: event.target.value })} /></Field>
            <Field label="Vencimento"><input className={controlClass} type="date" value={form.vencimento} onChange={(event) => setForm({ ...form, vencimento: event.target.value })} /></Field>
          </div>
          <DialogFooter>
            <Button onClick={() => {
              const valor = Number(String(form.valor).replace(",", "."))
              if (!form.cliente_email || !valor || !form.vencimento) { toast.error("Selecione o cliente, o valor e o vencimento."); return }
              const nova: Cobranca = { id: uid("cob"), cliente_email: form.cliente_email, plano_nome: form.plano_nome || "Plano mensal", valor, vencimento: form.vencimento, status: "pendente", stripe_link: form.stripe_link, observacao: form.observacao, pago_em: "" }
              setState((current) => gerarCobranca(current, nova))
              toast.success("Cobrança gerada.")
              setCobranca(false)
            }}>Gerar cobrança</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
