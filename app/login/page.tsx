"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { controlClass, Field } from "@/components/bits"
import { login } from "@/lib/domain"
import { useStore } from "@/lib/store"

export default function LoginPage() {
  const { ready, state, setState } = useStore()
  const router = useRouter()
  const [email, setEmail] = useState("marina@escritorio.demo")
  const [senha, setSenha] = useState("escritorio")

  function entrar(nextEmail = email, nextSenha = senha) {
    const result = login(state, nextEmail, nextSenha)
    if (result.error) {
      toast.error(result.error)
      return
    }
    setState(() => result.state)
    router.push("/dashboard")
  }

  return (
    <div className="grid min-h-screen place-items-center bg-muted/40 px-4">
      <form
        className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault()
          entrar()
        }}
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">FISCALPROBR</p>
        <h1 className="mt-1 font-heading text-2xl font-extrabold">Entrar no painel</h1>
        <p className="mt-1 text-[13px] text-muted-foreground">O perfil vem do cadastro: administrador da carteira ou cliente da própria empresa.</p>
        <div className="mt-5 space-y-3">
          <Field label="E-mail">
            <input className={controlClass} value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" />
          </Field>
          <Field label="Senha">
            <input className={controlClass} type="password" value={senha} onChange={(event) => setSenha(event.target.value)} autoComplete="current-password" />
          </Field>
        </div>
        <Button className="mt-4 w-full" type="submit" disabled={!ready}>Entrar</Button>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Button type="button" variant="outline" onClick={() => entrar("marina@escritorio.demo", "escritorio")}>Entrar como administrador</Button>
          <Button type="button" variant="outline" onClick={() => entrar("joao@padaria.demo", "cliente")}>Entrar como cliente</Button>
        </div>
        <div className="mt-4 flex justify-between text-[12px]">
          <Link href="/esqueci-senha" className="text-primary">Esqueci minha senha</Link>
          <Link href="/register" className="text-primary">Criar conta</Link>
        </div>
      </form>
    </div>
  )
}
