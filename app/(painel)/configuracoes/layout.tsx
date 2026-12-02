"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { clientesDoEscritorio, currentUser, ehEscritorio } from "@/lib/domain"
import { useStore } from "@/lib/store"
import { cn } from "cn"

const links = [
  ["/configuracoes", "Empresa e certificado"],
  ["/configuracoes/email-whatsapp", "E-mail e WhatsApp"],
  ["/configuracoes/notificacao", "Notificação"],
  ["/configuracoes/plano", "Plano"],
]

export default function ConfigLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { state, setState } = useStore()
  const escritorio = ehEscritorio(currentUser(state))
  const carteira = clientesDoEscritorio(state)
  return (
    <div className="space-y-4">
      {escritorio && (
        <label className="block max-w-md text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
          Empresa (cliente)
          <select className="mt-1 h-10 w-full rounded-lg border border-input bg-card px-3 text-[13px] font-medium normal-case" value={state.empresaId} onChange={(event) => setState((current) => ({ ...current, empresaId: event.target.value }))}>
            {carteira.map((cliente) => <option key={cliente.id} value={cliente.id}>{cliente.razao_social}</option>)}
          </select>
        </label>
      )}
      <nav className="flex flex-wrap gap-1 rounded-xl bg-muted/70 p-1.5">
        {links.map(([href, label]) => (
          <Link key={href} href={href} className={cn("rounded-lg border border-card-line px-3 py-1.5 text-[12px] font-medium", pathname === href ? "bg-card text-primary shadow-sm" : "text-muted-foreground")}>{label}</Link>
        ))}
      </nav>
      {children}
    </div>
  )
}
