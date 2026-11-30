"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { controlClass, Field } from "@/components/bits"
import { registrar } from "@/lib/domain"
import { useStore } from "@/lib/store"

export default function RegisterPage() {
  const { state, setState } = useStore()
  const router = useRouter()
  const [nome, setNome] = useState("")
  const [email, setEmail] = useState("")
  const [senha, setSenha] = useState("")
  const [role, setRole] = useState<"admin" | "cliente">("cliente")

  return (
    <div className="grid min-h-screen place-items-center bg-muted/40 px-4">
      <form
        className="w-full max-w-md rounded-2xl border border-card-line bg-card p-6"
        onSubmit={(event) => {
          event.preventDefault()
          const result = registrar(state, { nome, email, senha, role })
          if (result.error) {
            toast.error(result.error)
            return
          }
          setState(() => result.state)
          toast.success("Conta criada neste navegador.")
          router.push("/dashboard")
        }}
      >
        <h1 className="font-heading text-2xl font-extrabold">Criar conta</h1>
        <p className="mt-1 text-[13px] text-muted-foreground">A conta fica só nesta cópia local. Ela não entra na Base44.</p>
        <div className="mt-4 space-y-3">
          <Field label="Nome"><input className={controlClass} value={nome} onChange={(event) => setNome(event.target.value)} /></Field>
          <Field label="E-mail"><input className={controlClass} value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
          <Field label="Senha"><input className={controlClass} type="password" value={senha} onChange={(event) => setSenha(event.target.value)} /></Field>
          <Field label="Perfil">
            <select className={controlClass} value={role} onChange={(event) => setRole(event.target.value as "admin" | "cliente")}>
              <option value="cliente">Cliente da empresa</option>
              <option value="admin">Administrador do escritório</option>
            </select>
          </Field>
        </div>
        <Button className="mt-4 w-full" type="submit">Criar e entrar</Button>
        <Link href="/login" className="mt-3 block text-center text-[12px] text-primary">Já tenho acesso</Link>
      </form>
    </div>
  )
}
