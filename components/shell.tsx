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
  FileSpreadsheet,
  FileText,
  House,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Sun,
  UserRound,
  Users,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { EmitirPlanilha } from "@/components/emitir-planilha"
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
      { href: "/notas-emitidas", label: "Gestão fiscal", icon: FileCheck2 },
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
    items: [
      { href: "/emitir-nfse", label: "Emitir NFS-e", icon: FileText },
      { href: "/notas-emitidas", label: "Gestão fiscal", icon: FileCheck2 },
    ],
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
  "/notas-emitidas": ["Gestão fiscal", "NFS-e emitidas, com PDF e XML"],
  "/vendas": ["Vendas", "Vendas registradas no mês"],
  "/produtos": ["Produtos", "Seus preços e produtos por cliente"],
  "/planos": ["Planos e cobranças", "Valores, vencimentos e links de pagamento"],
  "/notificacoes": ["Notificações", "Contatos que chegaram pelos links de pagamento"],
  "/rtc": ["Calculadora RTC", "IBS, CBS e transição da reforma tributária"],
  "/creditos-tributarios": ["Central de créditos", "Restituição e compensação de créditos tributários"],
  "/clientes": ["Clientes", "Empresas da carteira, certificado e acesso."],
  "/configuracoes": ["Configurações", "Empresa, certificado e avisos"],
}

function titleFor(path: string) {
  const exact = titles[path]
  if (exact) return exact
  const found = Object.entries(titles).find(([href]) => href !== "/" && path.startsWith(href))
  return found?.[1] || ["Painel", ""]
}

function menusDe(role: "admin" | "contador" | "cliente") {
  const itensAjuste: Item[] = []
  if (role === "admin") {
    itensAjuste.push(
      { href: "/planos", label: "Planos e cobranças", icon: Settings },
      { href: "/notificacoes", label: "Notificações", icon: Settings },
      { href: "/configuracoes", label: "Configurações", icon: Settings },
    )
  } else if (role === "cliente") {
    itensAjuste.push({ href: "/configuracoes", label: "Configurações", icon: Settings })
  }
  const empresas = { ...adminMenu[4], items: adminMenu[4].items.filter((item) => item.href === "/clientes") }
  const principal = [
    adminMenu[0],
    role === "cliente" ? clienteMenu[1] : adminMenu[1],
    ...(role === "cliente" ? [] : [empresas]),
  ]
  const ajustes: Group = { id: "ajustes", label: "Ajustes", icon: Settings, items: itensAjuste }
  return { principal, ajustes }
}

function ativo(pathname: string, group: Group) {
  if (group.href) return pathname === group.href || pathname.startsWith(`${group.href}/`)
  return group.items.some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
}

function Nav({
  role,
  pathname,
  onNavigate,
  onSair,
  compacto,
}: {
  role: "admin" | "contador" | "cliente"
  pathname: string
  onNavigate?: () => void
  onSair?: () => void
  compacto?: boolean
}) {
  const { principal, ajustes } = menusDe(role)
  const [aberto, setAberto] = useState<string | null>(null)
  const icone = (on: boolean) => cn(
    "flex size-11 items-center justify-center rounded-xl",
    on ? "bg-[#e8f0ff] text-[#2f6bff]" : "text-slate-400 hover:bg-slate-50 hover:text-slate-600",
  )
  if (!compacto) {
    return (
      <div className="flex h-full w-[260px] flex-col bg-white">
        <nav className="mt-4 flex-1 space-y-1 px-3">
          {principal.map((group) => {
            const Icon = group.icon
            const on = ativo(pathname, group)
            if (group.href) {
              return (
                <Link key={group.id} href={group.href} onClick={onNavigate} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px]", on ? "bg-[#e8f0ff] font-medium text-[#2f6bff]" : "text-slate-600")}>
                  <Icon className="size-5" />
                  {group.label}
                </Link>
              )
            }
            return (
              <div key={group.id} className="space-y-1">
                <p className="flex items-center gap-3 px-3 py-2 text-[12px] font-semibold uppercase tracking-wide text-slate-400">
                  <Icon className="size-4" />
                  {group.label}
                </p>
                {group.items.map((item) => {
                  const ligado = pathname === item.href || pathname.startsWith(`${item.href}/`)
                  return (
                    <Link key={item.href} href={item.href} onClick={onNavigate} className={cn("block rounded-xl px-11 py-2 text-[14px]", ligado ? "bg-[#e8f0ff] font-medium text-[#2f6bff]" : "text-slate-600")}>
                      {item.label}
                    </Link>
                  )
                })}
              </div>
            )
          })}
        </nav>
        <div className="m-3 space-y-1">
          {ajustes.items.length > 0 && (
            <p className="flex items-center gap-3 px-3 py-2 text-[12px] font-semibold uppercase tracking-wide text-slate-400">
              <Settings className="size-4" />
              Ajustes
            </p>
          )}
          {ajustes.items.map((item) => {
            const ligado = pathname === item.href || pathname.startsWith(`${item.href}/`)
            return (
              <Link key={item.href} href={item.href} onClick={onNavigate} className={cn("block rounded-xl px-11 py-2 text-[14px]", ligado ? "bg-[#e8f0ff] font-medium text-[#2f6bff]" : "text-slate-600")}>
                {item.label}
              </Link>
            )
          })}
          <button type="button" onClick={onSair} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[14px] text-slate-500">
            <LogOut className="size-4" />
            Sair
          </button>
        </div>
      </div>
    )
  }
  return (
    <div className="flex h-full w-[76px] flex-col items-center bg-white">
      <nav className="flex flex-1 flex-col items-center gap-2 pt-5">
        {principal.map((group) => {
          const Icon = group.icon
          const on = ativo(pathname, group)
          if (group.href) {
            return (
              <Link key={group.id} href={group.href} aria-label={group.label} title={group.label} className={icone(on)}>
                <Icon className="size-5" strokeWidth={1.75} />
              </Link>
            )
          }
          return (
            <div key={group.id} className="relative">
              <button type="button" aria-label={group.label} title={group.label} className={icone(on || aberto === group.id)} onClick={() => setAberto((atual) => (atual === group.id ? null : group.id))}>
                <Icon className="size-5" strokeWidth={1.75} />
              </button>
              {aberto === group.id && (
                <div className="absolute left-14 top-0 z-40 min-w-52 rounded-xl border border-[#e7e9ef] bg-white p-1 shadow-lg">
                  <p className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{group.label}</p>
                  {group.items.map((item) => (
                    <Link key={item.href} href={item.href} onClick={() => { setAberto(null); onNavigate?.() }} className="block rounded-lg px-3 py-2 text-[13px] text-slate-700 hover:bg-slate-50">
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </nav>
      <div className="mb-4 flex flex-col items-center gap-2">
        {ajustes.items.length > 0 && <div className="relative">
          <button
            type="button"
            aria-label="Ajustes"
            title="Ajustes"
            className={icone(ativo(pathname, ajustes) || aberto === "ajustes")}
            onClick={() => setAberto((atual) => (atual === "ajustes" ? null : "ajustes"))}
          >
            <Settings className="size-5" strokeWidth={1.75} />
          </button>
          {aberto === "ajustes" && (
            <div className="absolute bottom-0 left-14 z-40 min-w-52 rounded-xl border border-[#e7e9ef] bg-white p-1 shadow-lg">
              <p className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Ajustes</p>
              {ajustes.items.map((item) => (
                <Link key={item.href} href={item.href} onClick={() => { setAberto(null); onNavigate?.() }} className="block rounded-lg px-3 py-2 text-[13px] text-slate-700 hover:bg-slate-50">
                  {item.label}
                </Link>
              ))}
            </div>
          )}
        </div>}
        <button type="button" aria-label="Sair" title="Sair" onClick={onSair} className="flex size-11 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-50">
          <LogOut className="size-5" strokeWidth={1.75} />
        </button>
      </div>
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
  const [planilha, setPlanilha] = useState(false)
  const [ajuda, setAjuda] = useState(false)
  const [buscaAberta, setBuscaAberta] = useState(false)
  const [busca, setBusca] = useState("")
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
    const foraDoContador = ["/planos", "/notificacoes", "/configuracoes", "/produtos", "/rtc", "/creditos-tributarios", "/vendas"]
    if (user?.role === "contador" && foraDoContador.some((rota) => pathname === rota || pathname.startsWith(`${rota}/`))) {
      router.replace("/dashboard")
    }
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
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-30 hidden border-r border-[#eef0f4] bg-white lg:block">
        <Nav role={role} pathname={pathname} onSair={sair} compacto />
      </aside>
      <Sheet open={mobile} onOpenChange={setMobile}>
        <SheetContent side="left" className="w-[260px] bg-white p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Menu</SheetTitle>
          </SheetHeader>
          <Nav role={role} pathname={pathname} onNavigate={() => setMobile(false)} onSair={sair} />
        </SheetContent>
      </Sheet>
      <div className="lg:pl-[76px]">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 bg-[#f5f7fb] px-4 py-4 md:px-6">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <Button variant="outline" size="icon" className="border-slate-200 bg-white lg:hidden" onClick={() => setMobile(true)} aria-label="Abrir menu">
              <Menu />
            </Button>
            <img src="/logo-fiscalprobr.png" alt="FISCALPROBR" className="h-12 w-auto shrink-0" />
            {escritorio ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setEmpresasOpen((value) => !value)}
                  className="flex h-12 max-w-[250px] items-center gap-3 rounded-full border border-[#e6e8ee] bg-white px-4 text-left"
                >
                  <span className="min-w-0 leading-tight">
                    <span className="block truncate text-[13px] font-semibold text-slate-800">{empresa?.razao_social || "Todas as empresas"}</span>
                    <span className="block truncate text-[11px] text-slate-400">{empresa ? formatCnpj(empresa.cnpj) : carteira}</span>
                  </span>
                  <ChevronDown className="size-4 shrink-0 text-slate-400" />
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
              <div className="flex h-12 max-w-[250px] items-center rounded-full border border-[#e6e8ee] bg-white px-4">
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-[13px] font-semibold text-slate-800">{empresa?.nome_fantasia || empresa?.razao_social || "Empresa não vinculada"}</span>
                  <span className="block truncate text-[11px] text-slate-400">{empresa ? formatCnpj(empresa.cnpj) : "fale com o escritório"}</span>
                </span>
              </div>
            )}
            {escritorio && (
              <button
                type="button"
                onClick={() => setNovaEmpresa(true)}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#e6e8ee] bg-white px-3.5 text-[13px] font-medium text-slate-700 hover:bg-slate-50"
              >
                <Building2 className="size-3.5" />
                Cadastrar empresa
              </button>
            )}
            <Link
              href="/emitir-nfse"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#2f6bff] px-4 text-[13px] font-semibold text-white hover:bg-[#2458d6]"
            >
              <Plus className="size-3.5" />
              Nova NFS-e
            </Link>
            <button
              type="button"
              onClick={() => setPlanilha(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#e6e8ee] bg-white px-4 text-[13px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FileSpreadsheet className="size-3.5" />
              Emitir notas por planilha
            </button>
            <span className="inline-flex h-10 items-center gap-2 rounded-full border border-emerald-300 bg-white px-3.5 text-[13px] font-medium text-emerald-500">
              <span className="size-2 rounded-full bg-emerald-500" />
              Emissão online
            </span>
          </div>
          <div className="relative flex items-center gap-1 text-slate-400">
            <span className="inline-flex size-9 items-center justify-center" aria-hidden>
              <Sun className="size-[18px]" strokeWidth={1.75} />
            </span>
            <button
              type="button"
              aria-label="Atualizar"
              onClick={() => toast.success("Painel atualizado.")}
              className="inline-flex size-9 items-center justify-center rounded-full hover:bg-white hover:text-slate-600"
            >
              <RefreshCw className="size-[18px]" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              aria-label="Buscar NFS-e"
              onClick={() => setBuscaAberta((value) => !value)}
              className="inline-flex size-9 items-center justify-center rounded-full hover:bg-white hover:text-slate-600"
            >
              <Search className="size-[18px]" strokeWidth={1.75} />
            </button>
            {buscaAberta && (
              <form
                className="absolute right-10 top-11 z-30 w-64 rounded-xl border border-[#e6e8ee] bg-white p-2 shadow-lg"
                onSubmit={(event) => {
                  event.preventDefault()
                  setBuscaAberta(false)
                  router.push(`/notas-emitidas?busca=${encodeURIComponent(busca.trim())}`)
                }}
              >
                <input
                  autoFocus
                  value={busca}
                  onChange={(event) => setBusca(event.target.value)}
                  placeholder="Buscar NFS-e"
                  className="h-9 w-full rounded-lg border border-[#e6e8ee] px-3 text-[13px] text-slate-800 outline-none"
                />
              </form>
            )}
            <div className="relative">
              <button
                type="button"
                aria-label="Conta"
                onClick={() => setContaOpen((value) => !value)}
                className="inline-flex size-9 items-center justify-center rounded-full text-slate-400 hover:bg-white hover:text-slate-600"
              >
                <UserRound className="size-[18px]" strokeWidth={1.75} />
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
          {pathname !== "/dashboard" && pathname !== "/notas-emitidas" && (
            <div className="mb-4">
              <h1 className="font-heading text-[26px] font-bold tracking-tight text-slate-950">{pathname.startsWith("/clientes") && role === "cliente" ? "Minha empresa" : title}</h1>
              <p className="text-[13px] text-slate-500">{subtitle}</p>
            </div>
          )}
          {children}
        </main>
      </div>
      {escritorio && <NovaEmpresa open={novaEmpresa} onOpenChange={setNovaEmpresa} />}
      <EmitirPlanilha open={planilha} onOpenChange={setPlanilha} />
      <button
        type="button"
        aria-label="Ajuda"
        onClick={() => setAjuda(true)}
        className="fixed bottom-5 right-5 z-40 inline-flex size-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg hover:bg-[#1ebe5d]"
      >
        <svg viewBox="0 0 24 24" className="size-7 fill-current" aria-hidden>
          <path d="M20.5 3.5A11 11 0 0 0 2.1 16.8L1 22.5l5.9-1.5A11 11 0 0 0 20.5 3.5Zm-8.5 17a9.1 9.1 0 0 1-4.6-1.3l-.3-.2-3.5.9.9-3.4-.2-.3A9.1 9.1 0 1 1 12 20.5Zm5-6.8c-.3-.1-1.6-.8-1.8-.9s-.4-.1-.6.1-.7.9-.8 1-.3.2-.6.1a7.4 7.4 0 0 1-2.2-1.4 8.2 8.2 0 0 1-1.5-1.9c-.2-.3 0-.4.1-.6l.4-.5.2-.3a1.7 1.7 0 0 0 0-.5c0-.1-.6-1.5-.8-2s-.4-.5-.6-.5h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4 15 15 0 0 0 1.5.6 3.6 3.6 0 0 0 1.7.1 2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.6-.3Z" />
        </svg>
      </button>
      {ajuda && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/30 p-4" onClick={() => setAjuda(false)}>
          <div className="w-full max-w-sm rounded-2xl border border-[#e6e8ee] bg-white p-5 shadow-xl" onClick={(event) => event.stopPropagation()}>
            <h2 className="font-heading text-lg font-bold">Ajuda</h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500">
              Neste painel você acompanha as NFS-e, emite uma nota nova e consulta o certificado da empresa. O escritório cria o acesso e envia a senha.
            </p>
            <button type="button" className="mt-4 h-10 rounded-full bg-[#2f6bff] px-4 text-sm font-semibold text-white" onClick={() => setAjuda(false)}>
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
