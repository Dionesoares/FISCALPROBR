import { digits } from "@/lib/format"

export type PedidoDps = {
  numero: string
  cnpj: string
  im: string
  regime: "simples" | "presumido" | "real"
  semTomador: boolean
  tomador: string
  documento: string
  email: string
  telefone: string
  cep: string
  logradouro: string
  numeroEndereco: string
  bairro: string
  descricao: string
  codigo: string
  nbs: string
  valor: number
  iss: number
  aliquotaSimples: number
  issTributacao: string
  issRetencao: string
  ibs: boolean
  cstIbs: string
  classificacao: string
  indicador?: string
  cLocEmi: string
  cMunToma: string
  dhEmi: string
}

function xml(valor: unknown) {
  return String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function codigoServico(valor: string) {
  const numeros = digits(valor)
  if (numeros.length !== 6) throw new Error("O código de tributação nacional precisa ter 6 dígitos.")
  return numeros
}

export function numeroDpsDoXml(xml: string) {
  if (!xml) return 0
  let maior = 0
  for (const encontrado of xml.matchAll(/<(?:[\w.-]+:)?nDPS>(\d+)<\/(?:[\w.-]+:)?nDPS>/gi)) {
    maior = Math.max(maior, Number(encontrado[1]) || 0)
  }
  return maior
}

export async function escolherNumeroLivre(inicio: number, existe: (numero: number) => Promise<boolean | null> | boolean | null) {
  const base = Math.max(1, Math.floor(inicio) || 1)
  if ((await existe(base)) !== true) return base
  let ocupado = base
  let livre = base
  let salto = 1
  for (let tentativa = 0; tentativa < 20 && livre < 100000000000000; tentativa += 1) {
    livre = ocupado + salto
    if ((await existe(livre)) !== true) break
    ocupado = livre
    salto *= 2
  }
  let baixo = ocupado + 1
  let alto = Math.max(baixo, livre)
  while (baixo < alto) {
    const meio = Math.floor((baixo + alto) / 2)
    if ((await existe(meio)) === true) baixo = meio + 1
    else alto = meio
  }
  return baixo
}

export function idDps(cLocEmi: string, cnpj: string, numero: string) {
  const municipio = digits(cLocEmi).padStart(7, "0").slice(-7)
  const inscricao = digits(cnpj).padStart(14, "0").slice(-14)
  const serie = "00001"
  const nDps = digits(numero).replace(/^0+/, "") || "1"
  if (!/^[1-9][0-9]{0,14}$/.test(nDps)) throw new Error("O número da DPS é inválido.")
  const id = `DPS${municipio}2${inscricao}${serie}${nDps.padStart(15, "0")}`
  if (!/^DPS[0-9]{42}$/.test(id)) throw new Error("Não foi possível montar o identificador da DPS.")
  return { id, serie, nDps }
}

export function montarDps(pedido: PedidoDps) {
  const { id, serie, nDps } = idDps(pedido.cLocEmi, pedido.cnpj, pedido.numero)
  const cnpj = digits(pedido.cnpj)
  const im = digits(pedido.im)
  const optante = pedido.regime === "simples"
  const tribIssqn = pedido.issTributacao === "3" || pedido.issTributacao === "4" ? pedido.issTributacao : "1"
  const retencao = pedido.issRetencao === "2" || pedido.issRetencao === "3" ? pedido.issRetencao : "1"
  const nbs = digits(pedido.nbs)
  const competencia = pedido.dhEmi.slice(0, 10)
  const toma = pedido.semTomador ? "" : tomadorXml(pedido)
  const ibs = pedido.ibs ? ibsXml(pedido) : ""
  const aliquota = !optante && tribIssqn === "1" && pedido.iss >= 0 && pedido.iss < 10 ? `<pAliq>${pedido.iss.toFixed(2)}</pAliq>` : ""
  const totalTributos = optante ? `<pTotTribSN>${percentualSimples(pedido.aliquotaSimples)}</pTotTribSN>` : `<indTotTrib>0</indTotTrib>`

  const corpo = `<DPS xmlns="http://www.sped.fazenda.gov.br/nfse" versao="1.01"><infDPS Id="${id}"><tpAmb>1</tpAmb><dhEmi>${xml(pedido.dhEmi)}</dhEmi><verAplic>FISCALPROBR</verAplic><serie>${serie}</serie><nDPS>${nDps}</nDPS><dCompet>${competencia}</dCompet><tpEmit>1</tpEmit><cLocEmi>${digits(pedido.cLocEmi)}</cLocEmi><prest><CNPJ>${cnpj}</CNPJ>${im ? `<IM>${xml(im.slice(0, 15))}</IM>` : ""}<regTrib><opSimpNac>${optante ? "3" : "1"}</opSimpNac>${optante ? "<regApTribSN>1</regApTribSN>" : ""}<regEspTrib>0</regEspTrib></regTrib></prest>${toma}<serv><locPrest><cLocPrestacao>${digits(pedido.cLocEmi)}</cLocPrestacao></locPrest><cServ><cTribNac>${codigoServico(pedido.codigo)}</cTribNac><xDescServ>${texto(pedido.descricao)}</xDescServ>${nbs.length === 9 ? `<cNBS>${nbs}</cNBS>` : ""}</cServ></serv><valores><vServPrest><vServ>${money(pedido.valor)}</vServ></vServPrest><trib><tribMun><tribISSQN>${tribIssqn}</tribISSQN><tpRetISSQN>${retencao}</tpRetISSQN>${aliquota}</tribMun><totTrib>${totalTributos}</totTrib></trib></valores>${ibs}</infDPS></DPS>`
  return { xml: corpo, id }
}

function texto(valor: string, limite = 2000) {
  const limpo = valor
    .replace(/[^\t\n\r\u0020-\u00ff]/g, " ")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  return xml(limpo.slice(0, limite) || "Servico")
}

function percentualSimples(valor: number) {
  if (!(valor > 0) || valor >= 100) throw new Error("Informe a alíquota aproximada do Simples Nacional, maior que zero e menor que 100.")
  return valor.toFixed(2)
}

function money(valor: number) {
  const numero = Math.round(valor * 100) / 100
  if (numero <= 0) return "0.00"
  return numero.toFixed(2)
}

function tomadorXml(pedido: PedidoDps) {
  const documento = digits(pedido.documento)
  const identificacao = documento.length === 14 ? `<CNPJ>${documento}</CNPJ>` : `<CPF>${documento}</CPF>`
  const telefone = digits(pedido.telefone)
  const email = pedido.email.trim()
  const fone = telefone.length >= 6 && telefone.length <= 20 ? `<fone>${telefone}</fone>` : ""
  const correio = email ? `<email>${xml(email.slice(0, 80))}</email>` : ""
  return `<toma>${identificacao}<xNome>${xml(pedido.tomador.slice(0, 300))}</xNome><end><endNac><cMun>${digits(pedido.cMunToma)}</cMun><CEP>${digits(pedido.cep)}</CEP></endNac><xLgr>${texto(pedido.logradouro, 255)}</xLgr><nro>${texto(pedido.numeroEndereco || "S/N", 60)}</nro><xBairro>${texto(pedido.bairro || "Centro", 60)}</xBairro></end>${fone}${correio}</toma>`
}

function ibsXml(pedido: PedidoDps) {
  const cst = digits(pedido.cstIbs).padStart(3, "0").slice(-3)
  const classe = digits(pedido.classificacao).padStart(6, "0").slice(-6)
  const consumidor = pedido.semTomador || digits(pedido.documento).length === 11 ? "1" : "0"
  const informado = digits(pedido.indicador || "")
  const indicador = informado.length === 6 ? informado : pedido.semTomador ? "050101" : "100301"
  return `<IBSCBS><finNFSe>0</finNFSe><indFinal>${consumidor}</indFinal><cIndOp>${indicador}</cIndOp><indDest>0</indDest><valores><trib><gIBSCBS><CST>${cst}</CST><cClassTrib>${classe}</cClassTrib></gIBSCBS></trib></valores></IBSCBS>`
}
