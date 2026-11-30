"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { Ban, Building2, Clock3, FileText, Plus, Wallet } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { controlClass } from "@/components/bits"
import { NovaEmpresa } from "@/components/nova-empresa"
import { criarNota, empresaEmFoco, resumoDashboard } from "@/lib/domain"
import { EMISSOR_CERTIFICADO_URL } from "@/lib/nfse-nacional"
import { formatCnpj, money, parseMoney, todayISO } from "@/lib/format"
import { useStore } from "@/lib/store"
import type { Cliente, Periodo, TipoNota } from "@/lib/types"

const tipos: TipoNota[] = ["NFS-e", "NF-e", "NFC-e", "CT-e"]

export default function DashboardPage() {
  const { state, setState } = useStore()
  const [periodo, setPeriodo] = useState<Periodo>("mes")
  const [empresaOpen, setEmpresaOpen] = useState(false)
  const [loteOpen, setLoteOpen] = useState(false)
  const userAdmin = state.users.find((user) => user.email === state.sessionEmail)?.role === "admin"
  const empresa = empresaEmFoco(state)
  const resumo = resumoDashboard(state, periodo)
  const nome = empresa ? (userAdmin ? empresa.razao_social : empresa.nome_fantasia || empresa.razao_social) : userAdmin ? "todas as empresas" : "sua empresa"
  const ativas = state.clientes.filter((item) => !item.arquivado)
  const cards = [
    { label: "NFS-e emitidas", value: String(resumo.quantidade), hint: "notas autorizadas", icon: FileText, tone: "bg-[#e8f1ff] text-[#2f6bff]" },
    { label: "Valor total emitido", value: money(resumo.valor), hint: "soma das notas autorizadas", icon: Wallet, tone: "bg-emerald-50 text-emerald-600" },
    { label: "NFS-e canceladas", value: String(resumo.canceladas), hint: "canceladas no período", icon: Ban, tone: "bg-red-50 text-red-500" },
    { label: "Em processamento", value: String(resumo.processamento), hint: "aguardando retorno", icon: Clock3, tone: "bg-amber-50 text-amber-500" },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-[28px] font-bold tracking-tight text-slate-950">Início</h1>
          <p className="text-[13.5px] text-slate-500">Acompanhe as notas emitidas por {nome}.</p>
        </div>
        <select
          value={periodo}
          onChange={(event) => setPeriodo(event.target.value as Periodo)}
          className="h-10 rounded-xl border border-card-line bg-white px-3 text-[13px] font-medium text-slate-800"
          aria-label="Período"
        >
          <option value="mes">Este mês</option>
          <option value="90">Últimos 90 dias</option>
          <option value="ano">Este ano</option>
          <option value="tudo">Todo o período</option>
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {userAdmin && (
          <label className="inline-flex h-11 items-center gap-2 rounded-full border border-card-line bg-white py-1 pl-1.5 pr-3 text-slate-800">
            <span className="flex size-8 items-center justify-center rounded-full bg-[#e8f1ff] text-[#2f6bff]">
              <Building2 className="size-4" />
            </span>
            <span className="leading-tight">
              <select
                value={state.empresaId}
                onChange={(event) => setState((current) => ({ ...current, empresaId: event.target.value }))}
                className="block max-w-[180px] bg-transparent text-[13px] font-semibold outline-none"
                aria-label="Empresa"
              >
                <option value="">Todas as empresas</option>
                {ativas.map((item) => (
                  <option key={item.id} value={item.id}>{item.razao_social}</option>
                ))}
              </select>
              <span className="block text-[10px] text-slate-400">
                {empresa ? empresa.cidade : `${ativas.length} empresas na carteira`}
              </span>
            </span>
          </label>
        )}
        {!userAdmin && empresa && (
          <div className="inline-flex h-11 items-center gap-2 rounded-full border border-card-line bg-white py-1 pl-1.5 pr-3">
            <span className="flex size-8 items-center justify-center rounded-full bg-[#e8f1ff] text-[#2f6bff]">
              <Building2 className="size-4" />
            </span>
            <span className="leading-tight">
              <span className="block text-[13px] font-semibold text-slate-900">{empresa.nome_fantasia || empresa.razao_social}</span>
              <span className="block text-[10px] text-slate-400">{formatCnpj(empresa.cnpj)}</span>
            </span>
          </div>
        )}
        {userAdmin && (
          <button
            type="button"
            onClick={() => setEmpresaOpen(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-card-line bg-white px-3 text-[13px] font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Building2 className="size-3.5" />
            Cadastrar empresa
          </button>
        )}
        <Link
          href="/emitir-nfse"
          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-card-line bg-[#2f6bff] px-3.5 text-[13px] font-semibold text-white hover:bg-[#2458d6]"
        >
          <Plus className="size-3.5" />
          Nova NFS-e
        </Link>
        <button
          type="button"
          onClick={() => setLoteOpen(true)}
          className="inline-flex h-10 items-center rounded-full border border-card-line bg-white px-3.5 text-[13px] font-semibold text-slate-800 hover:bg-slate-50"
        >
          {userAdmin ? "Gerar notas em grupo" : "Notas em grupo"}
        </button>
        <a href={EMISSOR_CERTIFICADO_URL} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 text-[13px] font-semibold text-emerald-600 hover:bg-emerald-50">
          <span className="size-2 rounded-full bg-emerald-500" />
          Emissor Nacional
        </a>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <article key={card.label} className="flex items-center justify-between rounded-2xl border border-card-line bg-white px-4 py-4">
            <div>
              <p className="text-[13px] text-slate-500">{card.label}</p>
              <p className="mt-1 font-heading text-[26px] font-bold tracking-tight text-slate-950">{card.value}</p>
              <p className="text-[12px] text-slate-400">{card.hint}</p>
            </div>
            <span className={`flex size-10 items-center justify-center rounded-xl ${card.tone}`}>
              <card.icon className="size-5" />
            </span>
          </article>
        ))}
      </div>
      {userAdmin && <NovaEmpresa open={empresaOpen} onOpenChange={setEmpresaOpen} />}
      <Lote open={loteOpen} onOpenChange={setLoteOpen} empresa={empresa} />
    </div>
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
