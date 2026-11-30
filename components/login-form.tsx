"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { controlClass } from "@/components/bits"
import { abrirSessao } from "@/lib/domain"
import { useStore } from "@/lib/store"

export function LoginForm() {
  const { ready, state, setState } = useStore()
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [senha, setSenha] = useState("")
  const [enviando, setEnviando] = useState(false)

  async function entrar(event: React.FormEvent) {
    event.preventDefault()
    setEnviando(true)
    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, senha }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        toast.error(data.error || "E-mail ou senha inválidos")
        return
      }
      const result = abrirSessao(state, email)
      if (result.error || currentRole(result.state) !== "admin") {
        toast.error("Esta conta não é do administrador.")
        return
      }
      setState(() => result.state)
      router.push("/dashboard")
    } catch {
      toast.error("Não foi possível entrar agora.")
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={entrar}>
      <label className="block text-[12px] font-medium text-slate-600">
        E-mail
        <input
          className={`${controlClass} mt-1`}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="username"
          type="email"
          required
        />
      </label>
      <label className="mt-3 block text-[12px] font-medium text-slate-600">
        Senha
        <input
          className={`${controlClass} mt-1`}
          value={senha}
          onChange={(event) => setSenha(event.target.value)}
          autoComplete="current-password"
          type="password"
          required
        />
      </label>
      <button
        type="submit"
        disabled={!ready || enviando}
        className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-xl border border-card-line bg-[#2f6bff] text-sm font-semibold text-white hover:bg-[#2458d6] disabled:opacity-60"
      >
        Entrar
      </button>
    </form>
  )
}

function currentRole(state: { users: { email: string; role: string }[]; sessionEmail: string | null }) {
  return state.users.find((user) => user.email === state.sessionEmail)?.role
}
