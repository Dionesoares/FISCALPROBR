"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import {
  Bell,
  Building2,
  ChevronDown,
  CreditCard,
  FileCheck2,
  FileText,
  CircleHelp,
  House,
  LogOut,
  Maximize2,
  Menu,
  Plus,
  RefreshCw,
  Settings,
  Users,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { NovaEmpresa } from "@/components/nova-empresa"
import { acessoBloqueado, clientesDoEscritorio, currentUser, empresaEmFoco, ehEscritorio } from "@/lib/domain"
import { formatCnpj } from "@/lib/format"
import { useStore } from "@/lib/store"
import { cn } from "cn"

type Item = { href: string; label: string; icon: typeof House }
type Group = { id: string; label: string; icon: typeof House; href?: string; items: Item[] }

const adminMenu: Group[] = [
  { id: "inicio", label: "Início", icon: House, href: "/dashboard", items: [] },
  {
    id: "nfse",
    label: "NFS-e",
    icon: FileText,
    items: [
      { href: "/emitir-nfse", label: "Emitir NFS-e", icon: FileText },
      { href: "/notas-emitidas", label: "Notas emitidas", icon: FileCheck2 },
    ],
  },
  {
    id: "planos",
    label: "Planos e cobranças",
    icon: CreditCard,
    href: "/planos",
    items: [],
  },
  {
    id: "notificacoes",
    label: "Notificações",
    icon: Bell,
    href: "/notificacoes",
    items: [],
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

const clienteMenu: Group[] = [
  { id: "inicio", label: "Início", icon: House, href: "/dashboard", items: [] },
  {
    id: "nfse",
    label: "NFS-e",
    icon: FileText,
    items: [{ href: "/emitir-nfse", label: "Emitir NFS-e", icon: FileText }],
  },
  {
    id: "empresas",
    label: "Empresas",
    icon: Building2,
    items: [
      { href: "/clientes", label: "Minha empresa", icon: Users },
      { href: "/configuracoes", label: "Configurações", icon: Settings },
    ],
  },
]

const titles: Record<string, [string, string]> = {
  "/dashboard": ["Início", "Acompanhe as notas emitidas por todas as empresas."],
  "/emitir-nfse": ["Emitir NFS-e", "Nota fiscal de serviço pelo emissor nacional"],
  "/notas-emitidas": ["Notas emitidas", "Transmissão, cancelamento, PDF e XML das NFS-e"],
  "/vendas": ["Vendas", "Vendas registradas no mês"],
  "/produtos": ["Produtos", "Seus preços e produtos por cliente"],
  "/planos": ["Planos e cobranças", "Valores, vencimentos e links de pagamento"],
  "/notificacoes": ["Notificações", "Contatos que chegaram pelos links de pagamento"],
  "/rtc": ["Calculadora RTC", "IBS, CBS e transição da reforma tributária"],
  "/creditos-tributarios": ["Central de créditos", "Restituição e compensação de créditos tributários"],
  "/clientes": ["Clientes", "Certificado e notas do mês"],
  "/configuracoes": ["Configurações", "Empresa, certificado e avisos"],
}

function titleFor(path: string) {
  const exact = titles[path]
  if (exact) return exact
  const found = Object.entries(titles).find(([href]) => href !== "/" && path.startsWith(href))
  return found?.[1] || ["Painel", ""]
}

function initials(nome: string) {
  const parts = nome.trim().split(/\s+/).filter(Boolean)
  if (parts.length < 2) {
    const word = parts[0] || "FP"
    return word.slice(0, 2).replace(/^./, (letter) => letter.toUpperCase())
  }
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

function Nav({
  role,
  pathname,
  onNavigate,
  onSair,
}: {
  role: "admin" | "contador" | "cliente"
  pathname: string
  onNavigate?: () => void
  onSair?: () => void
}) {
  const groups = role === "cliente" ? clienteMenu : role === "admin" ? adminMenu : adminMenu.filter((group) => group.id !== "notificacoes")
  const atual = groups.find((group) => group.items.some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`)))?.id
  const [open, setOpen] = useState<string[]>(atual ? [atual] : [])
  const itemClass = (on: boolean) => cn(
    "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[14px]",
    on ? "bg-[#eef3ff] font-medium text-[#2f6bff]" : "text-slate-600 hover:bg-slate-50",
  )
  return (
    <div className="flex h-full w-[220px] flex-col bg-white">
      <div className="px-5 pb-4 pt-5">
        <img src="/logo-mark.png" alt="FISCALPROBR" className="size-10 object-contain" />
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3">
        {groups.map((group) => {
          const Icon = group.icon
          const expanded = open.includes(group.id)
          if (group.href) {
            const on = pathname === group.href || pathname.startsWith(`${group.href}/`)
            return (
              <Link key={group.id} href={group.href} onClick={onNavigate} className={itemClass(on)}>
                <Icon className="size-4" />
                <span className="truncate">{group.label}</span>
              </Link>
            )
          }
          return (
            <div key={group.id}>
              <button
                type="button"
                onClick={() => setOpen((current) => (current.includes(group.id) ? current.filter((id) => id !== group.id) : [...current, group.id]))}
                className={itemClass(false)}
              >
                <Icon className="size-4" />
                <span className="flex-1 truncate">{group.label}</span>
                <ChevronDown className={cn("size-3.5 text-slate-400 transition", expanded && "rotate-180")} />
              </button>
              {expanded && (
                <div className="space-y-0.5 pb-1">
                  {group.items.map((item) => {
                    const ItemIcon = item.icon
                    const on = pathname === item.href || pathname.startsWith(`${item.href}/`)
                    return (
                      <Link key={item.href} href={item.href} onClick={onNavigate} className={cn(itemClass(on), "pl-10 text-[13px]")}>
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
      <button
        type="button"
        onClick={onSair}
        className="m-3 flex items-center gap-2 rounded-lg px-3 py-2 text-[14px] text-slate-500 hover:bg-slate-50"
      >
        <LogOut className="size-4" />
        Sair
      </button>
    </div>
  )
}

export function Shell({ children }: { children: React.ReactNode }) {
  const { ready, state, setState } = useStore()
  const router = useRouter()
  const pathname = usePathname()
  const [mobile, setMobile] = useState(false)
  const [empresasOpen, setEmpresasOpen] = useState(false)
  const [contaOpen, setContaOpen] = useState(false)
  const [novaEmpresa, setNovaEmpresa] = useState(false)
  const [ajuda, setAjuda] = useState(false)
  const user = currentUser(state)
  const empresa = empresaEmFoco(state)
  const [title, subtitle] = titleFor(pathname)
  const ativas = clientesDoEscritorio(state).filter((item) => !item.arquivado)
  const carteira = `${ativas.length} empresas na carteira`

  useEffect(() => {
    if (!ready) return
    if (user?.role === "cliente") {
      const cliente = state.clientes.find((item) => item.id === user.clienteId) || state.clientes.find((item) => item.email === user.email)
      if (cliente && acessoBloqueado(state, cliente)) {
        window.sessionStorage.setItem("fiscalprobr-acesso", "plano")
        setState((current) => ({ ...current, sessionEmail: null }))
        router.replace("/login")
        return
      }
    }
    if (!user && pathname !== "/login") router.replace("/login")
  }, [ready, user, router, state, setState, pathname])

  if (!ready || !user) {
    return <div className="grid min-h-screen place-items-center bg-[#f4f6fb] text-sm text-slate-500">Abrindo o painel...</div>
  }

  const role = user.role
  const escritorio = ehEscritorio(user)

  function sair() {
    setState((current) => ({ ...current, sessionEmail: null }))
    router.push("/login")
  }

  return (
    <div className="min-h-screen bg-[#f4f6fb] text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-30 hidden border-r border-slate-200 bg-white lg:block">
        <Nav role={role} pathname={pathname} onSair={sair} />
      </aside>
      <Sheet open={mobile} onOpenChange={setMobile}>
        <SheetContent side="left" className="w-[260px] bg-white p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Menu</SheetTitle>
          </SheetHeader>
          <Nav role={role} pathname={pathname} onNavigate={() => setMobile(false)} onSair={sair} />
        </SheetContent>
      </Sheet>
      <div className="lg:pl-[220px]">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 bg-[#f4f6fb] px-4 py-4 md:px-6">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <Button variant="outline" size="icon" className="border-slate-200 bg-white lg:hidden" onClick={() => setMobile(true)} aria-label="Abrir menu">
              <Menu />
            </Button>
            {escritorio ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setEmpresasOpen((value) => !value)}
                  className="flex h-11 max-w-[280px] items-center gap-2 rounded-full border border-slate-200 bg-white px-2 pr-3 text-left shadow-sm"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#eef3ff] text-[#2f6bff]">
                    <Building2 className="size-4" />
                  </span>
                  <span className="min-w-0 leading-tight">
                    <span className="block truncate text-[13px] font-semibold text-slate-900">{empresa?.razao_social || "Todas as empresas"}</span>
                    <span className="block truncate text-[10px] text-slate-400">{empresa ? formatCnpj(empresa.cnpj) : carteira}</span>
                  </span>
                  <ChevronDown className="size-3.5 shrink-0 text-slate-400" />
                </button>
                {empresasOpen && (
                  <div className="absolute left-0 z-30 mt-1 w-72 rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                    <button
                      type="button"
                      className="block w-full rounded-lg px-3 py-2 text-left text-[13px] hover:bg-slate-50"
                      onClick={() => {
                        setState((current) => ({ ...current, empresaId: "" }))
                        setEmpresasOpen(false)
                      }}
                    >
                      Todas as empresas
                    </button>
                    {ativas.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="block w-full rounded-lg px-3 py-2 text-left text-[13px] hover:bg-slate-50"
                        onClick={() => {
                          setState((current) => ({ ...current, empresaId: item.id }))
                          setEmpresasOpen(false)
                        }}
                      >
                        <span className="block truncate font-medium">{item.razao_social}</span>
                        <span className="block text-[11px] text-slate-400">{formatCnpj(item.cnpj)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-11 max-w-[280px] items-center gap-2 rounded-full border border-slate-200 bg-white px-2 pr-3 shadow-sm">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#eef3ff] text-[#2f6bff]">
                  <Building2 className="size-4" />
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-[13px] font-semibold">{empresa?.nome_fantasia || empresa?.razao_social || "Empresa não vinculada"}</span>
                  <span className="block truncate text-[10px] text-slate-400">{empresa ? formatCnpj(empresa.cnpj) : "fale com o escritório"}</span>
                </span>
              </div>
            )}
            {escritorio && (
              <button
                type="button"
                onClick={() => setNovaEmpresa(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
              >
                <Building2 className="size-3.5" />
                Cadastrar empresa
              </button>
            )}
            <Link
              href="/emitir-nfse"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#2f6bff] px-3.5 text-[13px] font-semibold text-white hover:bg-[#2458d6]"
            >
              <Plus className="size-3.5" />
              Nova NFS-e
            </Link>
            <span className="inline-flex h-9 items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 text-[13px] font-medium text-emerald-600">
              <span className="size-2 rounded-full bg-emerald-500" />
              Emissão online
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Atualizar"
              onClick={() => toast.success("Painel atualizado.")}
              className="inline-flex size-9 items-center justify-center rounded-full text-slate-500 hover:bg-white"
            >
              <RefreshCw className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Tela cheia"
              onClick={() => {
                if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => undefined)
                else document.exitFullscreen().catch(() => undefined)
              }}
              className="hidden size-9 items-center justify-center rounded-full text-slate-500 hover:bg-white sm:inline-flex"
            >
              <Maximize2 className="size-4" />
            </button>
            <div className="relative">
              <button
                type="button"
                aria-label="Conta"
                onClick={() => setContaOpen((value) => !value)}
                className="inline-flex size-9 items-center justify-center rounded-full bg-[#2f6bff] text-[12px] font-bold text-white"
              >
                {initials(user.nome)}
              </button>
              {contaOpen && (
                <div className="absolute right-0 z-30 mt-1 w-52 rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                  <div className="px-3 py-2">
                    <div className="text-[13px] font-semibold">{user.nome}</div>
                    <div className="text-[11px] text-slate-400">{user.role === "admin" ? "Administrador" : user.role === "contador" ? "Contador" : "Cliente"}</div>
                  </div>
                  <button type="button" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] hover:bg-slate-50" onClick={sair}>
                    <LogOut className="size-3.5" /> Sair
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="px-4 pb-8 md:px-6">
          {pathname !== "/dashboard" && (
            <div className="mb-4">
              <h1 className="font-heading text-2xl font-bold tracking-tight">{title}</h1>
              <p className="text-[13px] text-slate-500">{subtitle}</p>
            </div>
          )}
          {children}
        </main>
      </div>
      {escritorio && <NovaEmpresa open={novaEmpresa} onOpenChange={setNovaEmpresa} />}
      {role === "cliente" && (
        <>
          <button
            type="button"
            aria-label="Ajuda"
            onClick={() => setAjuda(true)}
            className="fixed bottom-5 right-5 z-40 inline-flex size-12 items-center justify-center rounded-full border border-card-line bg-[#2f6bff] text-white shadow-lg hover:bg-[#2458d6]"
          >
            <CircleHelp className="size-6" />
          </button>
          {ajuda && (
            <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/30 p-4" onClick={() => setAjuda(false)}>
              <div className="w-full max-w-sm rounded-2xl border border-card-line bg-white p-5 shadow-xl" onClick={(event) => event.stopPropagation()}>
                <h2 className="font-heading text-lg font-bold">Ajuda</h2>
                <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500">
                  Neste painel você acompanha as NFS-e da sua empresa, emite uma nota nova e consulta o certificado em Minha empresa.
                </p>
                <button type="button" className="mt-4 h-10 rounded-full border border-card-line bg-[#2f6bff] px-4 text-sm font-semibold text-white" onClick={() => setAjuda(false)}>
                  Fechar
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
