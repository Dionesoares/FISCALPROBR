"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { controlClass, Field, Metric } from "@/components/bits"
import { clienteVazio, criarNota, empresaEmFoco, resumoDashboard, salvarCliente } from "@/lib/domain"
import { digits, money, parseMoney, todayISO } from "@/lib/format"
import { useStore } from "@/lib/store"
import type { Cliente, Periodo, TipoNota } from "@/lib/types"

const tipos: TipoNota[] = ["NFS-e", "NF-e", "NFC-e", "CT-e"]

export default function DashboardPage() {
  const { state } = useStore()
  const [periodo, setPeriodo] = useState<Periodo>("mes")
  const [empresaOpen, setEmpresaOpen] = useState(false)
  const [loteOpen, setLoteOpen] = useState(false)
  const userAdmin = state.users.find((user) => user.email === state.sessionEmail)?.role === "admin"
  const empresa = empresaEmFoco(state)
  const resumo = resumoDashboard(state, periodo)
  const nome = empresa?.razao_social || (userAdmin ? "todas as empresas" : "sua empresa")

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-[22px] font-bold tracking-tight">Acompanhe as notas emitidas por {nome}</h2>
          <p className="text-[12px] text-muted-foreground">Emissão online nesta cópia. Os números respeitam a empresa em foco.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setEmpresaOpen(true)}>Cadastrar empresa</Button>
          <Button variant="outline" onClick={() => setLoteOpen(true)}>Gerar notas em grupo</Button>
          <Button render={<Link href="/emitir-nfse" />}>Nova NFS-e</Button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["mes", "Este mês"],
            ["90", "Últimos 90 dias"],
            ["ano", "Este ano"],
            ["tudo", "Todo o período"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setPeriodo(id)}
            className={`rounded-full px-3 py-1 text-[12px] font-medium ${periodo === id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="NFS-e emitidas" value={String(resumo.quantidade)} hint="notas de saída autorizadas" />
        <Metric label="Valor total emitido" value={money(resumo.valor)} hint="soma das notas autorizadas" tone="green" />
        <Metric label="NFS-e canceladas" value={String(resumo.canceladas)} hint="canceladas no período" tone="red" />
        <Metric label="Em processamento" value={String(resumo.processamento)} hint="aguardando transmissão" tone="amber" />
      </div>
      <NovaEmpresa open={empresaOpen} onOpenChange={setEmpresaOpen} />
      <Lote open={loteOpen} onOpenChange={setLoteOpen} empresa={empresa} />
    </div>
  )
}

function NovaEmpresa({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { state, setState } = useStore()
  const [form, setForm] = useState<Cliente>(() => clienteVazio())
  const [buscando, setBuscando] = useState(false)

  async function buscarCnpj() {
    const cnpj = digits(form.cnpj)
    if (cnpj.length !== 14) {
      toast.error("Informe os 14 dígitos do CNPJ.")
      return
    }
    setBuscando(true)
    try {
      const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`)
      if (!response.ok) throw new Error("falha")
      const data = await response.json()
      setForm((current) => ({
        ...current,
        cnpj,
        razao_social: data.razao_social || current.razao_social,
        nome_fantasia: data.nome_fantasia || current.nome_fantasia,
        cidade: data.municipio || current.cidade,
        uf: data.uf || current.uf,
        cep: digits(data.cep || ""),
        logradouro: data.logradouro || current.logradouro,
        numero: data.numero || current.numero,
        bairro: data.bairro || current.bairro,
        telefone: digits(data.ddd_telefone_1 || ""),
        email: data.email || current.email,
      }))
      toast.success("Dados da Receita preenchidos.")
    } catch {
      toast.error("Não foi possível consultar o CNPJ agora. Preencha manualmente.")
    } finally {
      setBuscando(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Nova empresa</DialogTitle>
        </DialogHeader>
        <p className="text-[12px] text-muted-foreground">Cadastre a empresa que vai emitir as notas. O arquivo do certificado fica só como nome: esta cópia não guarda o .pfx.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="CNPJ" className="sm:col-span-2">
            <div className="flex gap-2">
              <input className={controlClass} value={form.cnpj} onChange={(event) => setForm({ ...form, cnpj: event.target.value })} />
              <Button type="button" variant="outline" onClick={buscarCnpj} disabled={buscando}>Buscar</Button>
            </div>
          </Field>
          <Field label="Razão social" className="sm:col-span-2"><input className={controlClass} value={form.razao_social} onChange={(event) => setForm({ ...form, razao_social: event.target.value })} /></Field>
          <Field label="Nome fantasia"><input className={controlClass} value={form.nome_fantasia} onChange={(event) => setForm({ ...form, nome_fantasia: event.target.value })} /></Field>
          <Field label="Inscrição municipal"><input className={controlClass} value={form.im} onChange={(event) => setForm({ ...form, im: event.target.value })} /></Field>
          <Field label="Cidade"><input className={controlClass} value={form.cidade} onChange={(event) => setForm({ ...form, cidade: event.target.value })} /></Field>
          <Field label="UF"><input className={controlClass} value={form.uf} onChange={(event) => setForm({ ...form, uf: event.target.value })} /></Field>
          <Field label="E-mail de acesso" className="sm:col-span-2"><input className={controlClass} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></Field>
          <Field label="Regime">
            <select className={controlClass} value={form.regime} onChange={(event) => setForm({ ...form, regime: event.target.value as Cliente["regime"] })}>
              <option value="simples">Simples Nacional</option>
              <option value="presumido">Lucro Presumido</option>
              <option value="real">Lucro Real</option>
            </select>
          </Field>
          <Field label="Certificado válido até"><input className={controlClass} type="date" value={form.certificado_validade} onChange={(event) => setForm({ ...form, certificado_validade: event.target.value })} /></Field>
        </div>
        <DialogFooter>
          <Button
            onClick={() => {
              const result = salvarCliente(state, { ...form, cnpj: digits(form.cnpj) }, true)
              if (result.error) {
                toast.error(result.error)
                return
              }
              setState(() => result.state)
              toast.success(result.aviso || "Empresa cadastrada.")
              onOpenChange(false)
              setForm(clienteVazio())
            }}
          >
            Salvar empresa
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
              <button type="button" className="text-destructive" onClick={() => setLinhas((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Remover</button>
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
