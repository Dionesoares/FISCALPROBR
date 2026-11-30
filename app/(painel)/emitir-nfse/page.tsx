"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { controlClass, Field } from "@/components/bits"
import { buscarServicos } from "@/lib/catalog"
import { criarNota, currentUser, empresaEmFoco } from "@/lib/domain"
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
  issTributacao: string
  issRetencao: string
  cstPis: string
  retencaoPis: string
  ibs: boolean
  cstIbs: string
  classificacao: string
  repetir: boolean
}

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

  function emitir() {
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
    const endereco = [form.logradouro, form.numero, form.complemento, form.bairro, form.municipio, form.uf, form.cep].filter(Boolean).join(", ")
    const result = criarNota(state, {
      cliente_email: emitente.email,
      cliente_nome: emitente.razao_social,
      cliente_cnpj: emitente.cnpj,
      direcao: "saida",
      tipo: "NFS-e",
      serie: "1",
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
    if (result.error || !result.state) {
      toast.error(result.error || "Não foi possível registrar a nota.")
      return
    }
    setState(() => result.state)
    toast.success(`NFS-e nº ${result.nota?.numero} registrada como pendente.`)
    router.push("/notas-emitidas")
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
            <select className={controlClass} value={empresaId} onChange={(event) => setEmpresaId(event.target.value)}>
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
                <Field label="Razão social / nome"><input className={controlClass} value={form.tomador} onChange={(event) => set("tomador", event.target.value)} /></Field>
                <Field label="CPF/CNPJ"><input className={controlClass} value={form.documento} onChange={(event) => set("documento", event.target.value)} /></Field>
                <Field label="E-mail"><input className={controlClass} value={form.email} onChange={(event) => set("email", event.target.value)} /></Field>
                <Field label="Telefone"><input className={controlClass} value={form.telefone} onChange={(event) => set("telefone", event.target.value)} /></Field>
                <Field label="Inscrição municipal"><input className={controlClass} value={form.im} onChange={(event) => set("im", event.target.value)} /></Field>
                <Field label="CEP">
                  <div className="flex gap-2">
                    <input className={controlClass} value={form.cep} onChange={(event) => set("cep", event.target.value)} />
                    <Button type="button" variant="outline" onClick={buscarCep}>Buscar</Button>
                  </div>
                </Field>
                <Field label="Logradouro" className="sm:col-span-2"><input className={controlClass} value={form.logradouro} onChange={(event) => set("logradouro", event.target.value)} /></Field>
                <Field label="Número"><input className={controlClass} value={form.numero} onChange={(event) => set("numero", event.target.value)} /></Field>
                <Field label="Bairro"><input className={controlClass} value={form.bairro} onChange={(event) => set("bairro", event.target.value)} /></Field>
                <Field label="Município"><input className={controlClass} value={form.municipio} onChange={(event) => set("municipio", event.target.value)} /></Field>
                <Field label="UF"><input className={controlClass} value={form.uf} onChange={(event) => set("uf", event.target.value)} /></Field>
              </>
            )}
          </div>
        )}
        {step === 2 && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Serviço prestado" className="sm:col-span-2">
              <input className={controlClass} placeholder="Digite para buscar" value={busca || form.servico} onChange={(event) => { setBusca(event.target.value); set("servico", event.target.value) }} />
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
            <Field label="Descrição" className="sm:col-span-2"><textarea className={`${controlClass} h-20 py-2`} value={form.descricao} onChange={(event) => set("descricao", event.target.value)} /></Field>
            <Field label="Código de tributação nacional"><input className={controlClass} value={form.codigo} onChange={(event) => set("codigo", event.target.value)} /></Field>
            <Field label="NBS"><input className={controlClass} value={form.nbs} onChange={(event) => set("nbs", event.target.value)} /></Field>
            <Field label="Valor do serviço (R$)"><input className={controlClass} value={form.valor} onChange={(event) => set("valor", event.target.value)} /></Field>
            <Field label="Alíquota ISS (%)"><input className={controlClass} value={form.iss} onChange={(event) => set("iss", event.target.value)} /></Field>
            <Field label="Tributação do ISSQN">
              <select className={controlClass} value={form.issTributacao} onChange={(event) => set("issTributacao", event.target.value)}>
                <option value="1">1 - Operação tributável</option>
                <option value="3">3 - Exportação de serviço</option>
                <option value="4">4 - Não incidência</option>
              </select>
            </Field>
            <Field label="Retenção do ISSQN">
              <select className={controlClass} value={form.issRetencao} onChange={(event) => set("issRetencao", event.target.value)}>
                <option value="1">1 - Não retido</option>
                <option value="2">2 - Retido pelo tomador</option>
                <option value="3">3 - Retido pelo intermediário</option>
              </select>
            </Field>
            <Field label="CST PIS/COFINS"><input className={controlClass} value={form.cstPis} onChange={(event) => set("cstPis", event.target.value)} /></Field>
            <Field label="CST IBS/CBS"><input className={controlClass} value={form.cstIbs} onChange={(event) => set("cstIbs", event.target.value)} /></Field>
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
            <p><strong>Valor:</strong> {money(valor)} · ISS {form.iss}%</p>
            <p><strong>Código:</strong> {form.codigo || "—"} · NBS {form.nbs || "—"}</p>
            <p className="text-[12px] text-muted-foreground">A nota é registrada como pendente até a transmissão. Nesta cópia a transmissão não sai para o ambiente nacional.</p>
          </div>
        )}
        <div className="mt-5 flex justify-between">
          <Button type="button" variant="outline" disabled={step === 0} onClick={() => setStep((current) => current - 1)}>Voltar</Button>
          {step < 3 ? (
            <Button type="button" onClick={() => setStep((current) => current + 1)}>Continuar</Button>
          ) : (
            <Button type="button" onClick={emitir}>Emitir NFS-e</Button>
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
