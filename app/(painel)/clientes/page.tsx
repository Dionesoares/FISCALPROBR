"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { controlClass, EmptyState, Field } from "@/components/bits"
import { clienteVazio, currentUser, salvarCliente } from "@/lib/domain"
import { dateBR, digits, formatCnpj, money } from "@/lib/format"
import { useStore } from "@/lib/store"
import type { Cliente } from "@/lib/types"

function diasCertificado(iso: string) {
  if (!iso) return null
  const end = new Date(`${iso}T12:00:00`)
  const now = new Date()
  now.setHours(12, 0, 0, 0)
  return Math.round((end.getTime() - now.getTime()) / 86400000)
}

export default function ClientesPage() {
  const { state, setState } = useStore()
  const user = currentUser(state)
  const admin = user?.role === "admin"
  const [arquivados, setArquivados] = useState(false)
  const [busca, setBusca] = useState("")
  const [editando, setEditando] = useState<Cliente | null>(null)
  const [convidar, setConvidar] = useState(true)
  const lista = (admin ? state.clientes : state.clientes.filter((cliente) => cliente.id === user?.clienteId))
    .filter((cliente) => cliente.arquivado === arquivados)
    .filter((cliente) => `${cliente.razao_social} ${cliente.cnpj} ${cliente.cidade}`.toLowerCase().includes(busca.toLowerCase()))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-heading text-xl font-bold">{admin ? "Clientes" : "Minha empresa"}</h2>
          <p className="text-[12px] text-muted-foreground">{admin ? "Dados da empresa, certificado A1 e produtos contratados." : "Os dados cadastrais são mantidos pelo escritório."}</p>
        </div>
        {admin && <Button onClick={() => { setConvidar(true); setEditando(clienteVazio()) }}>Adicionar cliente</Button>}
      </div>
      {admin && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`rounded-full border border-card-line px-3 py-1 text-[12px] ${!arquivados ? "bg-primary text-primary-foreground" : "bg-muted"}`} onClick={() => setArquivados(false)}>Ativos ({state.clientes.filter((item) => !item.arquivado).length})</button>
          <button type="button" className={`rounded-full border border-card-line px-3 py-1 text-[12px] ${arquivados ? "bg-primary text-primary-foreground" : "bg-muted"}`} onClick={() => setArquivados(true)}>Arquivados ({state.clientes.filter((item) => item.arquivado).length})</button>
          <input className={`${controlClass} w-64`} placeholder="Buscar empresa" value={busca} onChange={(event) => setBusca(event.target.value)} />
        </div>
      )}
      {lista.length === 0 ? <EmptyState title="Nenhum cliente encontrado" text="Ajuste os filtros ou cadastre uma empresa." /> : (
        <div className="grid gap-3">
          {lista.map((cliente) => {
            const dias = diasCertificado(cliente.certificado_validade)
            const notas = state.notas.filter((nota) => nota.cliente_email === cliente.email).slice(0, 3)
            const cobrancas = state.cobrancas.filter((item) => item.cliente_email === cliente.email).slice(0, 3)
            return (
              <article key={cliente.id} className="rounded-xl border border-card-line bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-heading text-[15px] font-bold">{cliente.razao_social}</h3>
                    <p className="text-[12px] text-muted-foreground">{cliente.nome_fantasia} · {formatCnpj(cliente.cnpj)} · {cliente.cidade}/{cliente.uf}</p>
                    <p className="mt-1 text-[12px]">{cliente.produtos.join(" · ") || "Nenhum produto contratado."}</p>
                  </div>
                  <div className="text-right text-[12px]">
                    <div className="font-semibold">{money(cliente.plano_valor)} / mês</div>
                    <div className="capitalize text-muted-foreground">{cliente.situacao_pagamento.replace("_", " ")}</div>
                    <div className={dias !== null && dias < 30 ? "text-amber-700" : "text-muted-foreground"}>
                      {!cliente.certificado_validade ? "Sem certificado" : dias !== null && dias < 0 ? `vencido há ${Math.abs(dias)} dias` : `válido até ${dateBR(cliente.certificado_validade)}`}
                    </div>
                    {admin && <Button className="mt-2" size="sm" variant="outline" onClick={() => setEditando(cliente)}>Editar</Button>}
                  </div>
                </div>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-muted-foreground">Últimas notas</p>
                    {notas.length === 0 ? <p className="text-[12px] text-muted-foreground">Nenhuma nota capturada.</p> : notas.map((nota) => <p key={nota.id} className="text-[12px]">{nota.tipo} {nota.numero} · {money(nota.valor)} · {nota.situacao}</p>)}
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-muted-foreground">Cobranças</p>
                    {cobrancas.length === 0 ? <p className="text-[12px] text-muted-foreground">Sem cobranças geradas.</p> : cobrancas.map((item) => <p key={item.id} className="text-[12px]">{item.plano_nome} · {money(item.valor)} · {item.status}</p>)}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
      <Dialog open={!!editando} onOpenChange={(open) => !open && setEditando(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader><DialogTitle>{editando && state.clientes.some((item) => item.id === editando.id) ? "Editar cliente" : "Adicionar cliente"}</DialogTitle></DialogHeader>
          {editando && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Razão social" className="sm:col-span-2"><input className={controlClass} value={editando.razao_social} onChange={(event) => setEditando({ ...editando, razao_social: event.target.value })} /></Field>
              <Field label="Nome fantasia"><input className={controlClass} value={editando.nome_fantasia} onChange={(event) => setEditando({ ...editando, nome_fantasia: event.target.value })} /></Field>
              <Field label="CNPJ"><input className={controlClass} value={editando.cnpj} onChange={(event) => setEditando({ ...editando, cnpj: digits(event.target.value) })} /></Field>
              <Field label="E-mail de acesso"><input className={controlClass} value={editando.email} onChange={(event) => setEditando({ ...editando, email: event.target.value })} /></Field>
              <Field label="Cidade"><input className={controlClass} value={editando.cidade} onChange={(event) => setEditando({ ...editando, cidade: event.target.value })} /></Field>
              <Field label="Regime">
                <select className={controlClass} value={editando.regime} onChange={(event) => setEditando({ ...editando, regime: event.target.value as Cliente["regime"] })}>
                  <option value="simples">Simples Nacional</option>
                  <option value="presumido">Lucro Presumido</option>
                  <option value="real">Lucro Real</option>
                </select>
              </Field>
              <Field label="Certificado A1 vence em"><input className={controlClass} type="date" value={editando.certificado_validade} onChange={(event) => setEditando({ ...editando, certificado_validade: event.target.value })} /></Field>
              <Field label="Valor mensal (R$)"><input className={controlClass} value={String(editando.plano_valor)} onChange={(event) => setEditando({ ...editando, plano_valor: Number(event.target.value.replace(",", ".")) || 0 })} /></Field>
              <Field label="Situação de pagamento">
                <select className={controlClass} value={editando.situacao_pagamento} onChange={(event) => setEditando({ ...editando, situacao_pagamento: event.target.value as Cliente["situacao_pagamento"] })}>
                  <option value="sem_cobranca">Sem cobrança</option>
                  <option value="aguardando">Aguardando pagamento</option>
                  <option value="pago">Pago</option>
                  <option value="atrasado">Atrasado</option>
                </select>
              </Field>
              <label className="flex items-center gap-2 text-[13px] sm:col-span-2"><input type="checkbox" checked={convidar} onChange={(event) => setConvidar(event.target.checked)} /> Convidar este e-mail para acessar o painel do cliente</label>
              <label className="flex items-center gap-2 text-[13px] sm:col-span-2"><input type="checkbox" checked={editando.arquivado} onChange={(event) => setEditando({ ...editando, arquivado: event.target.checked, status: event.target.checked ? "arquivado" : "ativo" })} /> Arquivar cliente</label>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => {
              if (!editando) return
              const result = salvarCliente(state, editando, convidar)
              if (result.error || !result.state) {
                toast.error(result.error || "Não foi possível salvar o cliente.")
                return
              }
              setState(() => result.state)
              toast.success(result.aviso || "Cliente salvo.")
              setEditando(null)
            }}>Salvar cliente</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
