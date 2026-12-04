"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import { CheckCircle2, Clock3, ExternalLink, FileText, Inbox, XCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { BaixarNota } from "@/components/baixar-nota"
import { controlClass } from "@/components/bits"
import { clientesDoEscritorio, criarNota, currentUser, empresaEmFoco, incorporarNotasPortal, notasVisiveis, resumoDashboard, ultimasEmissoes } from "@/lib/domain"
import { dateBR, digits, money, monthLabel, parseMoney, todayISO } from "@/lib/format"
import { baixarNotasDaEmpresa } from "@/lib/sincronizar-empresa"
import { useStore } from "@/lib/store"
import type { Cliente, Periodo, TipoNota } from "@/lib/types"

const tipos: TipoNota[] = ["NFS-e", "NF-e", "NFC-e", "CT-e"]
const portais = [
  { nome: "Gov.br", href: "https://www.gov.br/pt-br" },
  { nome: "SEFAZ", href: "https://www.to.gov.br/sefaz" },
  { nome: "SINTEGRA", href: "https://www.sintegra.gov.br/" },
  { nome: "Inscrição municipal", href: "https://ccponline.palmas.to.gov.br/" },
]

function mesesDoGrafico(notas: { emissao: string; situacao: string; direcao: string; tipo: string; valor: number }[]) {
  const agora = new Date()
  return Array.from({ length: 6 }, (_, indice) => {
    const data = new Date(agora.getFullYear(), agora.getMonth() - (5 - indice), 1)
    const chave = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}`
    const doMes = notas.filter((nota) => nota.tipo === "NFS-e" && nota.direcao === "saida" && nota.situacao === "autorizada" && String(nota.emissao).slice(0, 7) === chave)
    return { chave, label: monthLabel(chave), quantidade: doMes.length, valor: doMes.reduce((soma, nota) => soma + Number(nota.valor || 0), 0) }
  })
}

export default function DashboardPage() {
  const { state, setState } = useStore()
  const [periodo, setPeriodo] = useState<Periodo>("tudo")
  const [mesGrafico, setMesGrafico] = useState("")
  const [loteOpen, setLoteOpen] = useState(false)
  const [carregandoNacional, setCarregandoNacional] = useState(false)
  const carteira = useMemo(() => {
    const usuario = currentUser(state)
    if (!usuario) return []
    if (usuario.role === "cliente") {
      const propria = state.clientes.find((item) => item.id === usuario.clienteId) || state.clientes.find((item) => item.email.trim().toLowerCase() === usuario.email.trim().toLowerCase())
      return propria ? [propria] : []
    }
    const foco = empresaEmFoco(state)
    return foco ? [foco] : clientesDoEscritorio(state)
  }, [state])
  const chaveCarteira = carteira.map((cliente) => `${cliente.id}:${digits(cliente.cnpj)}:${cliente.certificado_conteudo ? "1" : "0"}`).join("|")
  const carteiraRef = useRef(carteira)
  carteiraRef.current = carteira
  useEffect(() => {
    const empresas = carteiraRef.current.filter((cliente) => digits(cliente.cnpj).length === 14 && cliente.certificado_conteudo && cliente.certificado_senha)
    if (!empresas.length) return
    let ativo = true
    const agora = Date.now()
    const pendentes = empresas.filter((cliente) => {
      const marca = window.sessionStorage.getItem(`fiscalprobr-sync-v2-${digits(cliente.cnpj)}`)
      return !marca || agora - Number(marca) > 120000
    })
    if (!pendentes.length) return
    setCarregandoNacional(true)
    void (async () => {
      for (const cliente of pendentes) {
        if (!ativo) return
        const resultado = await baixarNotasDaEmpresa(cliente, (notas, canceladas, motivos) => {
          if (!ativo) return
          setState((atual) => incorporarNotasPortal(atual, cliente, notas, canceladas, motivos).state)
        })
        if (!ativo) return
        if (resultado.ok) window.sessionStorage.setItem(`fiscalprobr-sync-v2-${digits(cliente.cnpj)}`, String(Date.now()))
        else toast.error(resultado.error)
      }
      if (ativo) setCarregandoNacional(false)
    })()
    return () => {
      ativo = false
    }
  }, [chaveCarteira, setState])
  const papel = state.users.find((user) => user.email === state.sessionEmail)?.role
  const escritorio = papel === "admin" || papel === "contador"
  const empresa = empresaEmFoco(state)
  const resumo = resumoDashboard(state, periodo)
  const nome = empresa ? empresa.razao_social : escritorio ? "todas as empresas" : "sua empresa"
  const visiveis = notasVisiveis(state)
  const grafico = mesesDoGrafico(visiveis)
  const emissoes = ultimasEmissoes(state).filter((nota) => !mesGrafico || String(nota.emissao).slice(0, 7) === mesGrafico)
  const cards = [
    { label: "NFS-e emitidas", value: String(resumo.quantidade), icon: CheckCircle2, box: "bg-emerald-50 text-emerald-500" },
    { label: "NFS-e canceladas", value: String(resumo.canceladas), icon: XCircle, box: "bg-red-50 text-red-500" },
    { label: "Em processamento", value: String(resumo.processamento), icon: Clock3, box: "bg-[#eef4ff] text-[#3b82f6]" },
    { label: "Valor somado das notas", value: money(resumo.valor), icon: FileText, box: "bg-[#eef4ff] text-[#3b82f6]" },
  ]
  const semCertificado = carteira.length > 0 && carteira.every((cliente) => !cliente.certificado_conteudo || !cliente.certificado_senha)

  return (
    <div className="space-y-4 rounded-3xl bg-[#0b1220] p-4 text-slate-100 shadow-[0_24px_60px_-32px_rgba(2,6,23,0.8)] md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-[26px] font-bold tracking-tight text-white">Visão geral</h1>
          <p className="text-[13px] text-slate-400">Acompanhe suas emissões e tenha uma visão completa da sua rotina fiscal. - {nome}</p>
          {carregandoNacional && <p className="mt-1 text-[12px] text-[#7dd3fc]">Carregando as notas do Emissor Nacional pelo certificado da empresa.</p>}
          {semCertificado && <p className="mt-1 text-[12px] text-slate-400">Salve o certificado digital A1 da empresa para carregar as notas do Emissor Nacional pelo CNPJ.</p>}
        </div>
        <select
          value={periodo}
          onChange={(event) => setPeriodo(event.target.value as Periodo)}
          className="h-10 rounded-xl border border-[#243049] bg-[#141c2f] px-3 text-[13px] font-medium text-slate-200"
          aria-label="Período"
        >
          <option value="mes">Este mês</option>
          <option value="90">Últimos 90 dias</option>
          <option value="ano">Este ano</option>
          <option value="tudo">Todo o período</option>
        </select>
      </div>
      <div className="flex flex-wrap gap-2">
        {portais.map((portal) => (
          <a key={portal.href} href={portal.href} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#2d3b56] bg-[#141c2f] px-3 text-[12px] font-semibold text-slate-100 hover:border-[#5b9cf5] hover:text-white">
            {portal.nome}
            <ExternalLink className="size-3.5 text-[#7dd3fc]" />
          </a>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <article key={card.label} className="flex items-center justify-between rounded-2xl border border-[#2d3b56] bg-[#141c2f] px-5 py-4">
            <div>
              <p className="text-[13px] text-slate-400">{card.label}</p>
              <p className="mt-3 font-heading text-[26px] font-bold tracking-tight text-white">{card.value}</p>
            </div>
            <span className={`flex size-9 items-center justify-center rounded-xl ${card.box}`}>
              <card.icon className="size-4" />
            </span>
          </article>
        ))}
      </div>
      <GraficoNotas pontos={grafico} ativo={mesGrafico} onEscolher={setMesGrafico} />
      <section className="rounded-2xl border border-[#2d3b56] bg-[#10192b]">
        <div className="flex items-center justify-between gap-3 border-b border-[#243049] px-5 py-3">
          <div>
            <h2 className="text-[15px] font-semibold text-white">Últimas emissões</h2>
            <p className="text-[12px] text-slate-400">Notas do Emissor Nacional desta conta, com a situação de cada uma.</p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setLoteOpen(true)} className="hidden h-8 items-center rounded-lg border border-[#2d3b56] bg-[#141c2f] px-2.5 text-[12px] font-medium text-slate-200 hover:bg-[#1b2740] sm:inline-flex">
              {escritorio ? "Gerar notas em grupo" : "Notas em grupo"}
            </button>
            <Link href="/notas-emitidas" className="inline-flex h-8 items-center rounded-lg border border-[#2d3b56] bg-[#141c2f] px-2.5 text-[12px] font-medium text-slate-200 hover:bg-[#1b2740]">
              Ver todas as NFS-e
            </Link>
          </div>
        </div>
        {emissoes.length === 0 ? (
          <div className="grid place-items-center px-4 py-20 text-center">
            <span className="flex size-10 items-center justify-center rounded-full bg-[#141c2f] text-slate-500">
              <Inbox className="size-5" />
            </span>
            <p className="mt-3 text-[13px] text-slate-400">Nenhuma NFS-e emitida, cancelada ou em processamento nesta conta.</p>
          </div>
        ) : (
          <ul className="max-h-[420px] overflow-y-auto">
            {emissoes.map((nota) => {
              const cancelada = nota.situacao === "cancelada"
              const processamento = nota.situacao === "pendente" || nota.situacao === "rascunho"
              const selo = cancelada ? "Cancelada" : processamento ? "Em processamento" : "Emitida"
              const cor = cancelada ? "bg-red-500/15 text-red-300" : processamento ? "bg-amber-500/15 text-amber-200" : "bg-emerald-500/15 text-emerald-300"
              return (
                <li key={nota.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1c2840] px-4 py-3 text-[13px] last:border-b-0">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {cancelada && <XCircle className="size-4 shrink-0 text-red-500" aria-label="Nota cancelada" />}
                      <p className="font-medium text-white">NFS-e {nota.numero} · {nota.tomador || "Consumidor não identificado"}</p>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${cor}`}>{selo}</span>
                    </div>
                    <p className="text-[12px] text-slate-400">{dateBR(nota.emissao)}{escritorio ? ` · ${nota.cliente_nome || nota.emitente}` : ""}{cancelada && nota.motivo_cancelamento ? ` · ${nota.motivo_cancelamento}` : ""}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <BaixarNota nota={nota} completo />
                    <p className={`font-semibold ${cancelada ? "text-slate-400 line-through" : "text-white"}`}>{money(nota.valor)}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
      <Lote open={loteOpen} onOpenChange={setLoteOpen} empresa={empresa} />
    </div>
  )
}

function GraficoNotas({
  pontos,
  ativo,
  onEscolher,
}: {
  pontos: { chave: string; label: string; quantidade: number; valor: number }[]
  ativo: string
  onEscolher: (chave: string) => void
}) {
  const [hover, setHover] = useState<string | null>(null)
  const maior = Math.max(...pontos.map((ponto) => ponto.valor), 1)
  const largura = 640
  const altura = 220
  const base = 180
  const passo = largura / pontos.length
  return (
    <section className="rounded-2xl border border-[#2d3b56] bg-[#10192b] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold text-white">Notas emitidas e valores</h2>
          <p className="text-[12px] text-slate-400">Toque em um mês para filtrar as últimas emissões.</p>
        </div>
        {ativo && <button type="button" onClick={() => onEscolher("")} className="text-[12px] font-semibold text-[#7dd3fc]">Limpar filtro</button>}
      </div>
      <svg viewBox={`0 0 ${largura} ${altura}`} className="h-56 w-full" role="img" aria-label="Gráfico de valores das NFS-e autorizadas">
        {[0, 0.5, 1].map((marca) => (
          <line key={marca} x1="0" x2={largura} y1={base - marca * 150} y2={base - marca * 150} stroke="#243049" />
        ))}
        {pontos.map((ponto, indice) => {
          const alturaBarra = Math.max(4, (ponto.valor / maior) * 150)
          const x = indice * passo + passo * 0.22
          const selecionado = ativo === ponto.chave || hover === ponto.chave
          return (
            <g key={ponto.chave} onMouseEnter={() => setHover(ponto.chave)} onMouseLeave={() => setHover(null)} onClick={() => onEscolher(ativo === ponto.chave ? "" : ponto.chave)} className="cursor-pointer">
              <rect x={x} y={base - alturaBarra} width={passo * 0.56} height={alturaBarra} rx="8" fill={selecionado ? "#7dd3fc" : "#3b82f6"} />
              <text x={x + passo * 0.28} y="206" textAnchor="middle" fill="#94a3b8" fontSize="12">{ponto.label}</text>
              {(hover === ponto.chave || ativo === ponto.chave) && (
                <text x={x + passo * 0.28} y={Math.max(16, base - alturaBarra - 8)} textAnchor="middle" fill="#e2e8f0" fontSize="11">{ponto.quantidade} · {money(ponto.valor)}</text>
              )}
            </g>
          )
        })}
      </svg>
    </section>
  )
}

function Lote({
  open,
  onOpenChange,
  empresa,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  empresa: Cliente | null
}) {
  const { state, setState } = useStore()
  const [linhas, setLinhas] = useState<{ tomador: string; documento: string; valor: string; data: string; tipo: TipoNota }[]>([])
  const [linha, setLinha] = useState({ tomador: "", documento: "", valor: "", data: todayISO(), tipo: "NFS-e" as TipoNota })
  const validas = useMemo(() => linhas.filter((item) => item.tomador && parseMoney(item.valor) > 0), [linhas])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Notas em grupo</DialogTitle>
        </DialogHeader>
        <p className="text-[12px] text-muted-foreground">Monte o lote e grave as notas como pendentes para {empresa?.razao_social || "a empresa em foco"}. A transmissão continua nota a nota.</p>
        <div className="grid gap-2 sm:grid-cols-5">
          <input className={controlClass} placeholder="Cliente" value={linha.tomador} onChange={(event) => setLinha({ ...linha, tomador: event.target.value })} />
          <input className={controlClass} placeholder="CPF/CNPJ" value={linha.documento} onChange={(event) => setLinha({ ...linha, documento: event.target.value })} />
          <input className={controlClass} placeholder="Valor" value={linha.valor} onChange={(event) => setLinha({ ...linha, valor: event.target.value })} />
          <input className={controlClass} type="date" value={linha.data} onChange={(event) => setLinha({ ...linha, data: event.target.value })} />
          <select className={controlClass} value={linha.tipo} onChange={(event) => setLinha({ ...linha, tipo: event.target.value as TipoNota })}>
            {tipos.map((tipo) => <option key={tipo}>{tipo}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (!linha.tomador || parseMoney(linha.valor) <= 0) {
                toast.error("Informe o nome do cliente e o valor da nota.")
                return
              }
              setLinhas((current) => [...current, linha])
              setLinha({ tomador: "", documento: "", valor: "", data: todayISO(), tipo: "NFS-e" })
            }}
          >
            Adicionar linha
          </Button>
          <label className="inline-flex cursor-pointer items-center rounded-lg border border-border px-3 text-[12px] font-semibold">
            Importar planilha
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={async (event) => {
                const file = event.target.files?.[0]
                if (!file) return
                const text = await file.text()
                const rows = text.split(/\r?\n/).filter((row) => row.trim())
                if (rows.length < 2) return
                const sep = rows[0].includes(";") ? ";" : ","
                const header = rows[0].split(sep).map((cell) => cell.trim().toLowerCase())
                const index = (names: string[]) => header.findIndex((cell) => names.some((name) => cell.includes(name)))
                const parsed = rows.slice(1).map((row) => {
                  const cells = row.split(sep).map((cell) => cell.trim().replace(/^"|"$/g, ""))
                  const tipo = cells[index(["tipo"])] as TipoNota
                  return {
                    tomador: cells[index(["cliente", "nome", "tomador"])] || "",
                    documento: cells[index(["cpf", "cnpj", "documento"])] || "",
                    valor: cells[index(["valor"])] || "",
                    data: cells[index(["data"])] || todayISO(),
                    tipo: tipos.includes(tipo) ? tipo : "NFS-e",
                  }
                }).filter((item) => item.tomador && parseMoney(item.valor) > 0)
                if (!parsed.length) toast.error("Nenhuma linha válida. Use as colunas Cliente, CPF/CNPJ, Valor, Data e Tipo.")
                setLinhas((current) => [...current, ...parsed])
              }}
            />
          </label>
        </div>
        <ul className="max-h-48 space-y-1 overflow-auto text-[12px]">
          {validas.length === 0 && <li className="text-muted-foreground">Nenhuma nota no lote.</li>}
          {validas.map((item, index) => (
            <li key={`${item.tomador}-${index}`} className="flex items-center justify-between rounded-md bg-muted/50 px-2 py-1">
              <span>{item.tipo} · {item.tomador} · {money(parseMoney(item.valor))}</span>
              <button type="button" className="rounded-md border border-card-line px-2 py-0.5 text-destructive" onClick={() => setLinhas((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Remover</button>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button
            onClick={() => {
              if (!empresa) {
                toast.error("Selecione a empresa emitente para gerar as notas em grupo.")
                return
              }
              if (!validas.length) {
                toast.error("Adicione as notas do lote antes de gerar.")
                return
              }
              let next = state
              validas.forEach((item) => {
                const result = criarNota(next, {
                  cliente_email: empresa.email,
                  cliente_nome: empresa.razao_social,
                  cliente_cnpj: empresa.cnpj,
                  direcao: "saida",
                  tipo: item.tipo,
                  serie: "1",
                  emissao: item.data,
                  competencia: item.data.slice(0, 7),
                  emitente: empresa.razao_social,
                  cnpj_emitente: empresa.cnpj,
                  tomador: item.tomador,
                  tomador_documento: item.documento,
                  tomador_email: "",
                  tomador_telefone: "",
                  tomador_endereco: "",
                  descricao: `${item.tipo} emitida em lote`,
                  valor: parseMoney(item.valor),
                  codigo_tributacao_nacional: "",
                  nbs: "",
                  iss_aliquota: 2,
                  iss_tributacao: "1",
                  iss_retencao: "1",
                  cst_pis_cofins: "01",
                  pis_cofins_retencao: "0",
                  ibs_cbs: false,
                  cst_ibs_cbs: "000",
                  classificacao_tributaria: "000001",
                  municipio_prestacao: `${empresa.cidade}/${empresa.uf}`,
                  enviado_email: false,
                  enviado_whatsapp: false,
                  repetir_mensal: false,
                })
                if (result.state) next = result.state
              })
              setState(() => next)
              toast.success(`${validas.length} nota(s) gravadas como pendentes.`)
              setLinhas([])
              onOpenChange(false)
            }}
          >
            Gerar notas
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
