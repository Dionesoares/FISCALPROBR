"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { controlClass, Field } from "@/components/bits"
import { clienteVazio, salvarCliente } from "@/lib/domain"
import { digits } from "@/lib/format"
import { useStore } from "@/lib/store"
import type { Cliente } from "@/lib/types"

export function NovaEmpresa({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { state, setState } = useStore()
  const [form, setForm] = useState<Cliente>(() => clienteVazio())
  const [buscando, setBuscando] = useState(false)

  async function buscarCnpj() {
    const cnpj = digits(form.cnpj)
    if (cnpj.length !== 14) {
      toast.error("Informe os 14 dígitos do CNPJ.")
      return
    }
    setBuscando(true)
    try {
      const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`)
      if (!response.ok) throw new Error("falha")
      const data = await response.json()
      setForm((current) => ({
        ...current,
        cnpj,
        razao_social: data.razao_social || current.razao_social,
        nome_fantasia: data.nome_fantasia || current.nome_fantasia,
        cidade: data.municipio || current.cidade,
        uf: data.uf || current.uf,
        cep: digits(data.cep || ""),
        logradouro: data.logradouro || current.logradouro,
        numero: data.numero || current.numero,
        bairro: data.bairro || current.bairro,
        telefone: digits(data.ddd_telefone_1 || ""),
        email: data.email || current.email,
      }))
      toast.success("Dados da Receita preenchidos.")
    } catch {
      toast.error("Não foi possível consultar o CNPJ agora. Preencha manualmente.")
    } finally {
      setBuscando(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Nova empresa</DialogTitle>
        </DialogHeader>
        <p className="text-[12px] text-muted-foreground">Cadastre a empresa que vai emitir as notas. O arquivo do certificado fica só como nome: esta cópia não guarda o .pfx.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="CNPJ" className="sm:col-span-2">
            <div className="flex gap-2">
              <input className={controlClass} value={form.cnpj} onChange={(event) => setForm({ ...form, cnpj: event.target.value })} />
              <Button type="button" variant="outline" onClick={buscarCnpj} disabled={buscando}>Buscar</Button>
            </div>
          </Field>
          <Field label="Razão social" className="sm:col-span-2"><input className={controlClass} value={form.razao_social} onChange={(event) => setForm({ ...form, razao_social: event.target.value })} /></Field>
          <Field label="Nome fantasia"><input className={controlClass} value={form.nome_fantasia} onChange={(event) => setForm({ ...form, nome_fantasia: event.target.value })} /></Field>
          <Field label="Inscrição municipal"><input className={controlClass} value={form.im} onChange={(event) => setForm({ ...form, im: event.target.value })} /></Field>
          <Field label="Cidade"><input className={controlClass} value={form.cidade} onChange={(event) => setForm({ ...form, cidade: event.target.value })} /></Field>
          <Field label="UF"><input className={controlClass} value={form.uf} onChange={(event) => setForm({ ...form, uf: event.target.value })} /></Field>
          <Field label="E-mail de acesso" className="sm:col-span-2"><input className={controlClass} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></Field>
          <Field label="Regime">
            <select className={controlClass} value={form.regime} onChange={(event) => setForm({ ...form, regime: event.target.value as Cliente["regime"] })}>
              <option value="simples">Simples Nacional</option>
              <option value="presumido">Lucro Presumido</option>
              <option value="real">Lucro Real</option>
            </select>
          </Field>
          <Field label="Certificado válido até"><input className={controlClass} type="date" value={form.certificado_validade} onChange={(event) => setForm({ ...form, certificado_validade: event.target.value })} /></Field>
        </div>
        <DialogFooter>
          <Button
            onClick={() => {
              const result = salvarCliente(state, { ...form, cnpj: digits(form.cnpj) }, true)
              if (result.error) {
                toast.error(result.error)
                return
              }
              setState(() => result.state)
              toast.success(result.aviso || "Empresa cadastrada.")
              onOpenChange(false)
              setForm(clienteVazio())
            }}
          >
            Salvar empresa
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
