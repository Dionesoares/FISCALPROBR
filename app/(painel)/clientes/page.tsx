"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronDown, XCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { BaixarNota } from "@/components/baixar-nota"
import { controlClass, EmptyState, Field } from "@/components/bits"
import { abrirCertificado } from "@/lib/certificado"
import { guardarCertificado } from "@/lib/certificado-sessao"
import { EMISSOR_CERTIFICADO_URL } from "@/lib/nfse-nacional"
import { acessoBloqueado, clienteVazio, clientesDoEscritorio, criarContador, currentUser, ehEscritorio, salvarCliente } from "@/lib/domain"
import { arquivoParaBase64, buscarNoEmissor } from "@/lib/buscar-emissor"
import { dateBR, digits, formatCnpj, money } from "@/lib/format"
import { useStore } from "@/lib/store"
import type { Cliente } from "@/lib/types"
import { cn } from "cn"

const campo =
  "h-11 w-full rounded-lg border-2 border-[#5b9cf5] bg-[#f4f8ff] px-3 text-[13px] text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-[#2f6bff] focus:bg-white focus:ring-2 focus:ring-[#5b9cf5]/40"

function diasCertificado(iso: string) {
  if (!iso) return null
  const end = new Date(`${iso}T12:00:00`)
  const now = new Date()
  now.setHours(12, 0, 0, 0)
  return Math.round((end.getTime() - now.getTime()) / 86400000)
}

export default function ClientesPage() {
  const { state, setState } = useStore()
  const router = useRouter()
  const user = currentUser(state)
  const escritorio = ehEscritorio(user)
  useEffect(() => {
    if (user && !escritorio) router.replace("/dashboard")
  }, [user, escritorio, router])
  const principal = user?.role === "admin"
  const carteira = clientesDoEscritorio(state)
  const [arquivados, setArquivados] = useState(false)
  const [busca, setBusca] = useState("")
  const [editando, setEditando] = useState<Cliente | null>(null)
  const [senhaAcesso, setSenhaAcesso] = useState("")
  const [tipoCadastro, setTipoCadastro] = useState<"cliente" | "contador">("cliente")
  const [contador, setContador] = useState({ nome: "", email: "", senha: "" })
  const [senhaCertificado, setSenhaCertificado] = useState("")
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [conectadoAgora, setConectadoAgora] = useState("")
  const [buscandoCadastro, setBuscandoCadastro] = useState(false)
  const [expandidos, setExpandidos] = useState<string[]>([])

  useEffect(() => {
    setSenhaCertificado("")
    setSenhaAcesso("")
    setArquivo(null)
    setConectadoAgora("")
  }, [editando?.id])

  async function buscarCadastro() {
    if (!editando) return
    const documento = digits(editando.cnpj)
    if (documento.length !== 11 && documento.length !== 14) {
      toast.error("Informe o CPF com 11 dígitos ou o CNPJ com 14 dígitos.")
      return
    }
    const senha = senhaCertificado || editando.certificado_senha
    const certificado = arquivo ? await arquivoParaBase64(arquivo) : editando.certificado_conteudo
    if (!certificado || !senha) {
      toast.error("Selecione o certificado digital A1 e informe a senha para consultar o Emissor Nacional.")
      return
    }
    setBuscandoCadastro(true)
    try {
      const cadastro = await buscarNoEmissor(documento, certificado, senha)
      setEditando((atual) => atual ? {
        ...atual,
        cnpj: cadastro.documento.length === 14 ? cadastro.documento : atual.cnpj,
        razao_social: cadastro.razao_social || atual.razao_social,
        nome_fantasia: cadastro.nome_fantasia || atual.nome_fantasia,
        im: cadastro.im || atual.im,
        cep: cadastro.cep || atual.cep,
        logradouro: cadastro.logradouro || atual.logradouro,
        numero: cadastro.numero || atual.numero,
        bairro: cadastro.bairro || atual.bairro,
        cidade: cadastro.cidade || atual.cidade,
        uf: cadastro.uf || atual.uf,
        regime: cadastro.regime || atual.regime,
      } : atual)
      toast.success(cadastro.documento.length === 11 ? "Cadastro encontrado no Emissor Nacional. A emissão de NFS-e da empresa usa CNPJ." : "Dados carregados do Emissor Nacional.")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível consultar o Emissor Nacional.")
    } finally {
      setBuscandoCadastro(false)
    }
  }

  if (user && !escritorio) return null
  const lista = carteira
    .filter((cliente) => cliente.arquivado === arquivados)
    .filter((cliente) => `${cliente.razao_social} ${cliente.cnpj} ${cliente.cidade}`.toLowerCase().includes(busca.toLowerCase()))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[13px] text-slate-500">{principal ? "Empresas de toda a carteira. Cada contador vê só as empresas que ele mesmo cadastrou." : escritorio ? "Empresas cadastradas neste painel." : "Os dados cadastrais são mantidos pelo escritório."}</p>
        </div>
        {escritorio && (
          <div className="flex gap-2">
            <Button onClick={() => { setTipoCadastro("cliente"); setContador({ nome: "", email: "", senha: "" }); setEditando(clienteVazio()) }}>{principal ? "Novo cadastro" : "Adicionar cliente"}</Button>
          </div>
        )}
      </div>
      {escritorio && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`rounded-full border border-card-line px-3 py-1 text-[12px] ${!arquivados ? "bg-primary text-primary-foreground" : "bg-muted"}`} onClick={() => setArquivados(false)}>Ativos ({carteira.filter((item) => !item.arquivado).length})</button>
          <button type="button" className={`rounded-full border border-card-line px-3 py-1 text-[12px] ${arquivados ? "bg-primary text-primary-foreground" : "bg-muted"}`} onClick={() => setArquivados(true)}>Arquivados ({carteira.filter((item) => item.arquivado).length})</button>
          <input className={`${controlClass} w-64`} placeholder="Buscar empresa" value={busca} onChange={(event) => setBusca(event.target.value)} />
        </div>
      )}
      {lista.length === 0 ? <EmptyState title="Nenhum cliente encontrado" text="Ajuste os filtros ou cadastre uma empresa." /> : (
        <div className="grid gap-3">
          {lista.map((cliente) => {
            const dias = diasCertificado(cliente.certificado_validade)
            const notas = state.notas.filter((nota) => nota.cliente_email === cliente.email).slice(0, 3)
            const cobrancas = state.cobrancas.filter((item) => item.cliente_email === cliente.email).slice(0, 3)
            const aberto = expandidos.includes(cliente.id)
            return (
              <article key={cliente.id} className="rounded-xl border border-card-line bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-heading text-[15px] font-bold">{cliente.razao_social}</h3>
                    <p className="text-[12px] text-muted-foreground">{cliente.nome_fantasia} · {formatCnpj(cliente.cnpj)} · {cliente.cidade}/{cliente.uf}</p>
                    <p className="mt-1 text-[12px]">{cliente.produtos.join(" · ") || "Nenhum produto contratado."}</p>
                  </div>
                  <div className="text-right text-[12px]">
                    <div className="font-semibold">{money(cliente.plano_valor)} / mês</div>
                    <div className="capitalize text-muted-foreground">{cliente.situacao_pagamento.replace("_", " ")}</div>
                    {escritorio && (
                      <label className="mt-2 flex items-start justify-end gap-2 text-left text-[12px] text-slate-700">
                        <input
                          type="checkbox"
                          className="mt-0.5"
                          checked={Boolean(cliente.cancelar_acesso_vencido)}
                          onChange={() => {
                            const ligado = !cliente.cancelar_acesso_vencido
                            setState((current) => ({
                              ...current,
                              clientes: current.clientes.map((item) => item.id === cliente.id ? { ...item, cancelar_acesso_vencido: ligado } : item),
                            }))
                            const bloqueado = ligado && acessoBloqueado({ ...state, clientes: state.clientes.map((item) => item.id === cliente.id ? { ...item, cancelar_acesso_vencido: true } : item) }, { ...cliente, cancelar_acesso_vencido: true })
                            toast.success(bloqueado ? "Acesso cancelado: o plano desta empresa está vencido." : ligado ? "O acesso será cancelado quando o plano vencer." : "O acesso permanece ativo mesmo com o plano vencido.")
                          }}
                        />
                        <span>Cancelar o acesso ao vencer o plano</span>
                      </label>
                    )}
                    {escritorio && acessoBloqueado(state, cliente) && <p className="mt-1 font-medium text-red-600">Acesso cancelado: plano vencido</p>}
                    <div className={dias !== null && dias < 30 ? "text-amber-700" : "text-muted-foreground"}>
                      {cliente.certificado_nome ? cliente.certificado_nome : "Sem certificado"}
                      {cliente.certificado_validade ? (dias !== null && dias < 0 ? ` · vencido há ${Math.abs(dias)} dias` : ` · válido até ${dateBR(cliente.certificado_validade)}`) : ""}
                    </div>
                    <div className="mt-2 flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setExpandidos((atual) => aberto ? atual.filter((id) => id !== cliente.id) : [...atual, cliente.id])}
                      >
                        <ChevronDown className={cn("size-3.5 transition", aberto && "rotate-180")} />
                        {aberto ? "Recolher" : "Expandir"}
                      </Button>
                      {escritorio && <Button size="sm" variant="outline" onClick={() => { setTipoCadastro("cliente"); setEditando(cliente) }}>Editar cliente</Button>}
                    </div>
                  </div>
                </div>
                {aberto && (
                  <div className="mt-3 grid gap-3 border-t border-card-line pt-3 md:grid-cols-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-muted-foreground">Últimas notas</p>
                      {notas.length === 0 ? <p className="text-[12px] text-muted-foreground">Nenhuma nota capturada.</p> : notas.map((nota) => (
                        <div key={nota.id} className="mt-1 flex items-center justify-between gap-2">
                          <p className="flex items-center gap-1 text-[12px]">{nota.situacao === "cancelada" && <XCircle className="size-3.5 text-red-500" aria-label="Nota cancelada" />}{nota.tipo} {nota.numero} · {money(nota.valor)} · {nota.situacao === "cancelada" ? "Cancelada" : nota.situacao === "autorizada" ? "Emitida" : nota.situacao}</p>
                          <BaixarNota nota={nota} />
                        </div>
                      ))}
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-muted-foreground">Cobranças</p>
                      {cobrancas.length === 0 ? <p className="text-[12px] text-muted-foreground">Sem cobranças geradas.</p> : cobrancas.map((item) => <p key={item.id} className="text-[12px]">{item.plano_nome} · {money(item.valor)} · {item.status}</p>)}
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-muted-foreground">Contato</p>
                      <p className="text-[12px]">{cliente.email || "E-mail não informado"}</p>
                      <p className="text-[12px]">{cliente.telefone || "Telefone não informado"}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-muted-foreground">Endereço</p>
                      <p className="text-[12px]">{[cliente.logradouro, cliente.numero, cliente.bairro, cliente.cep].filter(Boolean).join(", ") || "Endereço não informado"}</p>
                      <p className="text-[12px]">IM {cliente.im || "não informada"}</p>
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
      <Dialog open={!!editando} onOpenChange={(open) => !open && setEditando(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border border-card-line sm:max-w-xl">
          <DialogHeader><DialogTitle>{editando && state.clientes.some((item) => item.id === editando.id) ? "Editar cliente" : tipoCadastro === "contador" ? "Cadastrar contador" : "Adicionar cliente"}</DialogTitle></DialogHeader>
          {editando && principal && !state.clientes.some((item) => item.id === editando.id) && (
            <Field label="Tipo de cadastro">
              <select className={campo} value={tipoCadastro} onChange={(event) => setTipoCadastro(event.target.value as "cliente" | "contador")}>
                <option value="cliente">Cliente</option>
                <option value="contador">Contador</option>
              </select>
              {tipoCadastro === "contador" && <p className="mt-2 text-[12px] leading-relaxed text-slate-500">O contador entra no mesmo login do administrador. O painel dele tem só o cadastro de clientes, a emissão de NFS-e e a gestão fiscal.</p>}
            </Field>
          )}
          {editando && tipoCadastro === "contador" && !state.clientes.some((item) => item.id === editando.id) ? (
            <div className="grid gap-3">
              <Field label="Nome"><input className={campo} value={contador.nome} onChange={(event) => setContador({ ...contador, nome: event.target.value })} /></Field>
              <Field label="E-mail"><input className={campo} type="email" value={contador.email} onChange={(event) => setContador({ ...contador, email: event.target.value })} /></Field>
              <Field label="Senha de acesso"><input className={campo} type="text" autoComplete="new-password" value={contador.senha} onChange={(event) => setContador({ ...contador, senha: event.target.value })} placeholder="Crie a senha e envie ao contador" /></Field>
            </div>
          ) : editando && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Razão social" className="sm:col-span-2"><input className={campo} value={editando.razao_social} onChange={(event) => setEditando({ ...editando, razao_social: event.target.value })} /></Field>
              <Field label="Nome fantasia"><input className={campo} value={editando.nome_fantasia} onChange={(event) => setEditando({ ...editando, nome_fantasia: event.target.value })} /></Field>
              <Field label="CPF ou CNPJ" className="sm:col-span-2">
                <div className="grid gap-2">
                  <input className={campo} inputMode="numeric" value={editando.cnpj} onChange={(event) => setEditando({ ...editando, cnpj: digits(event.target.value) })} placeholder="Digite o CPF ou CNPJ" />
                  <Button type="button" variant="outline" className="w-fit" disabled={buscandoCadastro} onClick={() => void buscarCadastro()}>
                    {buscandoCadastro ? "Buscando..." : "Buscar no Emissor Nacional"}
                  </Button>
                </div>
              </Field>
              <Field label="E-mail de acesso"><input className={campo} value={editando.email} onChange={(event) => setEditando({ ...editando, email: event.target.value })} /></Field>
              <Field label="Senha de acesso"><input className={campo} type="text" autoComplete="new-password" value={senhaAcesso} onChange={(event) => setSenhaAcesso(event.target.value)} placeholder="Crie a senha e envie ao cliente" /></Field>
              <Field label="Telefone"><input className={campo} value={editando.telefone} onChange={(event) => setEditando({ ...editando, telefone: digits(event.target.value) })} /></Field>
              <Field label="Inscrição municipal"><input className={campo} value={editando.im} onChange={(event) => setEditando({ ...editando, im: event.target.value })} /></Field>
              <Field label="CEP"><input className={campo} value={editando.cep} onChange={(event) => setEditando({ ...editando, cep: digits(event.target.value) })} /></Field>
              <Field label="Logradouro"><input className={campo} value={editando.logradouro} onChange={(event) => setEditando({ ...editando, logradouro: event.target.value })} /></Field>
              <Field label="Número"><input className={campo} value={editando.numero} onChange={(event) => setEditando({ ...editando, numero: event.target.value })} /></Field>
              <Field label="Bairro"><input className={campo} value={editando.bairro} onChange={(event) => setEditando({ ...editando, bairro: event.target.value })} /></Field>
              <Field label="Cidade"><input className={campo} value={editando.cidade} onChange={(event) => setEditando({ ...editando, cidade: event.target.value })} /></Field>
              <Field label="UF"><input className={campo} value={editando.uf} maxLength={2} onChange={(event) => setEditando({ ...editando, uf: event.target.value.toUpperCase() })} /></Field>
              <Field label="Regime">
                <select className={campo} value={editando.regime} onChange={(event) => setEditando({ ...editando, regime: event.target.value as Cliente["regime"] })}>
                  <option value="simples">Simples Nacional</option>
                  <option value="presumido">Lucro Presumido</option>
                  <option value="real">Lucro Real</option>
                </select>
              </Field>
              <Field label="Certificado A1 vence em"><input className={campo} type="date" value={editando.certificado_validade} onChange={(event) => setEditando({ ...editando, certificado_validade: event.target.value })} /></Field>
              <Field label="Valor mensal (R$)"><input className={campo} value={String(editando.plano_valor)} onChange={(event) => setEditando({ ...editando, plano_valor: Number(event.target.value.replace(",", ".")) || 0 })} /></Field>
              <Field label="Situação de pagamento">
                <select className={campo} value={editando.situacao_pagamento} onChange={(event) => setEditando({ ...editando, situacao_pagamento: event.target.value as Cliente["situacao_pagamento"] })}>
                  <option value="sem_cobranca">Sem cobrança</option>
                  <option value="aguardando">Aguardando pagamento</option>
                  <option value="pago">Pago</option>
                  <option value="atrasado">Atrasado</option>
                </select>
              </Field>
              <p className="text-[12px] text-slate-500 sm:col-span-2">A senha de acesso é definida aqui e enviada pelo escritório. No cadastro de uma empresa nova ela é obrigatória. Ao editar, deixe em branco para manter a senha atual.</p>
              <label className="flex items-center gap-2 text-[13px] sm:col-span-2"><input type="checkbox" checked={Boolean(editando.cancelar_acesso_vencido)} onChange={(event) => setEditando({ ...editando, cancelar_acesso_vencido: event.target.checked })} /> Cancelar o acesso ao vencer o plano</label>
              <label className="flex items-center gap-2 text-[13px] sm:col-span-2"><input type="checkbox" checked={editando.arquivado} onChange={(event) => setEditando({ ...editando, arquivado: event.target.checked, status: event.target.checked ? "arquivado" : "ativo" })} /> Arquivar cliente</label>
              <section className="space-y-3 rounded-xl border border-card-line bg-white p-4 sm:col-span-2">
                <div>
                  <h2 className="font-heading text-[15px] font-bold text-slate-950">Conexão com a Receita Federal</h2>
                  <p className="mt-1 text-[12px] leading-relaxed text-slate-500">
                    Confira o certificado A1 e a senha. Em seguida o sistema abre o Emissor Nacional em nfse.gov.br. O site do governo pede o certificado instalado neste navegador para entrar no ambiente nacional.
                  </p>
                </div>
                <Field label="Certificado digital (.pfx ou .p12)">
                  <label className="flex h-11 items-center gap-2 rounded-lg border-2 border-[#5b9cf5] bg-[#f4f8ff] px-2">
                    <span className="shrink-0 rounded-md border-2 border-[#5b9cf5] bg-white px-2 py-1 text-[12px] font-semibold text-slate-800">Selecionar certificado</span>
                    <span className="truncate text-[12px] text-slate-500">{arquivo?.name || editando.certificado_nome || "Nenhum arquivo selecionado"}</span>
                    <input
                      className="sr-only"
                      type="file"
                      accept=".pfx,.p12,application/x-pkcs12"
                      onChange={(event) => {
                        setArquivo(event.target.files?.[0] || null)
                        setConectadoAgora("")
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
                      setConectadoAgora("")
                    }}
                  />
                </Field>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={`text-[12px] font-medium ${conectadoAgora ? "text-emerald-600" : "text-slate-500"}`}>
                    {conectadoAgora || (editando.certificado_nome ? `Certificado atual: ${editando.certificado_nome}` : "Aguardando o certificado e a senha.")}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      if (!arquivo) {
                        toast.error("Selecione o certificado digital A1 (.pfx ou .p12).")
                        return
                      }
                      if (!senhaCertificado) {
                        toast.error("Informe a senha de acesso do certificado.")
                        return
                      }
                      const empresa = editando
                      const janela = window.open("", "_blank")
                      void abrirCertificado(arquivo, senhaCertificado)
                        .then(async (aberto) => {
                          const guardado = await guardarCertificado(empresa.cnpj, arquivo, senhaCertificado)
                          setEditando({
                            ...empresa,
                            certificado_nome: arquivo.name,
                            certificado_validade: aberto.validade,
                            certificado_conteudo: guardado.base64,
                            certificado_senha: guardado.senha,
                          })
                          setArquivo(null)
                          setSenhaCertificado("")
                          setConectadoAgora(`${aberto.titular} · válido até ${dateBR(aberto.validade)}`)
                          if (janela) janela.location.href = EMISSOR_CERTIFICADO_URL
                          toast.success(`Certificado de ${aberto.titular} salvo nesta empresa. A emissão usa esse arquivo sem novo envio.`)
                        })
                        .catch((error: unknown) => {
                          janela?.close()
                          setConectadoAgora("")
                          toast.error(error instanceof Error ? error.message : "Não foi possível abrir o certificado.")
                        })
                    }}
                  >
                    Conectar
                  </Button>
                  <a href={EMISSOR_CERTIFICADO_URL} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center rounded-lg border border-card-line bg-white px-2.5 text-[13px] font-medium text-slate-800 hover:bg-slate-50">Emissor Nacional</a>
                </div>
              </section>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => {
              if (!editando) return
              if (tipoCadastro === "contador" && !state.clientes.some((item) => item.id === editando.id)) {
                const result = criarContador(state, contador)
                if (result.error || !result.state) {
                  toast.error(result.error || "Não foi possível cadastrar o contador.")
                  return
                }
                setState(() => result.state)
                toast.success("Contador cadastrado. Ele entra pelo login do administrador, só com clientes, emissão e gestão fiscal.")
                setContador({ nome: "", email: "", senha: "" })
                setTipoCadastro("cliente")
                setEditando(null)
                return
              }
              if (arquivo && !conectadoAgora) {
                toast.error("Abra o certificado digital com a senha antes de salvar.")
                return
              }
              const result = salvarCliente(state, { ...editando, criado_por: editando.criado_por || user?.email || "" }, senhaAcesso, user?.email || "")
              if (result.error || !result.state) {
                toast.error(result.error || "Não foi possível salvar o cliente.")
                return
              }
              setState(() => result.state)
              toast.success(result.aviso || "Cliente salvo.")
              setEditando(null)
            }}>{tipoCadastro === "contador" && editando && !state.clientes.some((item) => item.id === editando.id) ? "Salvar contador" : "Salvar cliente"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
