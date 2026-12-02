"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/bits"
import { buscarServicos } from "@/lib/catalog"
import { abrirCertificado } from "@/lib/certificado"
import { certificadoDaEmpresa, guardarCertificado } from "@/lib/certificado-sessao"
import { criarNota, currentUser, empresaEmFoco, proximoNumero } from "@/lib/domain"
import { dateBR, digits, formatDoc, money, todayISO } from "@/lib/format"
import { useStore } from "@/lib/store"

type Form = {
  semTomador: boolean
  tomador: string
  documento: string
  email: string
  telefone: string
  im: string
  cep: string
  logradouro: string
  numero: string
  complemento: string
  bairro: string
  municipio: string
  uf: string
  servico: string
  descricao: string
  codigo: string
  nbs: string
  valor: string
  iss: string
  aliquotaSimples: string
  issTributacao: string
  issRetencao: string
  cstPis: string
  retencaoPis: string
  ibs: boolean
  cstIbs: string
  classificacao: string
  repetir: boolean
}

const campo =
  "h-9 w-full rounded-lg border border-[#5b9cf5] bg-card px-2.5 text-[13px] outline-none transition placeholder:text-muted-foreground/70 focus:border-[#2f6bff] focus:ring-2 focus:ring-[#5b9cf5]/30"

const inicial: Form = {
  semTomador: false,
  tomador: "",
  documento: "",
  email: "",
  telefone: "",
  im: "",
  cep: "",
  logradouro: "",
  numero: "",
  complemento: "",
  bairro: "",
  municipio: "",
  uf: "TO",
  servico: "",
  descricao: "",
  codigo: "",
  nbs: "",
  valor: "",
  iss: "2",
  aliquotaSimples: "",
  issTributacao: "1",
  issRetencao: "1",
  cstPis: "01",
  retencaoPis: "0",
  ibs: true,
  cstIbs: "000",
  classificacao: "000001",
  repetir: false,
}

export default function EmitirPage() {
  const { state, setState } = useStore()
  const router = useRouter()
  const user = currentUser(state)
  const empresa = empresaEmFoco(state)
  const empresas = user?.role === "admin" ? state.clientes.filter((item) => !item.arquivado) : state.clientes.filter((item) => item.id === user?.clienteId)
  const [empresaId, setEmpresaId] = useState(empresa?.id || empresas[0]?.id || "")
  const emitente = state.clientes.find((item) => item.id === empresaId) || null
  const [step, setStep] = useState(0)
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [senhaCertificado, setSenhaCertificado] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [salvandoCertificado, setSalvandoCertificado] = useState(false)
  const [form, setForm] = useState<Form>(inicial)
  const [busca, setBusca] = useState("")
  const servicos = useMemo(() => buscarServicos(busca || form.servico).slice(0, 8), [busca, form.servico])
  const recentes = state.notas.filter((nota) => nota.tipo === "NFS-e" && nota.direcao === "saida" && (!emitente || nota.cliente_email === emitente.email)).slice(0, 6)
  const valor = Number(String(form.valor).replace(/\./g, "").replace(",", ".")) || 0

  function set<K extends keyof Form>(key: K, value: Form[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function buscarCep() {
    const cep = digits(form.cep)
    if (cep.length !== 8) return
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
      const data = await response.json()
      if (data.erro) throw new Error("cep")
      setForm((current) => ({
        ...current,
        logradouro: data.logradouro || current.logradouro,
        bairro: data.bairro || current.bairro,
        municipio: data.localidade || current.municipio,
        uf: data.uf || current.uf,
      }))
    } catch {
      toast.error("Não foi possível consultar o CEP agora.")
    }
  }

  async function emitir() {
    if (!emitente) {
      toast.error("Selecione a empresa que vai emitir a nota.")
      return
    }
    if (!form.servico || valor <= 0) {
      toast.error("Informe o serviço prestado e o valor.")
      return
    }
    if (!form.semTomador && (!form.tomador || digits(form.documento).length < 11)) {
      toast.error("Informe a razão social e o CPF/CNPJ do tomador.")
      return
    }
    if (!emitente.cidade || !emitente.uf) {
      toast.error("Informe a cidade e a UF da empresa emitente.")
      return
    }
    if (emitente.regime === "simples" && (!(numeroBR(form.aliquotaSimples) > 0) || numeroBR(form.aliquotaSimples) >= 100)) {
      toast.error("Informe a alíquota aproximada do Simples Nacional.")
      return
    }
    const guardado = certificadoDaEmpresa(emitente.cnpj, emitente)
    const senha = senhaCertificado || guardado?.senha || ""
    if (!arquivo && !guardado) {
      toast.error("Selecione o certificado digital A1 da empresa.")
      return
    }
    if (!senha) {
      toast.error("Informe a senha de acesso do certificado.")
      return
    }
    const endereco = [form.logradouro, form.numero, form.complemento, form.bairro, form.municipio, form.uf, form.cep].filter(Boolean).join(", ")
    const numero = proximoNumero(state, emitente.cnpj)
    setEnviando(true)
    try {
      const guardadoNovo = arquivo ? await guardarCertificado(emitente.cnpj, arquivo, senha) : null
      const certificado = guardadoNovo?.base64 || guardado?.base64 || ""
      const resposta = await fetch("/api/nfse/emitir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          certificado,
          senha,
          numero,
          cnpj: emitente.cnpj,
          im: emitente.im,
          regime: emitente.regime,
          cidade: emitente.cidade,
          uf: emitente.uf,
          semTomador: form.semTomador,
          tomador: form.tomador,
          documento: form.documento,
          email: form.email,
          telefone: form.telefone,
          cep: form.cep,
          logradouro: form.logradouro,
          numeroEndereco: form.numero,
          bairro: form.bairro,
          municipio: form.municipio,
          ufTomador: form.uf,
          descricao: `${form.servico}${form.descricao ? ` · ${form.descricao}` : ""}`,
          codigo: form.codigo,
          nbs: form.nbs,
          valor,
          iss: Number(form.iss) || 0,
          aliquotaSimples: numeroBR(form.aliquotaSimples),
          issTributacao: form.issTributacao,
          issRetencao: form.issRetencao,
          ibs: form.ibs,
          cstIbs: form.cstIbs,
          classificacao: form.classificacao,
        }),
      })
      const dados = await resposta.json().catch(() => null)
      if (!resposta.ok || !dados?.chave || !dados?.xml) {
        toast.error(dados?.error || "O ambiente nacional não autorizou a NFS-e.")
        return
      }
      const result = criarNota(state, {
      cliente_email: emitente.email,
      cliente_nome: emitente.razao_social,
      cliente_cnpj: emitente.cnpj,
      direcao: "saida",
      tipo: "NFS-e",
      serie: "00001",
      numero,
      emissao: todayISO(),
      competencia: todayISO().slice(0, 7),
      emitente: emitente.razao_social,
      cnpj_emitente: emitente.cnpj,
      tomador: form.semTomador ? "Consumidor não identificado" : form.tomador,
      tomador_documento: form.semTomador ? "" : digits(form.documento),
      tomador_email: form.semTomador ? "" : form.email,
      tomador_telefone: form.semTomador ? "" : form.telefone,
      tomador_endereco: form.semTomador ? "" : endereco,
      descricao: `${form.servico}${form.descricao ? ` · ${form.descricao}` : ""}`,
      valor,
      codigo_tributacao_nacional: form.codigo,
      nbs: form.nbs,
      iss_aliquota: Number(form.iss) || 0,
      iss_tributacao: form.issTributacao,
      iss_retencao: form.issRetencao,
      cst_pis_cofins: form.cstPis,
      pis_cofins_retencao: form.retencaoPis,
      ibs_cbs: form.ibs,
      cst_ibs_cbs: form.cstIbs,
      classificacao_tributaria: form.classificacao,
      municipio_prestacao: form.municipio ? `${form.municipio}/${form.uf}` : `${emitente.cidade}/${emitente.uf}`,
      enviado_email: false,
      enviado_whatsapp: false,
      repetir_mensal: form.repetir,
    })
      if (result.error || !result.state || !result.nota) {
        toast.error(result.error || "Não foi possível registrar a nota.")
        return
      }
      const autorizada = {
        ...result.nota,
        situacao: "autorizada" as const,
        chave: String(dados.chave),
        protocolo: String(dados.protocolo || dados.chave),
        transmitida_em: new Date().toISOString(),
        xml_conteudo: String(dados.xml),
      }
      setState(() => ({
        ...result.state,
        clientes: guardadoNovo
          ? result.state.clientes.map((cliente) => cliente.id === emitente.id ? { ...cliente, certificado_nome: guardadoNovo.nome, certificado_conteudo: guardadoNovo.base64, certificado_senha: guardadoNovo.senha } : cliente)
          : result.state.clientes,
        notas: result.state.notas.map((nota) => (nota.id === autorizada.id ? autorizada : nota)),
      }))
      setSenhaCertificado("")
      toast.success(`NFS-e nº ${autorizada.numero} autorizada no ambiente nacional.`)
      router.push("/notas-emitidas")
    } catch {
      toast.error("Não foi possível transmitir a NFS-e ao ambiente nacional.")
    } finally {
      setEnviando(false)
    }
  }

  async function salvarCertificadoEmpresa() {
    if (!emitente) {
      toast.error("Selecione a empresa que vai emitir a nota.")
      return
    }
    if (!arquivo) {
      toast.error("Selecione o certificado digital A1 (.pfx ou .p12).")
      return
    }
    if (!senhaCertificado) {
      toast.error("Informe a senha de acesso do certificado.")
      return
    }
    setSalvandoCertificado(true)
    try {
      const aberto = await abrirCertificado(arquivo, senhaCertificado)
      const guardado = await guardarCertificado(emitente.cnpj, arquivo, senhaCertificado)
      setState((current) => ({
        ...current,
        clientes: current.clientes.map((cliente) => cliente.id === emitente.id ? {
          ...cliente,
          certificado_nome: guardado.nome,
          certificado_validade: aberto.validade,
          certificado_conteudo: guardado.base64,
          certificado_senha: guardado.senha,
        } : cliente),
      }))
      setArquivo(null)
      setSenhaCertificado("")
      toast.success(`Certificado de ${aberto.titular} salvo nesta empresa. As próximas emissões usam esse arquivo.`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar o certificado.")
    } finally {
      setSalvandoCertificado(false)
    }
  }

  function numeroBR(texto: string) {
    const limpo = texto.trim()
    if (!limpo) return 0
    if (limpo.includes(",")) return Number(limpo.replace(/\./g, "").replace(",", ".")) || 0
    return Number(limpo) || 0
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
      <section className="rounded-xl border border-card-line bg-card p-4">
        <div className="mb-4 flex gap-2 text-[12px]">
          {["Emitente", "Tomador", "Serviço", "Revisão"].map((label, index) => (
            <button key={label} type="button" onClick={() => setStep(index)} className={`rounded-full border border-card-line px-3 py-1 ${step === index ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
              {index + 1}. {label}
            </button>
          ))}
        </div>
        {step === 0 && (
          <Field label="Empresa emitente">
            <select className={campo} value={empresaId} onChange={(event) => setEmpresaId(event.target.value)}>
              <option value="">Selecione a empresa</option>
              {empresas.map((item) => (
                <option key={item.id} value={item.id}>{item.razao_social} · certificado até {dateBR(item.certificado_validade)}</option>
              ))}
            </select>
            {!empresas.length && <p className="mt-2 text-[12px] text-muted-foreground">Nenhuma empresa vinculada ao seu acesso.</p>}
          </Field>
        )}
        {step === 1 && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex items-center gap-2 text-[13px] sm:col-span-2">
              <input type="checkbox" checked={form.semTomador} onChange={(event) => set("semTomador", event.target.checked)} />
              Emitir sem tomador (consumidor não identificado)
            </label>
            {!form.semTomador && (
              <>
                <Field label="Razão social / nome"><input className={campo} value={form.tomador} onChange={(event) => set("tomador", event.target.value)} /></Field>
                <Field label="CPF/CNPJ"><input className={campo} value={form.documento} onChange={(event) => set("documento", event.target.value)} /></Field>
                <Field label="E-mail"><input className={campo} value={form.email} onChange={(event) => set("email", event.target.value)} /></Field>
                <Field label="Telefone"><input className={campo} value={form.telefone} onChange={(event) => set("telefone", event.target.value)} /></Field>
                <Field label="Inscrição municipal"><input className={campo} value={form.im} onChange={(event) => set("im", event.target.value)} /></Field>
                <Field label="CEP">
                  <div className="flex gap-2">
                    <input className={campo} value={form.cep} onChange={(event) => set("cep", event.target.value)} />
                    <Button type="button" variant="outline" onClick={buscarCep}>Buscar</Button>
                  </div>
                </Field>
                <Field label="Logradouro" className="sm:col-span-2"><input className={campo} value={form.logradouro} onChange={(event) => set("logradouro", event.target.value)} /></Field>
                <Field label="Número"><input className={campo} value={form.numero} onChange={(event) => set("numero", event.target.value)} /></Field>
                <Field label="Bairro"><input className={campo} value={form.bairro} onChange={(event) => set("bairro", event.target.value)} /></Field>
                <Field label="Município"><input className={campo} value={form.municipio} onChange={(event) => set("municipio", event.target.value)} /></Field>
                <Field label="UF"><input className={campo} value={form.uf} onChange={(event) => set("uf", event.target.value)} /></Field>
              </>
            )}
          </div>
        )}
        {step === 2 && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Serviço prestado" className="sm:col-span-2">
              <input className={campo} placeholder="Digite para buscar" value={busca || form.servico} onChange={(event) => { setBusca(event.target.value); set("servico", event.target.value) }} />
              <div className="mt-1 max-h-36 overflow-auto rounded-lg border border-card-line">
                {servicos.map((servico) => (
                  <button
                    key={servico.codigo}
                    type="button"
                    className="block w-full border-b border-card-line px-2 py-1.5 text-left text-[12px] last:border-b-0 hover:bg-muted"
                    onClick={() => {
                      set("servico", servico.descricao)
                      set("codigo", servico.codigo)
                      set("nbs", servico.nbs)
                      setBusca("")
                      toast.success(`Código ${servico.codigo} e NBS ${servico.nbs} aplicados.`)
                    }}
                  >
                    {servico.descricao} · {servico.codigo}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Descrição" className="sm:col-span-2"><textarea className={`${campo} h-20 py-2`} value={form.descricao} onChange={(event) => set("descricao", event.target.value)} /></Field>
            <Field label="Código de tributação nacional"><input className={campo} value={form.codigo} onChange={(event) => set("codigo", event.target.value)} /></Field>
            <Field label="NBS"><input className={campo} value={form.nbs} onChange={(event) => set("nbs", event.target.value)} /></Field>
            <Field label="Valor do serviço (R$)"><input className={campo} value={form.valor} onChange={(event) => set("valor", event.target.value)} /></Field>
            <Field label="Alíquota ISS (%)"><input className={campo} value={form.iss} onChange={(event) => set("iss", event.target.value)} /></Field>
            {emitente?.regime === "simples" && (
              <Field label="Alíquota do Simples Nacional (%)"><input className={campo} value={form.aliquotaSimples} placeholder="Ex.: 6,00" onChange={(event) => set("aliquotaSimples", event.target.value)} /></Field>
            )}
            <Field label="Tributação do ISSQN">
              <select className={campo} value={form.issTributacao} onChange={(event) => set("issTributacao", event.target.value)}>
                <option value="1">1 - Operação tributável</option>
                <option value="3">3 - Exportação de serviço</option>
                <option value="4">4 - Não incidência</option>
              </select>
            </Field>
            <Field label="Retenção do ISSQN">
              <select className={campo} value={form.issRetencao} onChange={(event) => set("issRetencao", event.target.value)}>
                <option value="1">1 - Não retido</option>
                <option value="2">2 - Retido pelo tomador</option>
                <option value="3">3 - Retido pelo intermediário</option>
              </select>
            </Field>
            <Field label="CST PIS/COFINS"><input className={campo} value={form.cstPis} onChange={(event) => set("cstPis", event.target.value)} /></Field>
            <Field label="CST IBS/CBS"><input className={campo} value={form.cstIbs} onChange={(event) => set("cstIbs", event.target.value)} /></Field>
            <label className="flex items-center gap-2 text-[13px] sm:col-span-2">
              <input type="checkbox" checked={form.ibs} onChange={(event) => set("ibs", event.target.checked)} /> Informar IBS / CBS na nota
            </label>
            <label className="flex items-center gap-2 text-[13px] sm:col-span-2">
              <input type="checkbox" checked={form.repetir} onChange={(event) => set("repetir", event.target.checked)} /> Repetir esta nota todo mês
            </label>
          </div>
        )}
        {step === 3 && (
          <div className="space-y-2 text-[13px]">
            <p><strong>Emitente:</strong> {emitente?.razao_social || "Não selecionado"}</p>
            <p><strong>Tomador:</strong> {form.semTomador ? "Consumidor não identificado" : form.tomador || "Não informado"}</p>
            <p><strong>Documento:</strong> {form.semTomador ? "—" : formatDoc(form.documento)}</p>
            <p><strong>Serviço:</strong> {form.servico || "Não informado"}</p>
            <p><strong>Valor:</strong> {money(valor)} · ISS {form.iss}%{emitente?.regime === "simples" ? ` · Simples Nacional ${form.aliquotaSimples || "—"}%` : ""}</p>
            <p><strong>Código:</strong> {form.codigo || "—"} · NBS {form.nbs || "—"}</p>
            <p className="text-[12px] text-muted-foreground">Ao emitir, a DPS é assinada com o certificado digital e enviada ao ambiente nacional. O painel do Emissor Nacional não é aberto. A nota só fica autorizada quando a Receita Federal devolver a chave.</p>
            <div className="rounded-xl border border-card-line bg-white p-3">
              <p className="text-[12px] font-semibold text-slate-800">Certificado digital da empresa</p>
              <p className="mt-1 text-[12px] text-slate-500">{emitente && certificadoDaEmpresa(emitente.cnpj, emitente) ? `Certificado salvo: ${certificadoDaEmpresa(emitente.cnpj, emitente)?.nome}. A emissão usa esse arquivo sem novo envio.` : "Selecione o arquivo A1, informe a senha e salve o certificado nesta empresa."}</p>
              <label className="mt-2 flex h-11 items-center gap-2 rounded-lg border border-[#5b9cf5] bg-white px-2">
                <span className="shrink-0 rounded-md border border-[#5b9cf5] px-2 py-1 text-[12px] font-semibold text-slate-800">Selecionar certificado</span>
                <span className="truncate text-[12px] text-slate-500">{arquivo?.name || "Nenhum arquivo selecionado"}</span>
                <input className="sr-only" type="file" accept=".pfx,.p12,application/x-pkcs12" onChange={(event) => setArquivo(event.target.files?.[0] || null)} />
              </label>
              <input className={`${campo} mt-2`} type="password" autoComplete="new-password" placeholder="Senha de acesso do certificado" value={senhaCertificado} onChange={(event) => setSenhaCertificado(event.target.value)} />
              <Button type="button" variant="outline" className="mt-2 border-card-line" onClick={() => void salvarCertificadoEmpresa()} disabled={salvandoCertificado}>{salvandoCertificado ? "Salvando certificado..." : "Salvar certificado"}</Button>
            </div>
          </div>
        )}
        <div className="mt-5 flex justify-between">
          <Button type="button" variant="outline" disabled={step === 0} onClick={() => setStep((current) => current - 1)}>Voltar</Button>
          {step < 3 ? (
            <Button type="button" onClick={() => setStep((current) => current + 1)}>Continuar</Button>
          ) : (
            <Button type="button" onClick={emitir} disabled={enviando}>{enviando ? "Emitindo no ambiente nacional..." : "Emitir NFS-e"}</Button>
          )}
        </div>
      </section>
      <aside className="rounded-xl border border-card-line bg-card">
        <div className="border-b border-border px-4 py-3">
          <h2 className="font-heading text-sm font-bold">Notas emitidas</h2>
          <p className="text-[11px] text-muted-foreground">NFS-e desta empresa</p>
        </div>
        {recentes.length === 0 ? (
          <p className="px-4 py-8 text-[12px] text-muted-foreground">Nenhuma NFS-e emitida ainda. A primeira nota aparece aqui assim que for registrada.</p>
        ) : (
          recentes.map((nota) => (
            <div key={nota.id} className="border-b border-border px-4 py-2.5 text-[12px]">
              <div className="font-semibold">NFS-e nº {nota.numero}</div>
              <div className="text-muted-foreground">{nota.tomador} · {money(nota.valor)}</div>
            </div>
          ))
        )}
      </aside>
    </div>
  )
}
