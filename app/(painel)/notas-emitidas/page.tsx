"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { Ban, Building2, ChevronDown, ChevronUp, FileSpreadsheet, FileText, Plus, Search } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { controlClass, EmptyState, Field } from "@/components/bits"
import { certificadoDaEmpresa, guardarCertificado } from "@/lib/certificado-sessao"
import { atualizarNota, cancelarNota, clientesDoEscritorio, criarNota, empresaEmFoco, excluirNota, incorporarNotasPortal, notasVisiveis, transmitir } from "@/lib/domain"
import { baixarDanfse, baixarXml } from "@/lib/danfse"
import { dateBR, formatDoc, money, parseMoney } from "@/lib/format"
import { useStore } from "@/lib/store"
import type { NotaPortal } from "@/lib/nfse-portal"
import type { Nota, SituacaoNota } from "@/lib/types"
import { cn } from "cn"

const tons: Record<string, string> = {
  autorizada: "border border-emerald-200 bg-emerald-50 text-emerald-600",
  cancelada: "border border-red-200 bg-red-50 text-red-500",
  pendente: "border border-amber-200 bg-amber-50 text-amber-700",
  rascunho: "border border-slate-200 bg-slate-50 text-slate-500",
}
const nomes: Record<string, string> = {
  autorizada: "Autorizada",
  cancelada: "Cancelada",
  pendente: "Pendente",
  rascunho: "Rascunho",
}

export default function NotasPage() {
  const { state, setState } = useStore()
  const [busca, setBusca] = useState("")
  useEffect(() => {
    const valor = new URLSearchParams(window.location.search).get("busca")
    if (valor) setBusca(valor)
  }, [])
  const [situacao, setSituacao] = useState<"" | SituacaoNota>("")
  const [de, setDe] = useState("")
  const [ate, setAte] = useState("")
  const [ordem, setOrdem] = useState<{ campo: "numero" | "emissao" | "competencia" | "tomador" | "documento" | "valor" | "situacao"; dir: "asc" | "desc" }>({ campo: "numero", dir: "desc" })
  const [marcadas, setMarcadas] = useState<string[]>([])
  const [cancelar, setCancelar] = useState<Nota | null>(null)
  const [editar, setEditar] = useState<Nota | null>(null)
  const [excluir, setExcluir] = useState<Nota | null>(null)
  const [motivo, setMotivo] = useState("")
  const [enviando, setEnviando] = useState("")
  const [carregar, setCarregar] = useState(false)
  const [buscando, setBuscando] = useState(false)
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [senhaCertificado, setSenhaCertificado] = useState("")
  const empresaAtual = empresaEmFoco(state)
  const empresas = clientesDoEscritorio(state).filter((cliente) => !cliente.arquivado)
  const [empresaId, setEmpresaId] = useState(empresaAtual?.id || empresas[0]?.id || "")
  const empresaEscolhida = empresas.find((cliente) => cliente.id === empresaId) || null
  const certificadoSalvo = empresaEscolhida ? certificadoDaEmpresa(empresaEscolhida.cnpj, empresaEscolhida) : null

  const notas = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return notasVisiveis(state)
      .filter((nota) => nota.tipo === "NFS-e" && nota.direcao === "saida")
      .filter((nota) => !situacao || nota.situacao === situacao)
      .filter((nota) => !q || [nota.numero, nota.tomador, nota.tomador_documento, nota.chave, nota.descricao].some((value) => String(value || "").toLowerCase().includes(q)))
      .filter((nota) => !de || String(nota.emissao).slice(0, 10) >= de)
      .filter((nota) => !ate || String(nota.emissao).slice(0, 10) <= ate)
      .sort((a, b) => {
        const valor = (nota: Nota) => {
          if (ordem.campo === "numero") return Number(nota.numero) || 0
          if (ordem.campo === "valor") return nota.valor
          if (ordem.campo === "tomador") return nota.tomador || ""
          if (ordem.campo === "documento") return nota.tomador_documento || ""
          if (ordem.campo === "situacao") return nota.situacao
          if (ordem.campo === "competencia") return nota.competencia || nota.emissao
          return nota.emissao
        }
        const esquerda = valor(a)
        const direita = valor(b)
        const comparado = typeof esquerda === "number" && typeof direita === "number" ? esquerda - direita : String(esquerda).localeCompare(String(direita), "pt-BR", { numeric: true })
        return ordem.dir === "asc" ? comparado : -comparado
      })
  }, [state, busca, situacao, de, ate, ordem])

  function alternarOrdem(campo: typeof ordem.campo) {
    setOrdem((atual) => atual.campo === campo ? { campo, dir: atual.dir === "asc" ? "desc" : "asc" } : { campo, dir: "asc" })
  }

  function competenciaBR(valor: string, emissao: string) {
    const fonte = valor || emissao
    const iso = String(fonte).match(/^(\d{4})-(\d{2})/)
    return iso ? `${iso[2]}/${iso[1]}` : fonte
  }

  function baixarExcel(lista: Nota[]) {
    const cabecalho = ["Nº", "Emissão", "Competência", "Tomador", "CPF/CNPJ", "Valor", "Status"]
    const linhas = lista.map((nota) => [nota.numero, dateBR(nota.emissao), competenciaBR(nota.competencia, nota.emissao), nota.tomador, formatDoc(nota.tomador_documento), money(nota.valor), nomes[nota.situacao] || nota.situacao])
    const tabela = `<table><tr>${cabecalho.map((item) => `<th>${item}</th>`).join("")}</tr>${linhas.map((linha) => `<tr>${linha.map((item) => `<td>${item}</td>`).join("")}</tr>`).join("")}</table>`
    const blob = new Blob([tabela], { type: "application/vnd.ms-excel" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "gestao-fiscal-nfse.xls"
    link.click()
    URL.revokeObjectURL(url)
  }

  async function importarPlanilha(file: File) {
    const empresa = empresaEscolhida || empresas[0]
    if (!empresa) {
      toast.error("Selecione a empresa antes de importar a planilha.")
      return
    }
    const text = await file.text()
    const rows = text.split(/\r?\n/).filter((row) => row.trim())
    if (rows.length < 2) {
      toast.error("A planilha precisa ter cabeçalho e ao menos uma nota.")
      return
    }
    const sep = rows[0].includes(";") ? ";" : ","
    const header = rows[0].split(sep).map((cell) => cell.trim().toLowerCase())
    const index = (names: string[]) => header.findIndex((cell) => names.some((name) => cell.includes(name)))
    let next = state
    let quantidade = 0
    rows.slice(1).forEach((row) => {
      const cells = row.split(sep).map((cell) => cell.trim().replace(/^"|"$/g, ""))
      const tomador = cells[index(["tomador", "cliente", "nome"])] || ""
      const valor = parseMoney(cells[index(["valor"])] || "")
      if (!tomador || valor <= 0) return
      const data = cells[index(["emiss", "data"])] || new Date().toISOString().slice(0, 10)
      const result = criarNota(next, {
        cliente_email: empresa.email,
        cliente_nome: empresa.razao_social,
        cliente_cnpj: empresa.cnpj,
        direcao: "saida",
        tipo: "NFS-e",
        serie: "1",
        emissao: data,
        competencia: data.slice(0, 7),
        emitente: empresa.razao_social,
        cnpj_emitente: empresa.cnpj,
        tomador,
        tomador_documento: cells[index(["cpf", "cnpj", "documento"])] || "",
        tomador_email: "",
        tomador_telefone: "",
        tomador_endereco: "",
        descricao: "NFS-e importada da planilha",
        valor,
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
      if (result.state) {
        next = result.state
        quantidade += 1
      }
    })
    if (!quantidade) {
      toast.error("Nenhuma linha válida. Use as colunas Tomador, CPF/CNPJ, Valor e Emissão.")
      return
    }
    setState(() => next)
    toast.success(`${quantidade} nota(s) importadas para a gestão fiscal.`)
  }

  async function carregarPortal() {
    const cliente = empresas.find((item) => item.id === empresaId)
    if (!cliente) {
      toast.error("Selecione a empresa das notas.")
      return
    }
    const guardado = certificadoDaEmpresa(cliente.cnpj, cliente)
    const senha = senhaCertificado || guardado?.senha || ""
    if (!arquivo && !guardado) {
      toast.error("Selecione o certificado digital A1 da empresa.")
      return
    }
    if (!senha) {
      toast.error("Informe a senha de acesso do certificado.")
      return
    }
    setBuscando(true)
    try {
      const guardadoNovo = arquivo ? await guardarCertificado(cliente.cnpj, arquivo, senha) : null
      const certificado = guardadoNovo?.base64 || guardado?.base64 || ""
      let nsu = 0
      let atual = state
      let incluidas = 0
      let atualizadas = 0
      for (let pagina = 0; pagina < 40; pagina += 1) {
        const resposta = await fetch("/api/nfse/sincronizar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ certificado, senha, cnpj: cliente.cnpj, nsu }),
        })
        const dados = await resposta.json().catch(() => null)
        if (!resposta.ok) {
          toast.error(dados?.error || "O Emissor Nacional não devolveu as notas.")
          return
        }
        const resultado = incorporarNotasPortal(atual, cliente, (dados?.notas || []) as NotaPortal[], (dados?.canceladas || []) as string[])
        atual = resultado.state
        incluidas += resultado.incluidas
        atualizadas += resultado.atualizadas
        if (dados?.completo) break
        const proximo = Number(dados?.proximoNsu) || 0
        if (proximo <= nsu) break
        nsu = proximo
      }
      setState(() => guardadoNovo ? { ...atual, clientes: atual.clientes.map((item) => item.id === cliente.id ? { ...item, certificado_nome: guardadoNovo.nome, certificado_conteudo: guardadoNovo.base64, certificado_senha: guardadoNovo.senha } : item) } : atual)
      setSenhaCertificado("")
      setCarregar(false)
      toast.success(incluidas || atualizadas ? `${incluidas} nota(s) carregada(s) do Emissor Nacional. ${atualizadas} já estavam na lista e foram atualizadas.` : "Nenhuma NFS-e transmitida foi encontrada para esta empresa.")
    } catch {
      toast.error("Não foi possível carregar as notas do Emissor Nacional.")
    } finally {
      setBuscando(false)
    }
  }

  const todas = notas.length > 0 && notas.every((nota) => marcadas.includes(nota.id))
  const colunas: { campo: typeof ordem.campo; label: string }[] = [
    { campo: "numero", label: "Nº" },
    { campo: "emissao", label: "Emissão" },
    { campo: "competencia", label: "Competência" },
    { campo: "tomador", label: "Tomador" },
    { campo: "documento", label: "CPF/CNPJ" },
    { campo: "valor", label: "Valor" },
    { campo: "situacao", label: "Status" },
  ]
  const acao = "inline-flex size-8 items-center justify-center rounded-lg border border-[#e6e8ee] bg-white text-slate-500 hover:bg-slate-50"

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Gestão fiscal</p>
          <h1 className="font-heading text-[28px] font-bold tracking-tight text-slate-950">NFS-e</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-[#e6e8ee] bg-white px-3 text-[13px] font-medium text-slate-700">
            <FileSpreadsheet className="size-3.5" />
            Importar planilha
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) void importarPlanilha(file); event.target.value = "" }} />
          </label>
          <button type="button" onClick={() => baixarExcel(marcadas.length ? notas.filter((nota) => marcadas.includes(nota.id)) : notas)} className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#e6e8ee] bg-white px-3 text-[13px] font-medium text-slate-700">
            <FileSpreadsheet className="size-3.5" />
            Excel
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-[280px] flex-1 flex-wrap items-center gap-2">
          <label className="flex h-10 min-w-[260px] flex-1 items-center gap-2 rounded-lg border border-[#e6e8ee] bg-white px-3">
            <input value={busca} onChange={(event) => setBusca(event.target.value)} placeholder="Buscar por tomador, documento, número ou chave" className="h-full w-full bg-transparent text-[13px] text-slate-700 outline-none placeholder:text-slate-400" />
            <Search className="size-4 text-slate-400" />
          </label>
          <div className="flex h-10 items-center gap-2 rounded-lg border border-[#e6e8ee] bg-white px-2 text-[13px] text-slate-500">
            <input type="date" aria-label="Emissão de" value={de} onChange={(event) => setDe(event.target.value)} className="bg-transparent outline-none" />
            <span>de</span>
            <input type="date" aria-label="Emissão até" value={ate} onChange={(event) => setAte(event.target.value)} className="bg-transparent outline-none" />
          </div>
          <select value={situacao} onChange={(event) => setSituacao(event.target.value as SituacaoNota | "")} className="h-10 rounded-lg border border-[#e6e8ee] bg-white px-3 text-[13px] text-slate-600">
            <option value="">todos</option>
            <option value="autorizada">Autorizada</option>
            <option value="cancelada">Cancelada</option>
            <option value="pendente">Pendente</option>
            <option value="rascunho">Rascunho</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => { setEmpresaId(empresaAtual?.id || empresas[0]?.id || ""); setCarregar(true) }} className="inline-flex h-10 items-center rounded-lg border border-[#e6e8ee] bg-white px-3 text-[13px] font-medium text-slate-700">Buscador de notas</button>
          <Link href="/emitir-nfse" className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#2f6bff] px-3.5 text-[13px] font-semibold text-white">
            <Plus className="size-3.5" />
            Nova NFS-e
          </Link>
        </div>
      </div>
      <section className="overflow-hidden rounded-2xl border border-[#e7e9ef] bg-white">
        {notas.length === 0 ? (
          <EmptyState title="Nenhuma NFS-e encontrada" text="Ajuste os filtros, importe uma planilha ou use o buscador de notas." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left">
              <thead className="text-[12px] text-slate-400">
                <tr className="border-b border-[#f0f2f6]">
                  <th className="w-10 px-3 py-3">
                    <input type="checkbox" checked={todas} onChange={() => setMarcadas(todas ? [] : notas.map((nota) => nota.id))} aria-label="Selecionar todas" />
                  </th>
                  {colunas.map((coluna) => (
                    <th key={coluna.campo} className="px-3 py-3 font-medium">
                      <button type="button" className="inline-flex items-center gap-1" onClick={() => alternarOrdem(coluna.campo)}>
                        {coluna.label}
                        {ordem.campo === coluna.campo && ordem.dir === "asc" ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
                      </button>
                    </th>
                  ))}
                  <th className="px-3 py-3 text-right font-semibold tracking-wide text-slate-500">AÇÕES</th>
                </tr>
              </thead>
              <tbody>
                {notas.map((nota) => (
                  <tr key={nota.id} className="border-t border-[#f3f5f8] text-[13px] text-slate-700">
                    <td className="px-3 py-3"><input type="checkbox" checked={marcadas.includes(nota.id)} onChange={() => setMarcadas((atual) => atual.includes(nota.id) ? atual.filter((id) => id !== nota.id) : [...atual, nota.id])} aria-label={`Selecionar NFS-e ${nota.numero}`} /></td>
                    <td className="px-3 py-3 font-medium text-slate-500">{nota.numero}</td>
                    <td className="px-3 py-3">{dateBR(nota.emissao)}</td>
                    <td className="px-3 py-3">{competenciaBR(nota.competencia, nota.emissao)}</td>
                    <td className="max-w-[280px] px-3 py-3">
                      <span className="flex items-center gap-2">
                        <Building2 className="size-3.5 shrink-0 text-slate-400" />
                        <span className="truncate uppercase">{nota.tomador || "Consumidor não identificado"}</span>
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-500">{formatDoc(nota.tomador_documento) || "—"}</td>
                    <td className="px-3 py-3 font-semibold text-slate-800">{money(nota.valor)}</td>
                    <td className="px-3 py-3"><span className={cn("rounded-full px-2.5 py-1 text-[12px] font-medium", tons[nota.situacao] || tons.rascunho)}>{nomes[nota.situacao] || nota.situacao}</span></td>
                    <td className="px-3 py-3">
                      <div className="flex justify-end gap-1.5">
                        {nota.situacao === "autorizada" && (
                          <button type="button" aria-label="Cancelar" title="Cancelar" className={`${acao} text-red-500`} onClick={() => { setMotivo(""); setCancelar(nota) }}>
                            <Ban className="size-3.5" />
                          </button>
                        )}
                        {nota.situacao !== "autorizada" && nota.situacao !== "cancelada" && (
                          <button
                            type="button"
                            aria-label="Transmitir"
                            title="Transmitir"
                            disabled={enviando === nota.id}
                            className={acao}
                            onClick={() => {
                              setEnviando(nota.id)
                              const result = transmitir(state, nota.id)
                              setEnviando("")
                              if (result.error || !result.state) {
                                toast.error(result.error || "Não foi possível transmitir a nota.")
                                return
                              }
                              setState(() => result.state)
                              toast.success(`NFS-e nº ${nota.numero} autorizada. O PDF e o XML estão disponíveis.`)
                            }}
                          >
                            <Plus className="size-3.5" />
                          </button>
                        )}
                        <button type="button" aria-label="Baixar PDF" title="PDF" className={acao} onClick={() => baixarDanfse(nota)}>
                          <FileText className="size-3.5" />
                        </button>
                        <button type="button" aria-label="Baixar XML" title="XML" className={acao} onClick={() => { if (!baixarXml(nota)) toast.error("O XML fica disponível depois da autorização da nota.") }}>
                          <FileText className="size-3.5" />
                        </button>
                        {nota.situacao !== "autorizada" && nota.situacao !== "cancelada" && (
                          <button type="button" aria-label="Editar" title="Editar" className={acao} onClick={() => setEditar(nota)}>
                            <FileSpreadsheet className="size-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Dialog open={carregar} onOpenChange={(open) => !buscando && setCarregar(open)}>
        <DialogContent className="border border-card-line">
          <DialogHeader><DialogTitle>Carregar notas do Emissor Nacional</DialogTitle></DialogHeader>
          <p className="text-[12px] text-muted-foreground">As NFS-e já transmitidas no portal nacional entram nesta lista com o XML oficial. O PDF é gerado a partir dessa nota.</p>
          <Field label="Empresa">
            <select className={controlClass} value={empresaId} onChange={(event) => setEmpresaId(event.target.value)}>
              <option value="">Selecione a empresa</option>
              {empresas.map((cliente) => <option key={cliente.id} value={cliente.id}>{cliente.razao_social}</option>)}
            </select>
          </Field>
          {certificadoSalvo ? (
            <p className="text-[12px] text-slate-500">Certificado salvo: {certificadoSalvo.nome}</p>
          ) : (
            <>
              <Field label="Certificado digital (.pfx ou .p12)">
                <label className="flex h-11 items-center gap-2 rounded-lg border border-card-line bg-white px-2">
                  <span className="shrink-0 rounded-md border border-card-line px-2 py-1 text-[12px] font-semibold text-slate-800">Selecionar certificado</span>
                  <span className="truncate text-[12px] text-slate-500">{arquivo?.name || "Nenhum arquivo selecionado"}</span>
                  <input className="sr-only" type="file" accept=".pfx,.p12,application/x-pkcs12" onChange={(event) => setArquivo(event.target.files?.[0] || null)} />
                </label>
              </Field>
              <Field label="Senha de acesso do certificado">
                <input className={controlClass} type="password" autoComplete="new-password" value={senhaCertificado} onChange={(event) => setSenhaCertificado(event.target.value)} />
              </Field>
            </>
          )}
          <DialogFooter>
            <Button type="button" disabled={buscando} onClick={() => void carregarPortal()}>{buscando ? "Carregando notas..." : "Carregar notas"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!cancelar} onOpenChange={(open) => !open && setCancelar(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Cancelar NFS-e nº {cancelar?.numero}</DialogTitle></DialogHeader>
          <p className="text-[12px] text-muted-foreground">Nesta cópia o cancelamento só muda o registro local. No sistema original ele gera evento no ambiente nacional e não pode ser desfeito.</p>
          <Field label="Motivo do cancelamento"><textarea className={`${controlClass} h-24 py-2`} value={motivo} onChange={(event) => setMotivo(event.target.value)} placeholder="Ex.: valor incorreto na prestação do serviço" /></Field>
          <DialogFooter>
            <Button
              variant="destructive"
              onClick={() => {
                if (!cancelar) return
                const result = cancelarNota(state, cancelar.id, motivo)
                if (result.error || !result.state) {
                  toast.error(result.error || "Não foi possível cancelar a nota.")
                  return
                }
                setState(() => result.state)
                toast.success(`NFS-e nº ${cancelar.numero} cancelada.`)
                setCancelar(null)
              }}
            >
              Cancelar nota
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!excluir} onOpenChange={(open) => !open && setExcluir(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Excluir NFS-e nº {excluir?.numero}</DialogTitle></DialogHeader>
          <p className="text-[12px] text-muted-foreground">O registro será removido desta cópia. Notas autorizadas precisam ser canceladas antes.</p>
          <DialogFooter>
            <Button
              variant="destructive"
              onClick={() => {
                if (!excluir) return
                const result = excluirNota(state, excluir.id)
                if (result.error || !result.state) {
                  toast.error(result.error || "Não foi possível excluir a nota.")
                  return
                }
                setState(() => result.state)
                toast.success(`NFS-e nº ${excluir.numero} excluída.`)
                setExcluir(null)
              }}
            >
              Excluir registro
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <EditarNota nota={editar} onClose={() => setEditar(null)} />
    </div>
  )
}

function EditarNota({ nota, onClose }: { nota: Nota | null; onClose: () => void }) {
  const { state, setState } = useStore()
  const [form, setForm] = useState({ tomador: "", documento: "", descricao: "", valor: "", iss: "" })
  useEffect(() => {
    if (!nota) return
    setForm({
      tomador: nota.tomador,
      documento: nota.tomador_documento,
      descricao: nota.descricao,
      valor: String(nota.valor),
      iss: String(nota.iss_aliquota),
    })
  }, [nota])
  return (
    <Dialog open={!!nota} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Editar NFS-e nº {nota?.numero}</DialogTitle></DialogHeader>
        <p className="text-[12px] text-muted-foreground">Ajuste os dados antes da transmissão. Depois de autorizada, a nota só pode ser cancelada.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Tomador"><input className={controlClass} value={form.tomador} onChange={(event) => setForm({ ...form, tomador: event.target.value })} /></Field>
          <Field label="CPF/CNPJ"><input className={controlClass} value={form.documento} onChange={(event) => setForm({ ...form, documento: event.target.value })} /></Field>
          <Field label="Descrição" className="sm:col-span-2"><textarea className={`${controlClass} h-20 py-2`} value={form.descricao} onChange={(event) => setForm({ ...form, descricao: event.target.value })} /></Field>
          <Field label="Valor"><input className={controlClass} value={form.valor} onChange={(event) => setForm({ ...form, valor: event.target.value })} /></Field>
          <Field label="Alíquota ISS"><input className={controlClass} value={form.iss} onChange={(event) => setForm({ ...form, iss: event.target.value })} /></Field>
        </div>
        <DialogFooter>
          <Button
            onClick={() => {
              if (!nota) return
              const valor = Number(String(form.valor).replace(",", "."))
              if (!form.descricao.trim() || valor <= 0) {
                toast.error("Informe a descrição e um valor maior que zero.")
                return
              }
              const result = atualizarNota(state, nota.id, {
                tomador: form.tomador,
                tomador_documento: form.documento,
                descricao: form.descricao,
                valor,
                iss_aliquota: Number(form.iss) || 0,
              })
              if (result.error || !result.state) {
                toast.error(result.error || "Não foi possível salvar as alterações.")
                return
              }
              setState(() => result.state)
              toast.success(`NFS-e nº ${nota.numero} atualizada.`)
              onClose()
            }}
          >
            Salvar alterações
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
