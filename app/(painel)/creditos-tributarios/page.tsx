"use client"

import { useMemo, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { controlClass, EmptyState, Field, Metric } from "@/components/bits"
import { apurarCreditos, currentUser, empresaEmFoco, salvarDeclaracao, salvarPedido, uid } from "@/lib/domain"
import { money, monthLabel } from "@/lib/format"
import { useStore } from "@/lib/store"
import type { Declaracao, Pedido } from "@/lib/types"

export default function CreditosPage() {
  const { state, setState } = useStore()
  const user = currentUser(state)
  const admin = user?.role === "admin"
  const empresa = empresaEmFoco(state)
  const email = admin && !state.empresaId ? undefined : empresa?.email
  const apuracao = useMemo(() => apurarCreditos(state, email), [state, email])
  const [declaracao, setDeclaracao] = useState<Declaracao | null>(null)
  const [pedido, setPedido] = useState<Pedido | null>(null)
  const disponivel = apuracao.linhas.reduce((sum, linha) => sum + linha.disponivel, 0)
  const saldo = apuracao.linhas.reduce((sum, linha) => sum + Math.max(linha.saldo, 0), 0)
  const maior = apuracao.linhas.reduce((sum, linha) => sum + linha.pagamentoMaior, 0)

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-heading text-xl font-bold">Central de créditos tributários</h2>
        <p className="max-w-3xl text-[13px] text-muted-foreground">Estimativa a partir das notas, declarações e pedidos registrados aqui. O pedido oficial continua no e-CAC. Nada desta tela é protocolado na Receita.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Metric label="Saldo credor" value={money(saldo)} hint="crédito das compras acima do débito das vendas" tone="green" />
        <Metric label="Pago a maior" value={money(maior)} hint="diferença entre pago e apurado" />
        <Metric label="Disponível" value={money(disponivel)} hint="já abatidos os pedidos em análise" tone="amber" />
      </div>
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => setDeclaracao(novaDeclaracao(email || ""))}>Registrar declaração</Button>
        <Button onClick={() => setPedido(novoPedido(email || ""))}>Novo pedido</Button>
      </div>
      <section className="overflow-hidden rounded-xl border border-card-line bg-card">
        <h3 className="border-b border-border px-4 py-3 font-heading text-sm font-bold">Oportunidades identificadas</h3>
        {apuracao.linhas.length === 0 ? <EmptyState title="Nenhuma nota fiscal capturada ainda" text="Assim que as notas de entrada e saída forem importadas, o módulo apura os créditos por competência." /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-[12px]">
              <thead className="text-[10px] uppercase text-muted-foreground"><tr>{["Competência", "Entradas", "Saídas", "Crédito", "Débito", "Pago a maior", "Pedidos", "Disponível", ""].map((head) => <th key={head} className="px-2 py-2">{head}</th>)}</tr></thead>
              <tbody>
                {apuracao.linhas.map((linha) => (
                  <tr key={linha.competencia} className="border-t border-border">
                    <td className="px-2 py-2 font-semibold">{monthLabel(linha.competencia)}</td>
                    <td className="px-2 py-2">{money(linha.entradas)}</td>
                    <td className="px-2 py-2">{money(linha.saidas)}</td>
                    <td className="px-2 py-2 text-emerald-700">{money(linha.credito)}</td>
                    <td className="px-2 py-2">{money(linha.debito)}</td>
                    <td className="px-2 py-2">{money(linha.pagamentoMaior)}</td>
                    <td className="px-2 py-2">{money(linha.pedidos)}</td>
                    <td className="px-2 py-2 font-bold">{money(linha.disponivel)}</td>
                    <td className="px-2 py-2"><Button size="sm" variant="outline" disabled={linha.disponivel <= 0.01} onClick={() => setPedido({ ...novoPedido(email || empresa?.email || ""), competencia: linha.competencia, valor: Number(linha.disponivel.toFixed(2)) })}>Pedir</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="border-t border-border px-4 py-2 text-[11px] text-muted-foreground">Crédito estimado pela alíquota de referência de IBS/CBS ({(apuracao.aliquota * 100).toFixed(1).replace(".", ",")}%) sobre as aquisições.</p>
          </div>
        )}
      </section>
      <section className="rounded-xl border border-card-line bg-card p-4">
        <h3 className="font-heading text-sm font-bold">Declarações e pagamentos</h3>
        {state.declaracoes.filter((item) => !email || item.cliente_email === email).length === 0 ? <p className="mt-2 text-[12px] text-muted-foreground">Nenhuma declaração registrada. Informe DEFIS, DCTFWeb, EFD ou DASN.</p> : (
          <ul className="mt-2 space-y-2 text-[13px]">
            {state.declaracoes.filter((item) => !email || item.cliente_email === email).map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2">
                <span>{item.tipo} · {monthLabel(item.competencia)} · apurado {money(item.valor_apurado)} · pago {money(item.valor_pago)}</span>
                <button type="button" className="rounded-md border border-card-line px-2 py-0.5 text-[12px] text-destructive" onClick={() => setState((current) => ({ ...current, declaracoes: current.declaracoes.filter((row) => row.id !== item.id) }))}>Excluir</button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Dialog open={!!declaracao} onOpenChange={(open) => !open && setDeclaracao(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Registrar declaração</DialogTitle></DialogHeader>
          {declaracao && <FormDeclaracao value={declaracao} onChange={setDeclaracao} emails={state.clientes.map((cliente) => cliente.email)} />}
          <DialogFooter><Button onClick={() => {
            if (!declaracao?.cliente_email || !declaracao.competencia) { toast.error("Informe o cliente e a competência."); return }
            setState((current) => salvarDeclaracao(current, declaracao))
            toast.success("Declaração registrada.")
            setDeclaracao(null)
          }}>Salvar declaração</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={!!pedido} onOpenChange={(open) => !open && setPedido(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Pedido de crédito</DialogTitle></DialogHeader>
          {pedido && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="E-mail do cliente" className="sm:col-span-2"><input className={controlClass} value={pedido.cliente_email} onChange={(event) => setPedido({ ...pedido, cliente_email: event.target.value })} /></Field>
              <Field label="Competência"><input className={controlClass} type="month" value={pedido.competencia} onChange={(event) => setPedido({ ...pedido, competencia: event.target.value })} /></Field>
              <Field label="Valor (R$)"><input className={controlClass} value={String(pedido.valor)} onChange={(event) => setPedido({ ...pedido, valor: Number(event.target.value.replace(",", ".")) || 0 })} /></Field>
              <Field label="Nº do PER/DCOMP"><input className={controlClass} value={pedido.protocolo} onChange={(event) => setPedido({ ...pedido, protocolo: event.target.value })} /></Field>
              <Field label="Situação">
                <select className={controlClass} value={pedido.status} onChange={(event) => setPedido({ ...pedido, status: event.target.value as Pedido["status"] })}>
                  <option value="em_analise">Em análise</option>
                  <option value="aguardando_documentacao">Aguardando documentação</option>
                  <option value="deferido">Deferido</option>
                  <option value="compensado">Compensado</option>
                  <option value="indeferido">Indeferido</option>
                </select>
              </Field>
            </div>
          )}
          <DialogFooter><Button onClick={() => {
            if (!pedido?.cliente_email || !pedido.competencia || pedido.valor <= 0) { toast.error("Informe o cliente, a competência e o valor do pedido."); return }
            setState((current) => salvarPedido(current, pedido))
            toast.success("Pedido registrado.")
            setPedido(null)
          }}>Salvar pedido</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function novaDeclaracao(email: string): Declaracao {
  return { id: uid("dec"), cliente_email: email, tipo: "DEFIS", competencia: "2026-11", data_entrega: "", valor_apurado: 0, valor_pago: 0, status: "entregue", observacao: "" }
}
function novoPedido(email: string): Pedido {
  return { id: uid("ped"), cliente_email: email, competencia: "2026-11", tipo: "restituicao", tributo: "IBS", valor: 0, protocolo: "", data_pedido: new Date().toISOString().slice(0, 10), status: "em_analise", observacao: "" }
}
function FormDeclaracao({ value, onChange, emails }: { value: Declaracao; onChange: (value: Declaracao) => void; emails: string[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Empresa" className="sm:col-span-2">
        <select className={controlClass} value={value.cliente_email} onChange={(event) => onChange({ ...value, cliente_email: event.target.value })}>
          <option value="">Selecione</option>
          {emails.map((email) => <option key={email}>{email}</option>)}
        </select>
      </Field>
      <Field label="Tipo">
        <select className={controlClass} value={value.tipo} onChange={(event) => onChange({ ...value, tipo: event.target.value })}>
          {["DEFIS", "DASN", "DCTFWeb", "EFD-Contribuições", "EFD ICMS/IPI"].map((tipo) => <option key={tipo}>{tipo}</option>)}
        </select>
      </Field>
      <Field label="Competência"><input className={controlClass} type="month" value={value.competencia} onChange={(event) => onChange({ ...value, competencia: event.target.value })} /></Field>
      <Field label="Valor apurado"><input className={controlClass} value={String(value.valor_apurado)} onChange={(event) => onChange({ ...value, valor_apurado: Number(event.target.value.replace(",", ".")) || 0 })} /></Field>
      <Field label="Valor pago"><input className={controlClass} value={String(value.valor_pago)} onChange={(event) => onChange({ ...value, valor_pago: Number(event.target.value.replace(",", ".")) || 0 })} /></Field>
    </div>
  )
}
