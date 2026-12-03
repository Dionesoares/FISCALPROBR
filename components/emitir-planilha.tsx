"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Download, FileSpreadsheet, Plus } from "lucide-react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { certificadoDaEmpresa } from "@/lib/certificado-sessao"
import { clientesDoEscritorio, criarNota, currentUser, empresaEmFoco, proximoNumero, uid } from "@/lib/domain"
import { digits, parseMoney, todayISO } from "@/lib/format"
import { lerPlanilhaNfse, type LinhaPlanilha } from "@/lib/planilha-nfse"
import { useStore } from "@/lib/store"
import type { Cliente, ServicoLote } from "@/lib/types"

const campo =
  "h-11 w-full rounded-lg border-2 border-[#5b9cf5] bg-white px-3 text-[14px] text-slate-800 outline-none placeholder:text-slate-400 focus:border-[#2f6bff]"

export function EmitirPlanilha({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { state, setState } = useStore()
  const router = useRouter()
  const usuario = currentUser(state)
  const foco = empresaEmFoco(state)
  const carteira = clientesDoEscritorio(state).filter((item) => !item.arquivado)
  const [escolha, setEscolha] = useState("")
  const empresa = foco || carteira.find((item) => item.id === escolha) || (carteira.length === 1 ? carteira[0] : null)
  const servicos = empresa?.servicos_lote || []
  const [servicoId, setServicoId] = useState("")
  const servico = servicos.find((item) => item.id === servicoId) || servicos[0] || null
  const [arquivoNome, setArquivoNome] = useState("")
  const [linhas, setLinhas] = useState<LinhaPlanilha[]>([])
  const [servicosAberto, setServicosAberto] = useState(false)
  const [emitindo, setEmitindo] = useState(false)
  const [aliquota, setAliquota] = useState("")
  const validas = useMemo(() => linhas.filter((linha) => linha.nome && linha.valor > 0 && (linha.documento.length === 11 || linha.documento.length === 14)), [linhas])

  function fechar(proximo: boolean) {
    if (!proximo) {
      setArquivoNome("")
      setLinhas([])
    }
    onOpenChange(proximo)
  }

  async function selecionar(file: File) {
    try {
      const lidas = await lerPlanilhaNfse(await file.arrayBuffer(), file.name)
      setArquivoNome(file.name)
      setLinhas(lidas)
      if (!lidas.length) toast.error("A planilha não tem notas. Use as colunas CPF_CNPJ, NOME, EMAIL, VALOR e DESCRICAO.")
    } catch {
      toast.error("Não foi possível ler a planilha. Use o modelo .xlsx ou um arquivo .csv.")
    }
  }

  async function emitir() {
    if (!empresa) {
      toast.error("Selecione a empresa que vai emitir as notas.")
      return
    }
    if (!servico || digits(servico.codigo).length !== 6) {
      toast.error("Crie um serviço com o código de tributação de 6 dígitos.")
      setServicosAberto(true)
      return
    }
    if (!validas.length) {
      toast.error("Selecione uma planilha com ao menos uma nota válida.")
      return
    }
    if (!empresa.cidade || !empresa.uf || digits(empresa.cep).length !== 8 || !empresa.logradouro) {
      toast.error("Complete o CEP, o logradouro, a cidade e a UF da empresa antes de emitir o lote.")
      return
    }
    const aliquotaSimples = parseMoney(aliquota)
    if (empresa.regime === "simples" && (!(aliquotaSimples > 0) || aliquotaSimples >= 100)) {
      toast.error("Informe a alíquota aproximada do Simples Nacional.")
      return
    }
    const guardado = certificadoDaEmpresa(empresa.cnpj, empresa)
    if (!guardado?.base64 || !guardado.senha) {
      toast.error("Salve o certificado digital A1 desta empresa antes de emitir o lote.")
      return
    }
    setEmitindo(true)
    let atual = state
    let autorizadas = 0
    const falhas: string[] = []
    try {
      for (const linha of validas) {
        const numero = proximoNumero(atual, empresa.cnpj)
        const descricao = linha.descricao.trim() || servico.descricao.trim() || servico.nome
        const resposta = await fetch("/api/nfse/emitir", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            certificado: guardado.base64,
            senha: guardado.senha,
            numero,
            cnpj: empresa.cnpj,
            im: empresa.im,
            regime: empresa.regime,
            cidade: empresa.cidade,
            uf: empresa.uf,
            tomador: linha.nome,
            documento: linha.documento,
            email: linha.email,
            cep: empresa.cep,
            logradouro: empresa.logradouro,
            numeroEndereco: empresa.numero || "S/N",
            bairro: empresa.bairro || "Centro",
            municipio: empresa.cidade,
            ufTomador: empresa.uf,
            descricao,
            codigo: servico.codigo,
            nbs: servico.nbs,
            indicador: servico.indicador,
            valor: linha.valor,
            iss: 2,
            aliquotaSimples,
            issTributacao: "1",
            issRetencao: "1",
            ibs: true,
            cstIbs: "000",
            classificacao: "000001",
          }),
        })
        const dados = await resposta.json().catch(() => null)
        if (!resposta.ok || !dados?.chave || !dados?.xml) {
          falhas.push(`${linha.nome}: ${dados?.error || "o ambiente nacional não autorizou a nota"}`)
          break
        }
        const result = criarNota(atual, {
          cliente_email: empresa.email,
          cliente_nome: empresa.razao_social,
          cliente_cnpj: empresa.cnpj,
          direcao: "saida",
          tipo: "NFS-e",
          serie: "00001",
          numero: String(dados.numero || numero),
          emissao: todayISO(),
          competencia: todayISO().slice(0, 7),
          emitente: empresa.razao_social,
          cnpj_emitente: empresa.cnpj,
          tomador: linha.nome,
          tomador_documento: linha.documento,
          tomador_email: linha.email,
          tomador_telefone: "",
          tomador_endereco: [empresa.logradouro, empresa.numero, empresa.bairro, empresa.cidade, empresa.uf, empresa.cep].filter(Boolean).join(", "),
          descricao,
          valor: linha.valor,
          codigo_tributacao_nacional: servico.codigo,
          nbs: servico.nbs,
          iss_aliquota: empresa.regime === "simples" ? aliquotaSimples : 2,
          iss_tributacao: "1",
          iss_retencao: "1",
          cst_pis_cofins: "01",
          pis_cofins_retencao: "0",
          ibs_cbs: true,
          cst_ibs_cbs: "000",
          classificacao_tributaria: "000001",
          municipio_prestacao: `${empresa.cidade}/${empresa.uf}`,
          enviado_email: false,
          enviado_whatsapp: false,
          repetir_mensal: false,
        })
        if (result.error || !result.state || !result.nota) {
          falhas.push(`${linha.nome}: ${result.error || "não foi possível registrar a nota"}`)
          break
        }
        atual = {
          ...result.state,
          notas: result.state.notas.map((nota) => nota.id === result.nota?.id ? { ...nota, situacao: "autorizada", chave: String(dados.chave), protocolo: String(dados.protocolo || dados.chave), transmitida_em: new Date().toISOString(), xml_conteudo: String(dados.xml) } : nota),
        }
        autorizadas += 1
      }
      if (autorizadas) setState(() => atual)
      if (autorizadas && !falhas.length) {
        toast.success(`${autorizadas} NFS-e autorizada(s). O PDF e o XML estão em Últimas emissões.`)
        fechar(false)
        router.push("/dashboard")
      } else if (autorizadas) toast.error(`${autorizadas} nota(s) autorizada(s). A emissão parou: ${falhas[0]}`)
      else toast.error(falhas[0] || "Nenhuma nota foi autorizada.")
    } catch {
      if (autorizadas) setState(() => atual)
      toast.error("A transmissão do lote foi interrompida.")
    } finally {
      setEmitindo(false)
    }
  }

  const nomeEmpresa = empresa?.razao_social || (usuario ? "Selecione a empresa" : "Empresa")

  return (
    <>
      <Dialog open={open} onOpenChange={fechar}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-[18px] text-slate-900">Emitir notas por planilha</DialogTitle>
            <p className="text-[13px] text-slate-500">{nomeEmpresa} · Colunas: CPF_CNPJ, NOME, EMAIL, VALOR, DESCRICAO</p>
          </DialogHeader>
          {!foco && carteira.length > 1 && (
            <select value={empresa?.id || ""} onChange={(event) => setEscolha(event.target.value)} className={campo} aria-label="Empresa emitente">
              <option value="">Selecione a empresa</option>
              {carteira.map((item) => (
                <option key={item.id} value={item.id}>{item.razao_social}</option>
              ))}
            </select>
          )}
          <a href="/modelo-emissao-nfse.xlsx" download className="inline-flex h-10 w-fit items-center gap-2 rounded-lg border border-[#c9d8ff] bg-white px-3 text-[13px] font-medium text-[#2f6bff] hover:bg-[#f4f8ff]">
            <Download className="size-4" />
            Baixar modelo de planilha
          </a>
          <div className="rounded-xl border border-dashed border-[#d5dbe8] p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13px] font-medium text-slate-700">Serviço pré-definido</p>
              <button type="button" onClick={() => setServicosAberto(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e6e8ee] bg-white px-3 text-[13px] font-medium text-slate-700 hover:bg-slate-50">
                <Plus className="size-3.5" />
                Criar serviço
              </button>
            </div>
            {servicos.length === 0 ? (
              <p className="mt-3 text-[13px] text-slate-500">Nenhum serviço cadastrado para esta empresa.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {servicos.map((item) => (
                  <label key={item.id} className="flex cursor-pointer items-start gap-2 rounded-lg border border-[#e6e8ee] bg-white px-3 py-2 text-[13px]">
                    <input type="radio" name="servico-lote" className="mt-0.5" checked={(servico?.id || "") === item.id} onChange={() => setServicoId(item.id)} />
                    <span>
                      <span className="block font-medium text-slate-800">{item.nome}</span>
                      <span className="block text-slate-500">{item.codigo || "sem código"}{item.descricao ? ` · ${item.descricao}` : ""}</span>
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>
          <p className="text-[13px] leading-5 text-slate-500">Os códigos do serviço valem para todas as linhas. A DESCRICAO da planilha, se preenchida, substitui a do serviço.</p>
          {empresa?.regime === "simples" && (
            <label className="block text-[13px] text-slate-600">
              Alíquota aproximada do Simples Nacional (%)
              <input value={aliquota} onChange={(event) => setAliquota(event.target.value)} inputMode="decimal" placeholder="Ex.: 6,00" className={`${campo} mt-1`} />
            </label>
          )}
          <label className="inline-flex h-10 w-fit cursor-pointer items-center gap-2 rounded-lg border border-[#e6e8ee] bg-white px-3 text-[13px] font-medium text-slate-700 hover:bg-slate-50">
            <FileSpreadsheet className="size-4" />
            {arquivoNome ? arquivoNome : "Selecionar planilha (.xlsx ou .csv)"}
            <input type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) void selecionar(file); event.target.value = "" }} />
          </label>
          <button type="button" disabled={emitindo || validas.length === 0} onClick={() => void emitir()} className="h-11 w-full rounded-lg bg-[#8eafff] text-[14px] font-semibold text-white enabled:bg-[#2f6bff] enabled:hover:bg-[#2458d6] disabled:cursor-not-allowed">
            {emitindo ? "Emitindo no ambiente nacional..." : `Emitir ${validas.length} nota(s) do arquivo`}
          </button>
        </DialogContent>
      </Dialog>
      <ServicosPredefinidos open={servicosAberto} onOpenChange={setServicosAberto} empresa={empresa} />
    </>
  )
}

function ServicosPredefinidos({ open, onOpenChange, empresa }: { open: boolean; onOpenChange: (open: boolean) => void; empresa: Cliente | null }) {
  const { setState } = useStore()
  const [nome, setNome] = useState("")
  const [descricao, setDescricao] = useState("")
  const [codigo, setCodigo] = useState("")
  const [nbs, setNbs] = useState("")
  const [indicador, setIndicador] = useState("")
  const servicos = empresa?.servicos_lote || []

  function adicionar() {
    if (!empresa) {
      toast.error("Selecione a empresa antes de criar o serviço.")
      return
    }
    if (!nome.trim()) {
      toast.error("Informe o nome do serviço.")
      return
    }
    if (digits(codigo).length !== 6) {
      toast.error("O código de tributação precisa ter 6 dígitos.")
      return
    }
    if (nbs.trim() && digits(nbs).length !== 9) {
      toast.error("O NBS precisa ter 9 dígitos.")
      return
    }
    if (indicador.trim() && digits(indicador).length !== 6) {
      toast.error("O indicador da operação precisa ter 6 dígitos.")
      return
    }
    const servico: ServicoLote = { id: uid("srv"), nome: nome.trim(), descricao: descricao.trim(), codigo: digits(codigo), nbs: digits(nbs), indicador: digits(indicador) }
    setState((atual) => ({
      ...atual,
      clientes: atual.clientes.map((item) => item.id === empresa.id ? { ...item, servicos_lote: [...(item.servicos_lote || []), servico] } : item),
    }))
    setNome("")
    setDescricao("")
    setCodigo("")
    setNbs("")
    setIndicador("")
    toast.success("Serviço adicionado para esta empresa.")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-[18px] text-slate-900">Serviços pré-definidos{empresa ? ` · ${empresa.razao_social}` : ""}</DialogTitle>
        </DialogHeader>
        <label className="block text-[13px] text-slate-600">
          Nome do serviço *
          <input value={nome} onChange={(event) => setNome(event.target.value)} placeholder="Ex.: Honorários contábeis" className={`${campo} mt-1`} />
        </label>
        <label className="block text-[13px] text-slate-600">
          Descrição do serviço
          <textarea value={descricao} onChange={(event) => setDescricao(event.target.value)} className="mt-1 min-h-24 w-full rounded-lg border-2 border-[#5b9cf5] bg-white px-3 py-2 text-[14px] text-slate-800 outline-none focus:border-[#2f6bff]" />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-[13px] text-slate-600">
            Código de Tributação
            <input value={codigo} onChange={(event) => setCodigo(event.target.value)} inputMode="numeric" className={`${campo} mt-1`} />
          </label>
          <label className="block text-[13px] text-slate-600">
            NBS
            <input value={nbs} onChange={(event) => setNbs(event.target.value)} inputMode="numeric" className={`${campo} mt-1`} />
          </label>
        </div>
        <label className="block text-[13px] text-slate-600">
          Indicador da operação
          <input value={indicador} onChange={(event) => setIndicador(event.target.value)} inputMode="numeric" className={`${campo} mt-1`} />
        </label>
        <div className="flex justify-end">
          <button type="button" onClick={adicionar} className="h-10 rounded-lg bg-[#2f6bff] px-4 text-[14px] font-semibold text-white hover:bg-[#2458d6]">
            Adicionar serviço
          </button>
        </div>
        {servicos.length === 0 ? (
          <p className="text-[13px] text-slate-500">Nenhum serviço cadastrado ainda.</p>
        ) : (
          <ul className="space-y-2">
            {servicos.map((item) => (
              <li key={item.id} className="rounded-lg border border-[#e6e8ee] px-3 py-2 text-[13px] text-slate-700">
                <span className="font-medium">{item.nome}</span>
                <span className="block text-slate-500">{[item.codigo, item.nbs, item.indicador, item.descricao].filter(Boolean).join(" · ")}</span>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  )
}
