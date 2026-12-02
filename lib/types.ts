export type Role = "admin" | "contador" | "cliente"
export type Regime = "simples" | "presumido" | "real"
export type SituacaoPagamento = "sem_cobranca" | "aguardando" | "pago" | "atrasado"
export type SituacaoNota = "rascunho" | "pendente" | "autorizada" | "cancelada"
export type TipoNota = "NFS-e" | "NF-e" | "NFC-e" | "CT-e"
export type Direcao = "saida" | "entrada"
export type StatusCobranca = "pendente" | "paga" | "cancelada" | "atrasada"
export type StatusPedido = "em_analise" | "deferido" | "compensado" | "indeferido" | "aguardando_documentacao"

export type User = {
  id: string
  nome: string
  email: string
  senha: string
  role: Role
  clienteId?: string
}

export type Cliente = {
  id: string
  razao_social: string
  nome_fantasia: string
  cnpj: string
  email: string
  telefone: string
  cidade: string
  uf: string
  im: string
  cep: string
  logradouro: string
  numero: string
  bairro: string
  regime: Regime
  certificado_validade: string
  certificado_nome: string
  certificado_conteudo: string
  certificado_senha: string
  status: "ativo" | "arquivado"
  produtos: string[]
  plano_valor: number
  situacao_pagamento: SituacaoPagamento
  cancelar_acesso_vencido: boolean
  observacao: string
  arquivado: boolean
  criado_por: string
  servicos_lote?: ServicoLote[]
}

export type ServicoLote = {
  id: string
  nome: string
  descricao: string
  codigo: string
  nbs: string
  indicador: string
}

export type Nota = {
  id: string
  cliente_email: string
  cliente_nome: string
  cliente_cnpj: string
  direcao: Direcao
  tipo: TipoNota
  numero: string
  serie: string
  emissao: string
  competencia: string
  emitente: string
  cnpj_emitente: string
  tomador: string
  tomador_documento: string
  tomador_email: string
  tomador_telefone: string
  tomador_endereco: string
  descricao: string
  situacao: SituacaoNota
  valor: number
  codigo_tributacao_nacional: string
  nbs: string
  iss_aliquota: number
  iss_tributacao: string
  iss_retencao: string
  cst_pis_cofins: string
  pis_cofins_retencao: string
  ibs_cbs: boolean
  cst_ibs_cbs: string
  classificacao_tributaria: string
  municipio_prestacao: string
  chave: string
  protocolo: string
  transmitida_em: string
  xml_conteudo: string
  motivo_cancelamento: string
  enviado_email: boolean
  enviado_whatsapp: boolean
  repetir_mensal: boolean
}

export type Produto = {
  id: string
  nome: string
  tipo: "servico" | "produto"
  descricao: string
  custo: number
  preco: number
  ativo: boolean
}

export type Plano = {
  id: string
  nome: string
  descricao: string
  preco: number
  ciclo: "mensal" | "anual"
  recursos: string[]
  stripe_link: string
  ativo: boolean
}

export type Cobranca = {
  id: string
  cliente_email: string
  plano_nome: string
  valor: number
  vencimento: string
  status: StatusCobranca
  stripe_link: string
  observacao: string
  pago_em: string
}

export type Declaracao = {
  id: string
  cliente_email: string
  tipo: string
  competencia: string
  data_entrega: string
  valor_apurado: number
  valor_pago: number
  status: string
  observacao: string
}

export type Pedido = {
  id: string
  cliente_email: string
  competencia: string
  tipo: "restituicao" | "compensacao"
  tributo: string
  valor: number
  protocolo: string
  data_pedido: string
  status: StatusPedido
  observacao: string
}

export type Escritorio = {
  razao_social: string
  cnpj: string
  email_notas: string
  certificado_validade: string
  certificado_nome: string
}

export type Alterdata = {
  token: string
  conectado: boolean
  empresas: string[]
}

export type Conexao = {
  id: string
  cliente_email: string
  consumer_key: string
  consumer_secret: string
  jwt: string
  cnpj_contratante: string
  cnpj_autor: string
  perfil: "proprio" | "terceiros"
  ambiente: "producao" | "homologacao"
  validada: boolean
  ultimo_teste: string
  ultimo_retorno: string
  nsu: string
}

export type Comunicacao = {
  whatsapp: string
  whatsapp_conectado: boolean
  smtp_nome: string
  smtp_email: string
  smtp_host: string
  smtp_porta: string
  smtp_senha: string
}

export type Aviso = {
  push: boolean
  email: boolean
  whatsapp: boolean
  emails: string
  whatsapp_destino: string
}

export type AppState = {
  users: User[]
  clientes: Cliente[]
  notas: Nota[]
  produtos: Produto[]
  planos: Plano[]
  cobrancas: Cobranca[]
  declaracoes: Declaracao[]
  pedidos: Pedido[]
  escritorio: Escritorio
  alterdata: Alterdata
  conexoes: Conexao[]
  comunicacao: Record<string, Comunicacao>
  avisos: Record<string, Aviso>
  sessionEmail: string | null
  empresaId: string
}

export type Periodo = "mes" | "90" | "ano" | "tudo"
