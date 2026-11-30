"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { controlClass, Field } from "@/components/bits"
import { conexaoDe, currentUser, empresaEmFoco } from "@/lib/domain"
import { useStore } from "@/lib/store"
import type { Conexao } from "@/lib/types"

export default function SerproPage() {
  const { state, setState } = useStore()
  const admin = currentUser(state)?.role === "admin"
  const empresa = empresaEmFoco(state) || (admin ? state.clientes[0] : null)
  const base = empresa ? conexaoDe(state, empresa.email) : null
  const [form, setForm] = useState<Conexao | null>(base)
  const [resposta, setResposta] = useState("")
  if (!empresa || !form) return <p className="text-sm">Sua empresa ainda não está vinculada ao escritório.</p>
  function salvar(next: Conexao) {
    setState((current) => ({
      ...current,
      conexoes: current.conexoes.some((item) => item.cliente_email === next.cliente_email)
        ? current.conexoes.map((item) => (item.cliente_email === next.cliente_email ? next : item))
        : [...current.conexoes, next],
    }))
  }
  return (
    <section className="max-w-2xl space-y-3 rounded-xl border border-card-line bg-card p-4">
      <h2 className="font-heading font-bold">Integra Contador · SERPRO</h2>
      <p className="text-[12px] leading-relaxed text-muted-foreground">As credenciais ficam só neste navegador. O teste não chama a Receita Federal. No sistema original, a distribuição nacional de NF-e exige o certificado A1 em conexão TLS mútua, que não roda no ambiente publicado: os XMLs entram pela captura.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Consumer Key"><input className={controlClass} value={form.consumer_key} onChange={(event) => setForm({ ...form, consumer_key: event.target.value })} /></Field>
        <Field label="Consumer Secret"><input className={controlClass} type="password" value={form.consumer_secret} onChange={(event) => setForm({ ...form, consumer_secret: event.target.value })} /></Field>
        <Field label="JWT token" className="sm:col-span-2"><textarea className={`${controlClass} h-20 py-2`} value={form.jwt} onChange={(event) => setForm({ ...form, jwt: event.target.value })} /></Field>
        <Field label="Ambiente">
          <select className={controlClass} value={form.ambiente} onChange={(event) => setForm({ ...form, ambiente: event.target.value as Conexao["ambiente"] })}>
            <option value="homologacao">Homologação</option>
            <option value="producao">Produção</option>
          </select>
        </Field>
        <Field label="Último NSU"><input className={controlClass} value={form.nsu} onChange={(event) => setForm({ ...form, nsu: event.target.value })} /></Field>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => { salvar(form); toast.success("Conexão fiscal salva nesta cópia.") }}>Salvar conexão</Button>
        <Button variant="outline" onClick={() => {
          if (!form.consumer_key || !form.consumer_secret) { toast.error("Informe a Consumer Key e o Consumer Secret para simular o teste."); return }
          const next = { ...form, validada: true, ultimo_teste: new Date().toISOString(), ultimo_retorno: "Simulação local: credenciais aceitas. Nenhuma chamada ao SERPRO foi feita." }
          setForm(next)
          salvar(next)
          setResposta(next.ultimo_retorno)
        }}>Testar autenticação</Button>
        <Button variant="outline" onClick={() => setResposta("Consulta simulada de pagamentos: nenhum comprovante, porque esta cópia não acessa o Integra Contador.")}>Consultar pagamentos</Button>
      </div>
      {resposta && <pre className="overflow-auto rounded-lg bg-muted p-3 text-[12px]">{resposta}</pre>}
    </section>
  )
}
