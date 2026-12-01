"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import {
  Building2,
  ChevronDown,
  CreditCard,
  FileCheck2,
  FileText,
  CircleHelp,
  House,
  LayoutGrid,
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
import { currentUser, empresaEmFoco } from "@/lib/domain"
import { EMISSOR_CERTIFICADO_URL } from "@/lib/nfse-nacional"
import { formatCnpj } from "@/lib/format"
import { useStore } from "@/lib/store"
import { cn } from "cn"

type Item = { href: string; label: string; icon: typeof House }
type Group = { id: string; label: string; icon: typeof House; href?: string; items: Item[] }

const adminMenu: Group[] = [
  { id: "inicio", label: "Início", icon: House, items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutGrid }] },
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
  { id: "inicio", label: "Início", icon: House, items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutGrid }] },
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
  role: "admin" | "cliente"
  pathname: string
  onNavigate?: () => void
  onSair?: () => void
}) {
  const groups = role === "admin" ? adminMenu : clienteMenu
  const [open, setOpen] = useState<string[]>(groups.map((group) => group.id))
  return (
    <div className="flex h-full w-[240px] flex-col bg-white">
      <div className="flex items-center gap-2.5 px-4 pb-3 pt-4">
        <img src="/logo-mark.png" alt="" className="size-9 shrink-0 object-contain" />
        <div className="leading-tight">
          <div className="font-heading text-[14px] font-extrabold tracking-tight text-slate-950">FISCALPROBR</div>
          <div className="text-[8px] font-semibold uppercase tracking-[0.16em] text-slate-400">Emissor de NFS-e</div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto px-2.5 pb-4">
        {groups.map((group) => {
          const Icon = group.icon
          const expanded = open.includes(group.id)
          if (group.href) {
            const on = pathname === group.href || pathname.startsWith(`${group.href}/`)
            return (
              <Link
                key={group.id}
                href={group.href}
                onClick={onNavigate}
                className={cn(
                  "mb-0.5 flex w-full items-center gap-2.5 rounded-lg border border-card-line px-2.5 py-2 text-[13px] font-semibold",
                  on ? "bg-[#e8f1ff] text-[#2f6bff]" : "text-slate-800 hover:bg-slate-50",
                )}
              >
                <Icon className={cn("size-4", on ? "text-[#2f6bff]" : "text-slate-500")} />
                <span className="flex-1 text-left">{group.label}</span>
              </Link>
            )
          }
          return (
            <div key={group.id} className="mb-0.5">
              <button
                type="button"
                onClick={() => setOpen((current) => (current.includes(group.id) ? current.filter((id) => id !== group.id) : [...current, group.id]))}
                className="flex w-full items-center gap-2.5 rounded-lg border border-card-line px-2.5 py-2 text-[13px] font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Icon className="size-4 text-slate-500" />
                <span className="flex-1 text-left">{group.label}</span>
                <ChevronDown className={cn("size-3.5 text-slate-400 transition", expanded && "rotate-180")} />
              </button>
              {expanded && (
                <div className="space-y-0.5 pb-1 pl-3">
                  {group.items.map((item) => {
                    const ItemIcon = item.icon
                    const on = pathname === item.href || pathname.startsWith(`${item.href}/`)
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onNavigate}
                        className={cn(
                          "flex items-center gap-2 rounded-lg border border-card-line px-2.5 py-1.5 text-[13px]",
                          on ? "bg-[#e8f1ff] font-semibold text-[#2f6bff]" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800",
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
      {role === "cliente" && (
        <button
          type="button"
          onClick={onSair}
          className="m-3 flex items-center gap-2 rounded-lg border border-card-line px-2.5 py-2 text-[13px] font-medium text-slate-600 hover:bg-slate-50"
        >
          <LogOut className="size-4" />
          Sair
        </button>
      )}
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
  const ativas = state.clientes.filter((item) => !item.arquivado)
  const carteira = `${ativas.length} empresas na carteira`

  useEffect(() => {
    if (ready && !user) router.replace("/login")
  }, [ready, user, router])

  if (!ready || !user) {
    return <div className="grid min-h-screen place-items-center bg-[#f4f6fb] text-sm text-slate-500">Abrindo o painel...</div>
  }

  const role = user.role === "admin" ? "admin" : "cliente"

  function sair() {
    setState((current) => ({ ...current, sessionEmail: null }))
    router.push("/login")
  }

  return (
    <div className="min-h-screen bg-[#f4f6fb] text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-30 hidden border-r-2 border-[#3b82f6] bg-white lg:block">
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
      <div className="lg:pl-[240px]">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" className="lg:hidden" onClick={() => setMobile(true)} aria-label="Abrir menu">
              <Menu />
            </Button>
            {role === "admin" ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setEmpresasOpen((value) => !value)}
                  className="flex h-11 items-center gap-2 rounded-full border border-card-line bg-white px-2 pr-3 text-left"
                >
                  <span className="flex size-8 items-center justify-center rounded-full bg-[#e8f1ff] text-[#2f6bff]">
                    <Building2 className="size-4" />
                  </span>
                  <span className="leading-tight">
                    <span className="block text-[13px] font-semibold text-slate-900">{empresa?.razao_social || "Todas as empresas"}</span>
                    <span className="block text-[10px] text-slate-400">{empresa ? empresa.cidade : carteira}</span>
                  </span>
                  <ChevronDown className="size-3.5 text-slate-400" />
                </button>
                {empresasOpen && (
                  <div className="absolute left-0 z-30 mt-1 w-64 rounded-xl border border-card-line bg-white p-1 shadow-lg">
                    <button
                      type="button"
                      className="block w-full rounded-lg border border-card-line px-3 py-2 text-left text-[13px] hover:bg-slate-50"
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
                        className="block w-full rounded-lg border border-card-line px-3 py-2 text-left text-[13px] hover:bg-slate-50"
                        onClick={() => {
                          setState((current) => ({ ...current, empresaId: item.id }))
                          setEmpresasOpen(false)
                        }}
                      >
                        {item.razao_social}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-11 items-center gap-2 rounded-full border border-card-line bg-white px-2 pr-3">
                <span className="flex size-8 items-center justify-center rounded-full bg-[#e8f1ff] text-[#2f6bff]">
                  <Building2 className="size-4" />
                </span>
                <span className="leading-tight">
                  <span className="block text-[13px] font-semibold">{empresa?.nome_fantasia || empresa?.razao_social || "Empresa não vinculada"}</span>
                  <span className="block text-[10px] text-slate-400">{empresa ? formatCnpj(empresa.cnpj) : "fale com o escritório"}</span>
                </span>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {role === "admin" && (
              <button
                type="button"
                onClick={() => setNovaEmpresa(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-card-line bg-white px-3 text-[13px] font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Building2 className="size-3.5" />
                Cadastrar empresa
              </button>
            )}
            <Link
              href="/emitir-nfse"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-card-line bg-[#2f6bff] px-3 text-[13px] font-semibold text-white hover:bg-[#2458d6]"
            >
              <Plus className="size-3.5" />
              Nova NFS-e
            </Link>
            <a
              href={EMISSOR_CERTIFICADO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-2 rounded-full border border-card-line bg-white px-3 text-[13px] font-semibold text-slate-800 hover:bg-slate-50"
            >
              <span className="size-2 rounded-full bg-emerald-500" />
              Emissor Nacional
            </a>
            <button
              type="button"
              aria-label="Atualizar"
              onClick={() => toast.success("Painel atualizado.")}
              className="inline-flex size-9 items-center justify-center rounded-full border border-card-line bg-white text-slate-600 hover:bg-slate-50"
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
              className="hidden size-9 items-center justify-center rounded-full border border-card-line bg-white text-slate-600 hover:bg-slate-50 sm:inline-flex"
            >
              <Maximize2 className="size-4" />
            </button>
            <div className="relative">
              <button
                type="button"
                aria-label="Conta"
                onClick={() => setContaOpen((value) => !value)}
                className="inline-flex size-9 items-center justify-center rounded-full border border-card-line bg-[#2f6bff] text-[12px] font-bold text-white"
              >
                {initials(user.nome)}
              </button>
              {contaOpen && (
                <div className="absolute right-0 z-30 mt-1 w-52 rounded-xl border border-card-line bg-white p-1 shadow-lg">
                  <div className="px-3 py-2">
                    <div className="text-[13px] font-semibold">{user.nome}</div>
                    <div className="text-[11px] text-slate-400">{user.role === "admin" ? "Administrador contador" : "Cliente"}</div>
                  </div>
                  <button type="button" className="flex w-full items-center gap-2 rounded-lg border border-card-line px-3 py-2 text-left text-[13px] hover:bg-slate-50" onClick={sair}>
                    <LogOut className="size-3.5" /> Sair
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="p-4 md:p-6">
          {pathname !== "/dashboard" && (
            <div className="mb-4">
              <h1 className="font-heading text-2xl font-bold tracking-tight">{title}</h1>
              <p className="text-[13px] text-slate-500">{subtitle}</p>
            </div>
          )}
          {children}
        </main>
      </div>
      {role === "admin" && <NovaEmpresa open={novaEmpresa} onOpenChange={setNovaEmpresa} />}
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
