"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Building2, Lock, Mail, UserRound } from "lucide-react"
import { toast } from "sonner"
import { abrirSessao, login } from "@/lib/domain"
import { useStore } from "@/lib/store"
import { cn } from "cn"

type Perfil = "cliente" | "admin"

export default function LoginPage() {
  const { ready, state, setState } = useStore()
  const router = useRouter()
  const [perfil, setPerfil] = useState<Perfil>("cliente")
  const [email, setEmail] = useState("dione2010@gmail.com")
  const [senha, setSenha] = useState("")
  const [enviando, setEnviando] = useState(false)
  const cliente = perfil === "cliente"

  useEffect(() => {
    if (window.sessionStorage.getItem("fiscalprobr-acesso") !== "plano") return
    window.sessionStorage.removeItem("fiscalprobr-acesso")
    toast.error("O acesso desta empresa foi cancelado porque o plano venceu.")
  }, [])

  async function entrar(event: React.FormEvent) {
    event.preventDefault()
    setEnviando(true)
    try {
      if (!cliente) {
        const local = state.users.find((user) => user.email.toLowerCase() === email.trim().toLowerCase())
        if (local?.role === "contador") {
          const result = login(state, email, senha)
          if (result.error) {
            toast.error(result.error)
            return
          }
          setState(() => result.state)
          router.push("/dashboard")
          return
        }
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
        if (result.error) {
          toast.error(result.error)
          return
        }
        setState(() => result.state)
        router.push("/dashboard")
        return
      }
      const result = login(state, email, senha)
      if (result.error) {
        toast.error(result.error)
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
    <div className="grid min-h-screen place-items-center bg-[#f5f6f8] px-4 py-10">
      <div className="w-full max-w-[440px] rounded-[28px] border-2 border-[#3b82f6] bg-white px-6 py-8 shadow-[0_10px_40px_-24px_rgba(37,99,235,0.45)] sm:px-8">
        <div className="mx-auto flex size-[72px] items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm">
          <img src="/logo-mark.png" alt="FISCALPROBR" className="size-12 object-contain" />
        </div>
        <h1 className="mt-5 text-center font-heading text-[26px] font-extrabold tracking-tight text-[#121826]">Entrar no FISCALPROBR</h1>
        <p className="mt-1 text-center text-[14px] text-slate-500">Escolha o seu perfil de acesso</p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setPerfil("cliente")}
            className={cn(
              "rounded-xl border px-3 py-3 text-left",
              cliente ? "border-[#2f6bff] bg-[#f3f7ff]" : "border-card-line bg-white",
            )}
          >
            <UserRound className={cn("size-4", cliente ? "text-[#2f6bff]" : "text-slate-400")} />
            <span className="mt-2 block text-[14px] font-bold text-slate-900">Cliente</span>
            <span className="mt-0.5 block text-[12px] leading-snug text-slate-500">Emite e consulta as notas da sua empresa</span>
          </button>
          <button
            type="button"
            onClick={() => setPerfil("admin")}
            className={cn(
              "rounded-xl border px-3 py-3 text-left",
              !cliente ? "border-[#2f6bff] bg-[#f3f7ff]" : "border-card-line bg-white",
            )}
          >
            <Building2 className={cn("size-4", !cliente ? "text-[#2f6bff]" : "text-slate-400")} />
            <span className="mt-2 block text-[14px] font-bold text-slate-900">Administrador</span>
            <span className="mt-0.5 block text-[12px] leading-snug text-slate-500">Gerencia carteira, cobranças e certificados</span>
          </button>
        </div>

        <form onSubmit={entrar} className="mt-5">
          <div className="flex items-center gap-2 rounded-lg bg-[#eef3ff] px-3 py-2 text-[11px] font-bold uppercase tracking-[0.08em] text-[#2f6bff]">
            {cliente ? <UserRound className="size-3.5" /> : <Building2 className="size-3.5" />}
            {cliente ? "Login do cliente" : "Login do administrador"}
          </div>

          <label className="mt-4 block text-[13px] font-medium text-slate-700">
            {cliente ? "E-mail do cliente" : "E-mail do administrador"}
            <span className="mt-1.5 flex h-11 items-center gap-2 rounded-lg border border-slate-200 px-3">
              <Mail className="size-4 text-slate-400" />
              <input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                type="email"
                autoComplete="username"
                className="h-full w-full bg-transparent text-[14px] text-slate-800 outline-none"
              />
            </span>
          </label>

          <div className="mt-3">
            <div className="flex items-center justify-between text-[13px]">
              <span className="font-medium text-slate-700">Senha</span>
              <Link href="/esqueci-senha" className="text-[12.5px] font-medium text-[#2f6bff]">
                Esqueci minha senha
              </Link>
            </div>
            <span className="mt-1.5 flex h-11 items-center gap-2 rounded-lg border border-slate-200 px-3">
              <Lock className="size-4 text-slate-400" />
              <input
                value={senha}
                onChange={(event) => setSenha(event.target.value)}
                type="password"
                autoComplete="current-password"
                className="h-full w-full bg-transparent text-[14px] text-slate-800 outline-none"
              />
            </span>
          </div>

          <button
            type="submit"
            disabled={!ready || enviando}
            className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-lg border border-card-line bg-[#2f6bff] text-[14.5px] font-semibold text-white hover:bg-[#2458d6] disabled:opacity-60"
          >
            {cliente ? "Entrar como cliente" : "Entrar como administrador"}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3 text-[11px] font-semibold tracking-[0.14em] text-slate-400">
          <span className="h-px flex-1 bg-slate-200" />
          OU
          <span className="h-px flex-1 bg-slate-200" />
        </div>

        <button
          type="button"
          onClick={() => toast.message("O acesso com Google não está disponível nesta cópia.")}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-card-line bg-white text-[14px] font-semibold text-slate-800 hover:bg-slate-50"
        >
          <GoogleMark />
          Continuar com Google
        </button>

        <p className="mt-4 rounded-xl bg-[#f7f8fa] px-3 py-3 text-center text-[12px] leading-relaxed text-slate-500">
          As contas de cliente e de contador são criadas no painel do administrador. Use o e-mail e a senha que o escritório enviou.
        </p>
      </div>
    </div>
  )
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.4 14.4A7.2 7.2 0 0 1 5 12c0-.8.1-1.6.4-2.4V6.5H1.4A12 12 0 0 0 0 12c0 1.9.5 3.8 1.4 5.5l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4C17.9 1.1 15.2 0 12 0A12 12 0 0 0 1.4 6.5l4 3.1C6.3 6.8 8.9 4.8 12 4.8Z" />
    </svg>
  )
}
