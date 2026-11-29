"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { useEffect, useState } from "react"
import {
  Building2,
  Calculator,
  ChevronDown,
  CreditCard,
  FileCheck2,
  FileText,
  House,
  ListChecks,
  LogOut,
  Menu,
  Moon,
  Package,
  RotateCcw,
  Settings,
  Sun,
  Users,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { currentUser, empresaEmFoco } from "@/lib/domain"
import { formatCnpj } from "@/lib/format"
import { useStore } from "@/lib/store"
import { cn } from "cn"

type Item = { href: string; label: string; icon: typeof House }
type Group = { id: string; label: string; icon: typeof House; items: Item[] }

const inicio: Group = {
  id: "inicio",
  label: "Início",
  icon: House,
  items: [{ href: "/dashboard", label: "Dashboard", icon: House }],
}
const nfseAdmin: Group = {
  id: "nfse",
  label: "NFS-e",
  icon: FileText,
  items: [
    { href: "/emitir-nfse", label: "Emitir NFS-e", icon: FileText },
    { href: "/notas-emitidas", label: "Notas emitidas", icon: FileCheck2 },
  ],
}
const nfseCliente: Group = nfseAdmin

function menu(role: "admin" | "cliente"): Group[] {
  if (role === "admin") {
    return [
      inicio,
      nfseAdmin,
      {
        id: "rotinas",
        label: "Rotinas",
        icon: ListChecks,
        items: [
          { href: "/vendas", label: "Vendas", icon: FileText },
          { href: "/produtos", label: "Produtos", icon: Package },
          { href: "/planos", label: "Planos e cobranças", icon: CreditCard },
          { href: "/rtc", label: "Calculadora RTC", icon: Calculator },
          { href: "/creditos-tributarios", label: "Central de créditos", icon: FileCheck2 },
        ],
      },
      {
        id: "empresas",
        label: "Empresas",
        icon: Building2,
        items: [
          { href: "/clientes", label: "Clientes", icon: Users },
          { href: "/configuracoes", label: "Configurações", icon: Settings },
        ],
      },
    ]
  }
  return [
    inicio,
    nfseCliente,
    {
      id: "rotinas",
      label: "Rotinas",
      icon: ListChecks,
      items: [
        { href: "/vendas", label: "Vendas", icon: FileText },
        { href: "/rtc", label: "Calculadora RTC", icon: Calculator },
      ],
    },
    {
      id: "empresas",
      label: "Empresas",
      icon: Building2,
      items: [
        { href: "/clientes", label: "Minha empresa", icon: Building2 },
        { href: "/configuracoes", label: "Configurações", icon: Settings },
      ],
    },
  ]
}

const titles: Record<string, [string, string]> = {
  "/dashboard": ["Início", "Acompanhe as notas emitidas e recebidas"],
  "/emitir-nfse": ["Emitir NFS-e", "Nota fiscal de serviço pelo emissor nacional"],
  "/notas-emitidas": ["Notas emitidas", "Transmissão, cancelamento, PDF e XML das NFS-e"],
  "/vendas": ["Vendas", "Vendas registradas no mês"],
  "/produtos": ["Produtos", "Seus preços e produtos por cliente"],
  "/planos": ["Planos e cobranças", "Valores, vencimentos e links de pagamento"],
  "/rtc": ["Calculadora RTC", "IBS, CBS e transição da reforma tributária"],
  "/creditos-tributarios": ["Central de créditos", "Restituição e compensação de créditos tributários"],
  "/clientes": ["Clientes", "Certificado e notas do mês"],
  "/configuracoes": ["Configurações", "Empresa, certificado e integrações"],
}

function titleFor(path: string) {
  const exact = titles[path]
  if (exact) return exact
  const found = Object.entries(titles).find(([href]) => href !== "/" && path.startsWith(href))
  return found?.[1] || ["Painel", ""]
}

function Nav({
  role,
  pathname,
  onNavigate,
}: {
  role: "admin" | "cliente"
  pathname: string
  onNavigate?: () => void
}) {
  const groups = menu(role)
  const openByDefault = groups.filter((group) => group.items.some((item) => pathname.startsWith(item.href))).map((group) => group.id)
  const [open, setOpen] = useState<string[]>(openByDefault)
  return (
    <div className="flex h-full w-[248px] flex-col bg-card">
      <div className="flex items-center gap-2.5 px-4 pb-4 pt-5">
        <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-[11px] font-extrabold text-primary-foreground">
          FP
        </span>
        <div className="leading-tight">
          <div className="font-heading text-[14.5px] font-extrabold tracking-tight">FISCALPROBR</div>
          <div className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Emissor de NFS-e</div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto px-2.5 pb-4">
        {groups.map((group) => {
          const Icon = group.icon
          const expanded = open.includes(group.id)
          const active = group.items.some((item) => pathname.startsWith(item.href))
          return (
            <div key={group.id} className="mb-1">
              <button
                type="button"
                onClick={() => setOpen((current) => (current.includes(group.id) ? current.filter((id) => id !== group.id) : [...current, group.id]))}
                className={cn("flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-semibold", active ? "text-primary" : "text-foreground/75 hover:bg-muted")}
              >
                <Icon className="size-4" />
                <span className="flex-1 text-left">{group.label}</span>
                <ChevronDown className={cn("size-3.5 text-muted-foreground transition", expanded && "rotate-180")} />
              </button>
              {expanded && (
                <div className="mt-0.5 space-y-0.5 pl-3">
                  {group.items.map((item) => {
                    const ItemIcon = item.icon
                    const on = pathname === item.href || pathname.startsWith(`${item.href}/`)
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onNavigate}
                        className={cn(
                          "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12.5px]",
                          on ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                      >
                        <ItemIcon className="size-3.5" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </nav>
    </div>
  )
}

export function Shell({ children }: { children: React.ReactNode }) {
  const { ready, state, setState, reset } = useStore()
  const router = useRouter()
  const pathname = usePathname()
  const { theme, setTheme } = useTheme()
  const [mobile, setMobile] = useState(false)
  const user = currentUser(state)
  const empresa = empresaEmFoco(state)
  const [title, subtitle] = titleFor(pathname)

  useEffect(() => {
    if (ready && !user) router.replace("/login")
  }, [ready, user, router])

  if (!ready || !user) {
    return <div className="grid min-h-screen place-items-center text-sm text-muted-foreground">Abrindo o painel...</div>
  }

  const role = user.role === "admin" ? "admin" : "cliente"

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden border-r border-border lg:block">
        <Nav role={role} pathname={pathname} />
        <div className="absolute bottom-0 w-[248px] border-t border-border bg-card p-2.5">
          <button
            type="button"
            onClick={() => {
              setState((current) => ({ ...current, sessionEmail: null }))
              router.push("/login")
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-muted-foreground hover:bg-muted"
          >
            <LogOut className="size-4" /> Sair
          </button>
        </div>
      </aside>
      <Sheet open={mobile} onOpenChange={setMobile}>
        <SheetContent side="left" className="w-[260px] p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Menu</SheetTitle>
          </SheetHeader>
          <Nav role={role} pathname={pathname} onNavigate={() => setMobile(false)} />
        </SheetContent>
      </Sheet>
      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex flex-wrap items-center gap-3 border-b border-border bg-background/90 px-4 py-3 backdrop-blur">
          <Button variant="outline" size="icon" className="lg:hidden" onClick={() => setMobile(true)} aria-label="Abrir menu">
            <Menu />
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="font-heading text-[15px] font-bold">{title}</h1>
            <p className="truncate text-[11px] text-muted-foreground">{subtitle}</p>
          </div>
          {role === "admin" ? (
            <label className="min-w-[220px] text-[11px] font-semibold text-muted-foreground">
              Empresa em foco
              <select
                value={state.empresaId}
                onChange={(event) => setState((current) => ({ ...current, empresaId: event.target.value }))}
                className="mt-1 h-9 w-full rounded-lg border border-border bg-card px-2 text-[12.5px] font-medium text-foreground"
              >
                <option value="">Todas as empresas ({state.clientes.filter((item) => !item.arquivado).length})</option>
                {state.clientes
                  .filter((item) => !item.arquivado)
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.razao_social}
                    </option>
                  ))}
              </select>
            </label>
          ) : (
            <div className="rounded-xl border border-border bg-card px-3 py-1.5 text-[12px]">
              <div className="font-semibold">{empresa?.razao_social || "Empresa não vinculada"}</div>
              <div className="text-[10.5px] text-muted-foreground">{empresa ? formatCnpj(empresa.cnpj) : "fale com o seu escritório"}</div>
            </div>
          )}
          <Button variant="outline" size="icon" aria-label="Alternar tema" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            {theme === "dark" ? <Sun /> : <Moon />}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              reset()
              toast.success("Demonstração restaurada.")
              router.push("/login")
            }}
          >
            <RotateCcw /> Restaurar
          </Button>
        </header>
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-[12px] text-amber-950 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
          Cópia local do FISCALPROBR. A transmissão simula a autorização e não envia a DPS ao ambiente nacional, ao SERPRO nem à Alterdata.
        </div>
        <main className="mx-auto max-w-6xl p-4 md:p-6">{children}</main>
      </div>
    </div>
  )
}
