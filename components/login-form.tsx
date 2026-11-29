"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { Building2, UserRound } from "lucide-react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { controlClass } from "@/components/bits"
import { currentUser, login } from "@/lib/domain"
import { useStore } from "@/lib/store"
import { cn } from "cn"

type Perfil = "admin" | "cliente"

const demonstracao: Record<Perfil, { email: string; senha: string }> = {
  admin: { email: "marina@escritorio.demo", senha: "escritorio" },
  cliente: { email: "joao@padaria.demo", senha: "cliente" },
}

export function LoginForm({ onDone }: { onDone?: () => void }) {
  const { ready, state, setState } = useStore()
  const router = useRouter()
  const [perfil, setPerfil] = useState<Perfil>("admin")
  const [email, setEmail] = useState("")
  const [senha, setSenha] = useState("")

  function entrar(nextEmail: string, nextSenha: string, nextPerfil = perfil) {
    const result = login(state, nextEmail, nextSenha)
    if (result.error) {
      toast.error(result.error)
      return
    }
    const user = currentUser(result.state)
    if (nextPerfil === "admin" && user?.role !== "admin") {
      toast.error("Esta conta não é de administrador contador.")
      return
    }
    if (nextPerfil === "cliente" && user?.role !== "cliente") {
      toast.error("Esta conta não é de cliente.")
      return
    }
    setState(() => result.state)
    onDone?.()
    router.push("/dashboard")
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        entrar(email, senha)
      }}
    >
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setPerfil("admin")}
          className={cn(
            "rounded-xl border px-3 py-3 text-left",
            perfil === "admin" ? "border-[#2f6bff] bg-[#eef4ff]" : "border-slate-200 bg-white",
          )}
        >
          <Building2 className={cn("size-4", perfil === "admin" ? "text-[#2f6bff]" : "text-slate-400")} />
          <span className="mt-2 block text-[13px] font-semibold text-slate-900">Administrador contador</span>
          <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">Carteira do escritório</span>
        </button>
        <button
          type="button"
          onClick={() => setPerfil("cliente")}
          className={cn(
            "rounded-xl border px-3 py-3 text-left",
            perfil === "cliente" ? "border-[#2f6bff] bg-[#eef4ff]" : "border-slate-200 bg-white",
          )}
        >
          <UserRound className={cn("size-4", perfil === "cliente" ? "text-[#2f6bff]" : "text-slate-400")} />
          <span className="mt-2 block text-[13px] font-semibold text-slate-900">Cliente</span>
          <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">Acesso da própria empresa</span>
        </button>
      </div>
      <label className="mt-4 block text-[12px] font-medium text-slate-600">
        E-mail
        <input
          className={`${controlClass} mt-1`}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="username"
          type="email"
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
        />
      </label>
      <button
        type="submit"
        disabled={!ready}
        className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#2f6bff] text-sm font-semibold text-white hover:bg-[#2458d6] disabled:opacity-60"
      >
        Entrar
      </button>
      <button
        type="button"
        className="mt-2 inline-flex h-10 w-full items-center justify-center rounded-xl text-[13px] font-semibold text-[#2f6bff] hover:bg-[#eef4ff]"
        onClick={() => entrar(demonstracao[perfil].email, demonstracao[perfil].senha, perfil)}
      >
        {perfil === "admin" ? "Entrar na demonstração do contador" : "Entrar na demonstração do cliente"}
      </button>
    </form>
  )
}

export function LoginDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Entrar no painel</DialogTitle>
        </DialogHeader>
        <p className="text-[13px] text-slate-500">Escolha o acesso do administrador contador ou o acesso do cliente.</p>
        <LoginForm onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

export function EntrarButton({ className, children }: { className?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      <LoginDialog open={open} onOpenChange={setOpen} />
    </>
  )
}
