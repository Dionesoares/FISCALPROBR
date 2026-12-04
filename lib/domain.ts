import { numeroDpsDoXml } from "@/lib/dps"
import { xmlNacional } from "@/lib/nfse-nacional"
import type { NotaPortal } from "@/lib/nfse-portal"
import { IVA_REF } from "@/lib/rtc"
import { competenciaOf, digits, todayISO } from "@/lib/format"
import type {
  Aviso,
  AppState,
  Cliente,
  Cobranca,
  Comunicacao,
  Conexao,
  Declaracao,
  Nota,
  Pedido,
  Periodo,
  Plano,
  Produto,
  User,
} from "@/lib/types"

export function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`
}

export function currentUser(state: AppState): User | null {
  return state.users.find((user) => user.email === state.sessionEmail) || null
}

export function ehEscritorio(user: User | null | undefined) {
  return user?.role === "admin" || user?.role === "contador"
}

export function clientesDoEscritorio(state: AppState) {
  const user = currentUser(state)
  if (!user) return []
  if (user.role === "admin") return state.clientes
  if (user.role === "contador") return state.clientes.filter((cliente) => cliente.criado_por === user.email)
  return state.clientes.filter((cliente) => cliente.id === user.clienteId)
}

export function empresaEmFoco(state: AppState): Cliente | null {
  const user = currentUser(state)
  if (!user) return null
  if (user.role === "cliente") return state.clientes.find((cliente) => cliente.id === user.clienteId) || null
  if (!state.empresaId) return null
  return clientesDoEscritorio(state).find((cliente) => cliente.id === state.empresaId) || null
}

function mesmaEmpresa(nota: { cliente_email?: string; cliente_cnpj?: string; cnpj_emitente?: string }, cliente: { email: string; cnpj: string }) {
  const emailNota = String(nota.cliente_email || "").trim().toLowerCase()
  const emailCliente = cliente.email.trim().toLowerCase()
  if (emailNota && emailCliente && emailNota === emailCliente) return true
  const cnpjNota = digits(nota.cliente_cnpj || nota.cnpj_emitente || "")
  const cnpjCliente = digits(cliente.cnpj)
  return cnpjNota.length === 14 && cnpjNota === cnpjCliente
}

export function notasVisiveis(state: AppState) {
  const user = currentUser(state)
  if (!user) return []
  if (user.role === "cliente") {
    const cliente = state.clientes.find((item) => item.id === user.clienteId) || state.clientes.find((item) => item.email.trim().toLowerCase() === user.email.trim().toLowerCase())
    if (!cliente) return []
    return state.notas.filter((nota) => mesmaEmpresa(nota, cliente))
  }
  const empresa = empresaEmFoco(state)
  const carteira = empresa ? [empresa] : clientesDoEscritorio(state)
  return state.notas.filter((nota) => carteira.some((cliente) => mesmaEmpresa(nota, cliente)))
}

export function ultimasEmissoes(state: AppState) {
  return notasVisiveis(state)
    .filter((nota) => nota.tipo === "NFS-e" && nota.direcao === "saida" && (nota.situacao === "autorizada" || nota.situacao === "cancelada" || nota.situacao === "pendente" || nota.situacao === "rascunho"))
    .sort((a, b) => String(b.transmitida_em || b.emissao).localeCompare(String(a.transmitida_em || a.emissao)))
}

export function noPeriodo(emissao: string, periodo: Periodo, today = new Date()) {
  if (periodo === "tudo" || !emissao) return periodo === "tudo"
  const date = new Date(`${emissao.slice(0, 10)}T12:00:00`)
  if (Number.isNaN(date.getTime())) return false
  if (periodo === "mes") {
    return date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth()
  }
  if (periodo === "ano") return date.getFullYear() === today.getFullYear()
  return date.getTime() >= today.getTime() - 90 * 86400000
}

export function resumoDashboard(state: AppState, periodo: Periodo, today = new Date()) {
  const notas = notasVisiveis(state).filter((nota) => nota.tipo === "NFS-e" && nota.direcao === "saida" && noPeriodo(nota.emissao, periodo, today))
  const autorizadas = notas.filter((nota) => nota.situacao === "autorizada")
  const canceladas = notas.filter((nota) => nota.situacao === "cancelada")
  const processamento = notas.filter((nota) => nota.situacao === "pendente" || nota.situacao === "rascunho")
  const valor = notas.reduce((sum, nota) => sum + Number(nota.valor || 0), 0)
  return {
    quantidade: autorizadas.length,
    valor,
    canceladas: canceladas.length,
    processamento: processamento.length,
  }
}

export function planoVencido(state: AppState, cliente: Cliente, today = new Date()) {
  const hoje = new Date(today)
  hoje.setHours(12, 0, 0, 0)
  return state.cobrancas.some((item) => {
    if (item.cliente_email !== cliente.email) return false
    if (item.status === "paga" || item.status === "cancelada") return false
    if (!item.vencimento) return false
    const vencimento = new Date(`${item.vencimento.slice(0, 10)}T12:00:00`)
    return vencimento.getTime() < hoje.getTime()
  })
}

export function acessoBloqueado(state: AppState, cliente: Cliente, today = new Date()) {
  return Boolean(cliente.cancelar_acesso_vencido) && planoVencido(state, cliente, today)
}

const ACESSO_VENCIDO = "O acesso desta empresa foi cancelado porque o plano venceu."

export function abrirSessao(state: AppState, email: string): { state: AppState; error?: string } {
  const user = state.users.find((item) => item.email.toLowerCase() === email.trim().toLowerCase())
  if (!user) return { state, error: "Conta não encontrada" }
  if (user.role === "cliente") {
    const cliente = state.clientes.find((item) => item.id === user.clienteId) || state.clientes.find((item) => item.email.toLowerCase() === user.email)
    if (cliente && acessoBloqueado(state, cliente)) return { state, error: ACESSO_VENCIDO }
  }
  return { state: { ...state, sessionEmail: user.email, empresaId: user.role === "cliente" ? user.clienteId || "" : "" } }
}

export function login(state: AppState, email: string, senha: string): { state: AppState; error?: string } {
  const user = state.users.find((item) => item.email.toLowerCase() === email.trim().toLowerCase())
  if (!user || !user.senha || user.senha !== senha) return { state, error: "E-mail ou senha inválidos" }
  return abrirSessao(state, user.email)
}

export function registrar(
  state: AppState,
  input: { nome: string; email: string; senha: string; role: "admin" | "cliente" },
): { state: AppState; error?: string } {
  const email = input.email.trim().toLowerCase()
  if (!input.nome.trim() || !email || input.senha.length < 4) {
    return { state, error: "Informe nome, e-mail e uma senha com pelo menos 4 caracteres." }
  }
  if (state.users.some((user) => user.email === email)) {
    return { state, error: "Este e-mail já tem acesso." }
  }
  const user: User = { id: uid("user"), nome: input.nome.trim(), email, senha: input.senha, role: input.role }
  return { state: { ...state, users: [...state.users, user], sessionEmail: email, empresaId: "" } }
}

export function redefinirSenha(state: AppState, email: string, senha: string): { state: AppState; error?: string } {
  const found = state.users.find((user) => user.email === email.trim().toLowerCase())
  if (!found) return { state, error: "Não encontramos uma conta com este e-mail." }
  if (senha.length < 4) return { state, error: "A nova senha precisa de pelo menos 4 caracteres." }
  return {
    state: {
      ...state,
      users: state.users.map((user) => (user.id === found.id ? { ...user, senha } : user)),
    },
  }
}

export function proximoNumero(state: AppState, cnpj: string) {
  const maior = state.notas
    .filter((nota) => nota.tipo === "NFS-e" && nota.direcao === "saida" && digits(nota.cliente_cnpj) === digits(cnpj))
    .reduce((maximo, nota) => Math.max(maximo, Number(digits(nota.numero)) || 0, numeroDpsDoXml(nota.xml_conteudo)), 0)
  return String(maior + 1)
}

export function criarNota(state: AppState, nota: Omit<Nota, "id" | "numero" | "situacao" | "chave" | "protocolo" | "transmitida_em" | "xml_conteudo" | "motivo_cancelamento"> & { numero?: string }): { state: AppState; nota?: Nota; error?: string } {
  if (!nota.cliente_cnpj) return { state, error: "Selecione a empresa que vai emitir a nota." }
  if (!nota.descricao.trim() || nota.valor <= 0) return { state, error: "Informe o serviço prestado e o valor." }
  const criada: Nota = {
    ...nota,
    id: uid("nf"),
    numero: nota.numero || proximoNumero(state, nota.cliente_cnpj),
    situacao: "pendente",
    chave: "",
    protocolo: "",
    transmitida_em: "",
    xml_conteudo: "",
    motivo_cancelamento: "",
  }
  return { state: { ...state, notas: [criada, ...state.notas] }, nota: criada }
}

export function atualizarNota(state: AppState, id: string, patch: Partial<Nota>): { state: AppState; error?: string } {
  const atual = state.notas.find((nota) => nota.id === id)
  if (!atual) return { state, error: "Nota não encontrada." }
  if (atual.situacao === "autorizada" || atual.situacao === "cancelada") {
    return { state, error: "Depois de autorizada, a nota só pode ser cancelada." }
  }
  return {
    state: {
      ...state,
      notas: state.notas.map((nota) => (nota.id === id ? { ...nota, ...patch, id, situacao: nota.situacao } : nota)),
    },
  }
}

export function incorporarNotasPortal(state: AppState, cliente: { email: string; razao_social: string; cnpj: string }, recebidas: NotaPortal[], canceladas: string[] = [], motivos: Record<string, string> = {}) {
  const canceladasSet = new Set(canceladas)
  const notas = state.notas.map((nota) => (nota.chave && canceladasSet.has(nota.chave) ? { ...nota, situacao: "cancelada" as const, motivo_cancelamento: motivos[nota.chave] || nota.motivo_cancelamento } : nota))
  let incluidas = 0
  let atualizadas = 0
  for (const recebida of recebidas) {
    const indice = notas.findIndex((nota) => nota.chave === recebida.chave)
    if (indice >= 0) {
      const atual = notas[indice]
      notas[indice] = {
        ...atual,
        numero: recebida.numero || atual.numero,
        serie: recebida.serie || atual.serie,
        emissao: recebida.emissao || atual.emissao,
        tomador: recebida.tomador || atual.tomador,
        tomador_documento: recebida.tomador_documento || atual.tomador_documento,
        descricao: recebida.descricao || atual.descricao,
        valor: recebida.valor || atual.valor,
        situacao: canceladasSet.has(recebida.chave) ? "cancelada" : recebida.situacao,
        motivo_cancelamento: motivos[recebida.chave] || atual.motivo_cancelamento,
        xml_conteudo: recebida.xml || atual.xml_conteudo,
        chave: recebida.chave,
        protocolo: atual.protocolo || recebida.chave,
        transmitida_em: recebida.transmitida_em || atual.transmitida_em,
      }
      atualizadas += 1
      continue
    }
    incluidas += 1
    notas.unshift({
      id: uid("nf"),
      cliente_email: cliente.email,
      cliente_nome: cliente.razao_social,
      cliente_cnpj: digits(cliente.cnpj),
      direcao: "saida",
      tipo: "NFS-e",
      numero: recebida.numero,
      serie: recebida.serie,
      emissao: recebida.emissao,
      competencia: recebida.competencia.slice(0, 7),
      emitente: recebida.emitente,
      cnpj_emitente: recebida.cnpj_emitente,
      tomador: recebida.tomador,
      tomador_documento: recebida.tomador_documento,
      tomador_email: "",
      tomador_telefone: "",
      tomador_endereco: "",
      descricao: recebida.descricao,
      situacao: canceladasSet.has(recebida.chave) ? "cancelada" : recebida.situacao,
      valor: recebida.valor,
      codigo_tributacao_nacional: recebida.codigo_tributacao_nacional,
      nbs: recebida.nbs,
      iss_aliquota: recebida.iss_aliquota,
      iss_tributacao: "1",
      iss_retencao: "1",
      cst_pis_cofins: "",
      pis_cofins_retencao: "0",
      ibs_cbs: true,
      cst_ibs_cbs: "",
      classificacao_tributaria: "",
      municipio_prestacao: recebida.municipio_prestacao,
      chave: recebida.chave,
      protocolo: recebida.chave,
      transmitida_em: recebida.transmitida_em,
      xml_conteudo: recebida.xml,
      motivo_cancelamento: motivos[recebida.chave] || "",
      enviado_email: false,
      enviado_whatsapp: false,
      repetir_mensal: false,
    })
  }
  return { state: { ...state, notas }, incluidas, atualizadas }
}

function xmlDaNota(nota: Nota) {
  return xmlNacional(nota)
}

export function transmitir(state: AppState, id: string, now = new Date()): { state: AppState; error?: string; chave?: string } {
  const atual = state.notas.find((nota) => nota.id === id)
  if (!atual) return { state, error: "Nota não encontrada." }
  if (atual.situacao === "autorizada") return { state, error: "Esta NFS-e já está autorizada." }
  if (atual.situacao === "cancelada") return { state, error: "Uma NFS-e cancelada não pode ser transmitida." }
  const chave = Array.from({ length: 50 }, () => Math.floor(Math.random() * 10)).join("")
  const protocolo = `150${now.getFullYear().toString().slice(2)}${String(now.getTime()).slice(-9)}`
  const transmitida: Nota = {
    ...atual,
    situacao: "autorizada",
    chave,
    protocolo,
    transmitida_em: now.toISOString(),
    xml_conteudo: "",
  }
  transmitida.xml_conteudo = xmlDaNota(transmitida)
  return {
    state: { ...state, notas: state.notas.map((nota) => (nota.id === id ? transmitida : nota)) },
    chave,
  }
}

export function cancelarNota(state: AppState, id: string, motivo: string): { state: AppState; error?: string } {
  const texto = motivo.trim()
  if (texto.length < 5) return { state, error: "Descreva o motivo do cancelamento com pelo menos 5 caracteres." }
  const atual = state.notas.find((nota) => nota.id === id)
  if (!atual) return { state, error: "Nota não encontrada." }
  if (atual.situacao !== "autorizada") return { state, error: "Só uma NFS-e autorizada pode ser cancelada." }
  const cancelada = { ...atual, situacao: "cancelada" as const, motivo_cancelamento: texto }
  cancelada.xml_conteudo = atual.xml_conteudo ? xmlDaNota(cancelada) : atual.xml_conteudo
  return { state: { ...state, notas: state.notas.map((nota) => (nota.id === id ? cancelada : nota)) } }
}

export function excluirNota(state: AppState, id: string): { state: AppState; error?: string } {
  const atual = state.notas.find((nota) => nota.id === id)
  if (!atual) return { state, error: "Nota não encontrada." }
  if (atual.situacao === "autorizada") {
    return { state, error: "Cancele a NFS-e autorizada antes de excluir o registro." }
  }
  return { state: { ...state, notas: state.notas.filter((nota) => nota.id !== id) } }
}

export function salvarCliente(
  state: AppState,
  cliente: Cliente,
  senha: string,
  autorEmail: string,
): { state: AppState; error?: string; aviso?: string } {
  if (!cliente.razao_social.trim() || digits(cliente.cnpj).length !== 14) {
    return { state, error: "Informe razão social e CNPJ com 14 dígitos." }
  }
  if (!cliente.email.trim()) return { state, error: "Informe o e-mail de acesso do cliente." }
  const email = cliente.email.trim().toLowerCase()
  const senhaLimpa = senha.trim()
  const usuario = state.users.find((user) => user.email === email)
  if (!usuario && senhaLimpa.length < 4) return { state, error: "Crie uma senha de acesso com pelo menos 4 caracteres e envie ao cliente." }
  if (senhaLimpa && senhaLimpa.length < 4) return { state, error: "A senha de acesso precisa de pelo menos 4 caracteres." }
  if (usuario && usuario.role !== "cliente") return { state, error: "Este e-mail já pertence a um contador ou administrador." }
  const salvo: Cliente = { ...cliente, email, criado_por: cliente.criado_por || autorEmail }
  const existe = state.clientes.some((item) => item.id === salvo.id)
  const clientes = existe ? state.clientes.map((item) => (item.id === salvo.id ? salvo : item)) : [salvo, ...state.clientes]
  let users = state.users
  let aviso = "Empresa salva. Envie o e-mail e a senha de acesso ao cliente."
  if (usuario) {
    users = users.map((user) => user.email === email ? { ...user, nome: salvo.nome_fantasia || salvo.razao_social, clienteId: salvo.id, ...(senhaLimpa ? { senha: senhaLimpa } : {}) } : user)
    if (!senhaLimpa) aviso = "Empresa salva. A senha de acesso anterior foi mantida."
  } else {
    users = [...users, { id: uid("user"), nome: salvo.nome_fantasia || salvo.razao_social, email, senha: senhaLimpa, role: "cliente" as const, clienteId: salvo.id }]
  }
  return { state: { ...state, clientes, users }, aviso }
}

export function criarContador(state: AppState, input: { nome: string; email: string; senha: string }): { state: AppState; error?: string } {
  const email = input.email.trim().toLowerCase()
  if (!input.nome.trim() || !email || input.senha.trim().length < 4) {
    return { state, error: "Informe nome, e-mail e uma senha com pelo menos 4 caracteres." }
  }
  if (state.users.some((user) => user.email === email)) return { state, error: "Este e-mail já tem acesso." }
  const user: User = { id: uid("user"), nome: input.nome.trim(), email, senha: input.senha.trim(), role: "contador" }
  return { state: { ...state, users: [...state.users, user] } }
}

export function salvarProduto(state: AppState, produto: Produto) {
  const existe = state.produtos.some((item) => item.id === produto.id)
  return {
    ...state,
    produtos: existe ? state.produtos.map((item) => (item.id === produto.id ? produto : item)) : [produto, ...state.produtos],
  }
}

export function salvarPlano(state: AppState, plano: Plano) {
  const existe = state.planos.some((item) => item.id === plano.id)
  return {
    ...state,
    planos: existe ? state.planos.map((item) => (item.id === plano.id ? plano : item)) : [plano, ...state.planos],
  }
}

export function gerarCobranca(state: AppState, cobranca: Cobranca) {
  const cliente = state.clientes.find((item) => item.email === cobranca.cliente_email)
  return {
    ...state,
    cobrancas: [cobranca, ...state.cobrancas],
    clientes: state.clientes.map((item) =>
      item.id === cliente?.id ? { ...item, situacao_pagamento: "aguardando" as const, plano_valor: cobranca.valor } : item,
    ),
  }
}

export function marcarCobrancaPaga(state: AppState, id: string) {
  const cobranca = state.cobrancas.find((item) => item.id === id)
  if (!cobranca) return state
  return {
    ...state,
    cobrancas: state.cobrancas.map((item) =>
      item.id === id ? { ...item, status: "paga" as const, pago_em: todayISO() } : item,
    ),
    clientes: state.clientes.map((item) =>
      item.email === cobranca.cliente_email ? { ...item, situacao_pagamento: "pago" as const } : item,
    ),
  }
}

const PEDIDOS_QUE_ABATEM = new Set(["em_analise", "deferido", "compensado"])

export function apurarCreditos(state: AppState, email?: string) {
  const notas = state.notas.filter((nota) => !email || nota.cliente_email === email)
  const declaracoes = state.declaracoes.filter((item) => !email || item.cliente_email === email)
  const pedidos = state.pedidos.filter((item) => !email || item.cliente_email === email)
  const map = new Map<string, { competencia: string; entradas: number; saidas: number; apurado: number; pago: number; pedidos: number }>()
  const linha = (competencia: string) => {
    if (!map.has(competencia)) {
      map.set(competencia, { competencia, entradas: 0, saidas: 0, apurado: 0, pago: 0, pedidos: 0 })
    }
    return map.get(competencia)!
  }
  notas
    .filter((nota) => nota.situacao !== "cancelada")
    .forEach((nota) => {
      const competencia = competenciaOf(nota.competencia || nota.emissao)
      if (!competencia) return
      const row = linha(competencia)
      if (nota.direcao === "entrada") row.entradas += Number(nota.valor) || 0
      else row.saidas += Number(nota.valor) || 0
    })
  declaracoes.forEach((item) => {
    const competencia = competenciaOf(item.competencia)
    if (!competencia) return
    const row = linha(competencia)
    row.apurado += Number(item.valor_apurado) || 0
    row.pago += Number(item.valor_pago) || 0
  })
  pedidos
    .filter((item) => PEDIDOS_QUE_ABATEM.has(item.status))
    .forEach((item) => {
      const competencia = competenciaOf(item.competencia)
      if (competencia) linha(competencia).pedidos += Number(item.valor) || 0
    })
  const aliquota = IVA_REF / 100
  const linhas = [...map.values()]
    .sort((a, b) => b.competencia.localeCompare(a.competencia))
    .map((row) => {
      const credito = row.entradas * aliquota
      const debito = row.saidas * aliquota
      const saldo = credito - debito
      const pagamentoMaior = Math.max(row.pago - row.apurado, 0)
      const disponivel = Math.max(Math.max(saldo, 0) + pagamentoMaior - row.pedidos, 0)
      return { ...row, credito, debito, saldo, pagamentoMaior, disponivel }
    })
  return { linhas, aliquota }
}

export function comunicacaoDe(state: AppState, clienteId: string): Comunicacao {
  return (
    state.comunicacao[clienteId] || {
      whatsapp: "",
      whatsapp_conectado: false,
      smtp_nome: "",
      smtp_email: "",
      smtp_host: "smtp.gmail.com",
      smtp_porta: "587",
      smtp_senha: "",
    }
  )
}

export function avisoDe(state: AppState, clienteId: string): Aviso {
  return (
    state.avisos[clienteId] || {
      push: true,
      email: true,
      whatsapp: false,
      emails: "",
      whatsapp_destino: "",
    }
  )
}

export function conexaoDe(state: AppState, email: string): Conexao {
  return (
    state.conexoes.find((item) => item.cliente_email === email) || {
      id: uid("con"),
      cliente_email: email,
      consumer_key: "",
      consumer_secret: "",
      jwt: "",
      cnpj_contratante: state.escritorio.cnpj,
      cnpj_autor: "",
      perfil: "terceiros",
      ambiente: "homologacao",
      validada: false,
      ultimo_teste: "",
      ultimo_retorno: "",
      nsu: "0",
    }
  )
}

export function clienteVazio(): Cliente {
  return {
    id: uid("cli"),
    razao_social: "",
    nome_fantasia: "",
    cnpj: "",
    email: "",
    telefone: "",
    cidade: "",
    uf: "TO",
    im: "",
    cep: "",
    logradouro: "",
    numero: "",
    bairro: "",
    regime: "simples",
    certificado_validade: "",
    certificado_nome: "",
    certificado_conteudo: "",
    certificado_senha: "",
    status: "ativo",
    produtos: ["EMISSOR DE NFS-E"],
    plano_valor: 39.9,
    situacao_pagamento: "sem_cobranca",
    cancelar_acesso_vencido: false,
    observacao: "",
    arquivado: false,
    criado_por: "",
  }
}

export function salvarDeclaracao(state: AppState, declaracao: Declaracao) {
  const existe = state.declaracoes.some((item) => item.id === declaracao.id)
  return {
    ...state,
    declaracoes: existe
      ? state.declaracoes.map((item) => (item.id === declaracao.id ? declaracao : item))
      : [declaracao, ...state.declaracoes],
  }
}

export function salvarPedido(state: AppState, pedido: Pedido) {
  const existe = state.pedidos.some((item) => item.id === pedido.id)
  return {
    ...state,
    pedidos: existe ? state.pedidos.map((item) => (item.id === pedido.id ? pedido : item)) : [pedido, ...state.pedidos],
  }
}
