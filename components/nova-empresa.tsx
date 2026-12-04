"use client"

import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field } from "@/components/bits"
import { abrirCertificado } from "@/lib/certificado"
import { guardarCertificado, memorizarCertificado } from "@/lib/certificado-sessao"
import { EMISSOR_CERTIFICADO_URL } from "@/lib/nfse-nacional"
import { clienteVazio, currentUser, salvarCliente } from "@/lib/domain"
import { arquivoParaBase64, buscarNoEmissor } from "@/lib/buscar-emissor"
import { dateBR, digits } from "@/lib/format"
import { useStore } from "@/lib/store"
import type { Cliente } from "@/lib/types"

const campo =
  "h-11 w-full rounded-lg border border-[#5b9cf5] bg-white px-3 text-[13px] text-slate-800 outline-none transition file:mr-3 file:rounded-md file:border file:border-[#5b9cf5] file:bg-white file:px-2 file:py-1 file:text-[12px] file:font-semibold focus:border-[#2f6bff] focus:ring-2 focus:ring-[#5b9cf5]/30"

export function NovaEmpresa({
  open,
  onOpenChange,
  inicial,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  inicial?: Partial<Pick<Cliente, "razao_social" | "nome_fantasia" | "email" | "telefone">> | null
  onSaved?: () => void
}) {
  const { state, setState } = useStore()
  const [form, setForm] = useState<Cliente>(() => clienteVazio())
  const [buscando, setBuscando] = useState(false)
  const [buscandoCep, setBuscandoCep] = useState(false)
  const ultimoCep = useRef("")
  const [senhaCertificado, setSenhaCertificado] = useState("")
  const [senhaAcesso, setSenhaAcesso] = useState("")
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [conectado, setConectado] = useState("")

  const origem = inicial ? `${inicial.email || ""}|${inicial.razao_social || ""}|${inicial.telefone || ""}` : ""
  useEffect(() => {
    if (!open) return
    setForm({ ...clienteVazio(), ...inicial })
    setSenhaCertificado("")
    setSenhaAcesso("")
    setArquivo(null)
    setConectado("")
    ultimoCep.current = ""
    // A origem identifica o contato que abriu o cadastro.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, origem])

  async function buscarCnpj() {
    const documento = digits(form.cnpj)
    if (documento.length !== 11 && documento.length !== 14) {
      toast.error("Informe o CPF com 11 dígitos ou o CNPJ com 14 dígitos.")
      return
    }
    const senha = senhaCertificado || form.certificado_senha
    const certificado = arquivo ? await arquivoParaBase64(arquivo) : form.certificado_conteudo
    if (!certificado || !senha) {
      toast.error("Selecione o certificado digital A1 e informe a senha para consultar o Emissor Nacional.")
      return
    }
    setBuscando(true)
    try {
      const cadastro = await buscarNoEmissor(documento, certificado, senha)
      setForm((current) => ({
        ...current,
        cnpj: cadastro.documento.length === 14 ? cadastro.documento : current.cnpj,
        razao_social: cadastro.razao_social || current.razao_social,
        nome_fantasia: cadastro.nome_fantasia || current.nome_fantasia,
        im: cadastro.im || current.im,
        cep: cadastro.cep || current.cep,
        logradouro: cadastro.logradouro || current.logradouro,
        numero: cadastro.numero || current.numero,
        bairro: cadastro.bairro || current.bairro,
        cidade: cadastro.cidade || current.cidade,
        uf: cadastro.uf || current.uf,
        regime: cadastro.regime || current.regime,
      }))
      toast.success("Dados carregados do Emissor Nacional.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível consultar o Emissor Nacional.")
    } finally {
      setBuscando(false)
    }
  }

  async function buscarCep(valor: string) {
    const cep = digits(valor).slice(0, 8)
    setForm((current) => ({ ...current, cep }))
    if (cep.length !== 8 || cep === ultimoCep.current) return
    ultimoCep.current = cep
    setBuscandoCep(true)
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
      const data = await response.json()
      if (!response.ok || data.erro) throw new Error("cep")
      setForm((current) => ({
        ...current,
        cep,
        logradouro: data.logradouro || current.logradouro,
        bairro: data.bairro || current.bairro,
        cidade: data.localidade || current.cidade,
        uf: data.uf || current.uf,
      }))
    } catch {
      ultimoCep.current = ""
      toast.error("Não foi possível encontrar este CEP.")
    } finally {
      setBuscandoCep(false)
    }
  }

  async function conectar() {
    if (!arquivo) {
      toast.error("Selecione o certificado digital A1 (.pfx ou .p12).")
      return
    }
    if (!senhaCertificado) {
      toast.error("Informe a senha de acesso do certificado.")
      return
    }
    const janela = window.open("", "_blank")
    try {
      const aberto = await abrirCertificado(arquivo, senhaCertificado)
      const guardado = await guardarCertificado(form.cnpj, arquivo, senhaCertificado)
      setForm((current) => ({
        ...current,
        certificado_nome: arquivo.name,
        certificado_validade: aberto.validade,
        certificado_conteudo: guardado.base64,
        certificado_senha: guardado.senha,
      }))
      setConectado(`${aberto.titular} · válido até ${dateBR(aberto.validade)}`)
      setSenhaCertificado("")
      if (janela) janela.location.href = EMISSOR_CERTIFICADO_URL
      toast.success(`Certificado de ${aberto.titular} salvo nesta empresa. A emissão usa esse arquivo sem novo envio.`)
    } catch (error) {
      janela?.close()
      setConectado("")
      toast.error(error instanceof Error ? error.message : "Não foi possível abrir o certificado.")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border border-card-line sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Nova empresa</DialogTitle>
        </DialogHeader>
        <p className="text-[12px] text-muted-foreground">Cadastre a empresa que vai emitir as notas e registre o certificado A1 para a conexão com a Receita Federal.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="CPF ou CNPJ" className="sm:col-span-2">
            <div className="grid gap-2">
              <input className={campo} inputMode="numeric" value={form.cnpj} onChange={(event) => setForm({ ...form, cnpj: digits(event.target.value) })} placeholder="Digite o CPF ou CNPJ" />
              <Button type="button" variant="outline" className="w-fit" onClick={() => void buscarCnpj()} disabled={buscando}>{buscando ? "Buscando..." : "Buscar no Emissor Nacional"}</Button>
            </div>
          </Field>
          <Field label="Razão social" className="sm:col-span-2"><input className={campo} value={form.razao_social} onChange={(event) => setForm({ ...form, razao_social: event.target.value })} /></Field>
          <Field label="Nome fantasia"><input className={campo} value={form.nome_fantasia} onChange={(event) => setForm({ ...form, nome_fantasia: event.target.value })} /></Field>
          <Field label="Inscrição municipal"><input className={campo} value={form.im} onChange={(event) => setForm({ ...form, im: event.target.value })} /></Field>
          <Field label="CEP">
            <input className={campo} inputMode="numeric" value={form.cep} onChange={(event) => void buscarCep(event.target.value)} placeholder="Digite o CEP" aria-label="CEP" />
            {buscandoCep && <p className="mt-1 text-[12px] text-slate-500">Buscando endereço...</p>}
          </Field>
          <Field label="Logradouro"><input className={campo} value={form.logradouro} onChange={(event) => setForm({ ...form, logradouro: event.target.value })} /></Field>
          <Field label="Número"><input className={campo} value={form.numero} onChange={(event) => setForm({ ...form, numero: event.target.value })} /></Field>
          <Field label="Bairro"><input className={campo} value={form.bairro} onChange={(event) => setForm({ ...form, bairro: event.target.value })} /></Field>
          <Field label="Cidade"><input className={campo} value={form.cidade} onChange={(event) => setForm({ ...form, cidade: event.target.value })} /></Field>
          <Field label="UF"><input className={campo} maxLength={2} value={form.uf} onChange={(event) => setForm({ ...form, uf: event.target.value.toUpperCase() })} /></Field>
          <Field label="E-mail de acesso" className="sm:col-span-2"><input className={campo} type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></Field>
          <Field label="Senha de acesso" className="sm:col-span-2">
            <input className={campo} type="text" autoComplete="new-password" value={senhaAcesso} onChange={(event) => setSenhaAcesso(event.target.value)} placeholder="Crie a senha e envie ao cliente" />
          </Field>
          <Field label="Regime">
            <select className={campo} value={form.regime} onChange={(event) => setForm({ ...form, regime: event.target.value as Cliente["regime"] })}>
              <option value="simples">Simples Nacional</option>
              <option value="presumido">Lucro Presumido</option>
              <option value="real">Lucro Real</option>
            </select>
          </Field>
          <Field label="Certificado válido até"><input className={campo} type="date" value={form.certificado_validade} onChange={(event) => setForm({ ...form, certificado_validade: event.target.value })} /></Field>
        </div>

        <section className="space-y-3 rounded-xl border border-card-line bg-white p-4">
          <div>
            <h2 className="font-heading text-[15px] font-bold text-slate-950">Conexão com a Receita Federal</h2>
            <p className="mt-1 text-[12px] leading-relaxed text-slate-500">
              Confira o certificado A1 e a senha. O arquivo fica salvo nesta empresa e a emissão usa esse certificado sem pedir o arquivo de novo.
            </p>
          </div>
          <Field label="Certificado digital (.pfx ou .p12)">
            <label className="flex h-11 items-center gap-2 rounded-lg border border-[#5b9cf5] bg-white px-2">
              <span className="shrink-0 rounded-md border border-[#5b9cf5] px-2 py-1 text-[12px] font-semibold text-slate-800">Selecionar certificado</span>
              <span className="truncate text-[12px] text-slate-500">{arquivo?.name || "Nenhum arquivo selecionado"}</span>
              <input
                className="sr-only"
                type="file"
                accept=".pfx,.p12,application/x-pkcs12"
                onChange={(event) => {
                  const escolhido = event.target.files?.[0] || null
                  setArquivo(escolhido)
                  setConectado("")
                  setForm((current) => ({ ...current, certificado_conteudo: "", certificado_senha: "" }))
                }}
              />
            </label>
          </Field>
          <Field label="Senha de acesso do certificado">
            <input
              className={campo}
              type="password"
              autoComplete="new-password"
              value={senhaCertificado}
              onChange={(event) => {
                setSenhaCertificado(event.target.value)
                setConectado("")
                setForm((current) => ({ ...current, certificado_conteudo: "", certificado_senha: "" }))
              }}
            />
          </Field>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={`text-[12px] font-medium ${conectado ? "text-emerald-600" : "text-slate-500"}`}>
              {conectado || "Aguardando o certificado e a senha."}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={conectar}>Conectar</Button>
              <a href={EMISSOR_CERTIFICADO_URL} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center rounded-lg border border-card-line bg-white px-2.5 text-[13px] font-medium text-slate-800 hover:bg-slate-50">Emissor Nacional</a>
            </div>
          </div>
        </section>

        <DialogFooter>
          <Button
            onClick={() => {
              if (!conectado) {
                toast.error("Abra o certificado digital com a senha antes de salvar a empresa.")
                return
              }
              const autor = currentUser(state)?.email || ""
              memorizarCertificado(digits(form.cnpj), { nome: form.certificado_nome, base64: form.certificado_conteudo, senha: form.certificado_senha })
              const result = salvarCliente(state, { ...form, cnpj: digits(form.cnpj), criado_por: form.criado_por || autor }, senhaAcesso, autor)
              if (result.error) {
                toast.error(result.error)
                return
              }
              setState(() => result.state)
              setSenhaCertificado("")
              setSenhaAcesso("")
              toast.success(result.aviso || "Empresa cadastrada. Envie o e-mail e a senha de acesso ao cliente.")
              onSaved?.()
              onOpenChange(false)
            }}
          >
            Salvar empresa
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
