"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { controlClass, EmptyState, Field } from "@/components/bits"
import { currentUser, salvarProduto, uid } from "@/lib/domain"
import { money } from "@/lib/format"
import { useStore } from "@/lib/store"
import type { Produto } from "@/lib/types"

const vazio = (): Produto => ({ id: uid("prod"), nome: "", tipo: "servico", descricao: "", custo: 0, preco: 0, ativo: true })

export default function ProdutosPage() {
  const { state, setState } = useStore()
  const admin = currentUser(state)?.role === "admin"
  const [editando, setEditando] = useState<Produto | null>(null)
  if (!admin) {
    return <EmptyState title="Produtos do escritório" text="Os preços são definidos pelo administrador da carteira." />
  }
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-heading text-xl font-bold">Catálogo</h2>
          <p className="text-[12px] text-muted-foreground">Serviços do emissor e produtos vendidos pela carteira.</p>
        </div>
        <Button onClick={() => setEditando(vazio())}>Novo serviço</Button>
      </div>
      {state.produtos.length === 0 ? <EmptyState title="Nenhum produto cadastrado" text="Comece pelos serviços de emissão e captura de notas." /> : (
        <div className="overflow-hidden rounded-xl border border-card-line bg-card">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-muted/50 text-[10px] uppercase text-muted-foreground"><tr>{["Nome", "Tipo", "Custo", "Preço", "Margem", ""].map((head) => <th key={head} className="px-3 py-2">{head}</th>)}</tr></thead>
            <tbody>
              {state.produtos.map((produto) => (
                <tr key={produto.id} className="border-t border-border">
                  <td className="px-3 py-2 font-medium">{produto.nome}<div className="text-[11px] text-muted-foreground">{produto.descricao}</div></td>
                  <td className="px-3 py-2 capitalize">{produto.tipo}</td>
                  <td className="px-3 py-2">{money(produto.custo)}</td>
                  <td className="px-3 py-2">{money(produto.preco)}</td>
                  <td className="px-3 py-2">{money(produto.preco - produto.custo)}</td>
                  <td className="px-3 py-2 text-right"><Button size="sm" variant="outline" onClick={() => setEditando(produto)}>Editar</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Dialog open={!!editando} onOpenChange={(open) => !open && setEditando(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editando && state.produtos.some((item) => item.id === editando.id) ? "Editar" : "Novo"} {editando?.tipo === "produto" ? "produto" : "serviço"}</DialogTitle></DialogHeader>
          {editando && (
            <div className="grid gap-3">
              <Field label="Nome"><input className={controlClass} value={editando.nome} onChange={(event) => setEditando({ ...editando, nome: event.target.value })} /></Field>
              <Field label="Descrição"><textarea className={`${controlClass} h-20 py-2`} value={editando.descricao} onChange={(event) => setEditando({ ...editando, descricao: event.target.value })} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Custo (R$)"><input className={controlClass} value={String(editando.custo)} onChange={(event) => setEditando({ ...editando, custo: Number(event.target.value.replace(",", ".")) || 0 })} /></Field>
                <Field label="Preço (R$)"><input className={controlClass} value={String(editando.preco)} onChange={(event) => setEditando({ ...editando, preco: Number(event.target.value.replace(",", ".")) || 0 })} /></Field>
              </div>
              <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={editando.ativo} onChange={(event) => setEditando({ ...editando, ativo: event.target.checked })} /> Produto ativo no catálogo</label>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => {
              if (!editando?.nome.trim()) {
                toast.error("Informe o nome do produto ou serviço.")
                return
              }
              setState((current) => salvarProduto(current, editando))
              toast.success("Produto salvo.")
              setEditando(null)
            }}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
