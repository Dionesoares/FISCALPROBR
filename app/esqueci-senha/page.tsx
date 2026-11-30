"use client"

import Link from "next/link"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { controlClass, Field } from "@/components/bits"
import { redefinirSenha } from "@/lib/domain"
import { useStore } from "@/lib/store"

export default function ForgotPage() {
  const { state, setState } = useStore()
  const [email, setEmail] = useState("")
  const [senha, setSenha] = useState("")

  return (
    <div className="grid min-h-screen place-items-center bg-muted/40 px-4">
      <form
        className="w-full max-w-md rounded-2xl border border-card-line bg-card p-6"
        onSubmit={(event) => {
          event.preventDefault()
          const result = redefinirSenha(state, email, senha)
          if (result.error) {
            toast.error(result.error)
            return
          }
          setState(() => result.state)
          toast.success("Senha atualizada nesta cópia.")
        }}
      >
        <h1 className="font-heading text-2xl font-extrabold">Esqueci minha senha</h1>
        <p className="mt-1 text-[13px] text-muted-foreground">Nesta cópia a troca acontece no navegador. Nenhum e-mail é enviado.</p>
        <div className="mt-4 space-y-3">
          <Field label="E-mail da conta"><input className={controlClass} value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
          <Field label="Nova senha"><input className={controlClass} type="password" value={senha} onChange={(event) => setSenha(event.target.value)} /></Field>
        </div>
        <Button className="mt-4 w-full" type="submit">Salvar nova senha</Button>
        <Link href="/login" className="mt-3 block text-center text-[12px] text-primary">Voltar ao login</Link>
      </form>
    </div>
  )
}
