"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { controlClass, Field } from "@/components/bits"
import { currentUser } from "@/lib/domain"
import { useStore } from "@/lib/store"

export default function AlterdataPage() {
  const { state, setState } = useStore()
  const admin = currentUser(state)?.role === "admin"
  const [token, setToken] = useState(state.alterdata.token)
  const [mostrar, setMostrar] = useState(false)
  if (!admin) return <p className="max-w-xl text-[13px] text-muted-foreground">O envio para o NF-Stock é feito pelo escritório. Fale com a contabilidade se as notas ainda não aparecem no Alterdata.</p>
  return (
    <section className="max-w-xl space-y-3 rounded-xl border border-card-line bg-card p-4">
      <h2 className="font-heading font-bold">Conectar ao NF-Stock da Alterdata</h2>
      <p className="text-[12px] leading-relaxed text-muted-foreground">Vão NF-e, NFC-e, CT-e e NFS-e com o XML. Nesta cópia o token fica no navegador e nenhum documento é enviado à Alterdata. A Alterdata não tem ambiente de teste: no sistema original, o que for enviado entra direto no NF-Stock.</p>
      <Field label="Token do NF-Stock"><input className={controlClass} type={mostrar ? "text" : "password"} value={token} onChange={(event) => setToken(event.target.value)} /></Field>
      <button type="button" className="rounded-md border border-card-line px-2 py-1 text-[12px] text-primary" onClick={() => setMostrar((value) => !value)}>{mostrar ? "Ocultar token" : "Mostrar token"}</button>
      <div className="flex gap-2">
        <Button onClick={() => {
          if (!token.trim()) { toast.error("Informe o token do NF-Stock."); return }
          setState((current) => ({ ...current, alterdata: { ...current.alterdata, token, conectado: true } }))
          toast.success("NF-Stock marcado como conectado nesta cópia.")
        }}>Conectar</Button>
        <Button variant="outline" onClick={() => { setToken(""); setState((current) => ({ ...current, alterdata: { ...current.alterdata, token: "", conectado: false } })); toast.success("Integração desconectada.") }}>Desconectar</Button>
      </div>
      <p className="text-[12px]">{state.alterdata.conectado ? "Conectado" : "Não conectado"} · {state.alterdata.empresas.length} empresa(s) marcada(s) para envio.</p>
    </section>
  )
}
