import assert from "node:assert/strict"
import { createSeed } from "../lib/seed"
import { abrirSessao, acessoBloqueado, apurarCreditos, cancelarNota, clienteVazio, clientesDoEscritorio, criarContador, criarNota, excluirNota, login, notasVisiveis, proximoNumero, resumoDashboard, salvarCliente, transmitir, ultimasEmissoes } from "../lib/domain"

const seed = createSeed()
assert.equal(seed.clientes.length, 0)
assert.equal(seed.notas.length, 0)
assert.equal(login(seed, "dione2010@gmail.com", "qualquer").error, "E-mail ou senha inválidos")
const admin = abrirSessao(seed, "dione2010@gmail.com").state
assert.equal(admin.sessionEmail, "dione2010@gmail.com")
assert.equal(notasVisiveis(admin).length, 0)

const base = {
  cliente_email: "empresa@exemplo.com",
  cliente_nome: "Empresa Exemplo Ltda",
  cliente_cnpj: "12345678000195",
  direcao: "saida" as const,
  tipo: "NFS-e" as const,
  serie: "1",
  emissao: "2026-11-29",
  competencia: "2026-11",
  emitente: "Empresa Exemplo Ltda",
  cnpj_emitente: "12345678000195",
  tomador: "Cliente Teste",
  tomador_documento: "12345678901",
  tomador_email: "",
  tomador_telefone: "",
  tomador_endereco: "",
  descricao: "Serviço de teste",
  valor: 100,
  codigo_tributacao_nacional: "170101",
  nbs: "1.1517.10.00",
  iss_aliquota: 2,
  iss_tributacao: "1",
  iss_retencao: "1",
  cst_pis_cofins: "01",
  pis_cofins_retencao: "0",
  ibs_cbs: true,
  cst_ibs_cbs: "000",
  classificacao_tributaria: "000001",
  municipio_prestacao: "Araguaína/TO",
  enviado_email: false,
  enviado_whatsapp: false,
  repetir_mensal: false,
}

const criada = criarNota(admin, base)
assert.equal(criada.nota?.situacao, "pendente")
assert.equal(criada.nota?.numero, "1")
assert.ok(criada.nota)
const repetida = criarNota(criada.state, { ...base, numero: "7" })
const comDps = {
  ...repetida.state,
  notas: repetida.state.notas.map((nota) => nota.numero === "7" ? { ...nota, xml_conteudo: "<nDPS>15</nDPS>" } : nota),
}
assert.equal(proximoNumero(comDps, base.cliente_cnpj), "16")

const transmitida = transmitir(criada.state, criada.nota.id, new Date("2026-11-29T15:00:00Z"))
assert.equal(transmitida.chave?.length, 50)
const autorizada = transmitida.state.notas.find((nota) => nota.id === criada.nota?.id)
assert.equal(autorizada?.situacao, "autorizada")
assert.match(autorizada?.xml_conteudo || "", /xmlns="http:\/\/www.sped.fazenda.gov.br\/nfse"/)
assert.match(autorizada?.xml_conteudo || "", /<nNFSe>1<\/nNFSe>/)

const bloqueio = excluirNota(transmitida.state, criada.nota.id)
assert.match(bloqueio.error || "", /Cancele/)

const cancelada = cancelarNota(transmitida.state, criada.nota.id, "valor incorreto")
assert.equal(cancelada.state.notas.find((nota) => nota.id === criada.nota?.id)?.situacao, "cancelada")

const creditos = apurarCreditos(cancelada.state, "empresa@exemplo.com")
assert.equal(creditos.aliquota, 0.264)

const empresa = { ...clienteVazio(), id: "c1", razao_social: "Empresa Exemplo Ltda", cnpj: "12345678000195", email: "empresa@exemplo.com", cancelar_acesso_vencido: true }
const comAcesso = {
  ...seed,
  clientes: [empresa],
  users: [{ id: "u1", nome: "Empresa", email: empresa.email, senha: "cliente", role: "cliente" as const, clienteId: "c1" }],
  cobrancas: [{ id: "cob", cliente_email: empresa.email, plano_nome: "Mensal", valor: 39.9, vencimento: "2020-01-01", status: "pendente" as const, stripe_link: "", observacao: "", pago_em: "" }],
}
assert.equal(acessoBloqueado(comAcesso, empresa), true)
assert.equal(login(comAcesso, empresa.email, "cliente").error, "O acesso desta empresa foi cancelado porque o plano venceu.")
assert.equal(login({ ...comAcesso, clientes: [{ ...empresa, cancelar_acesso_vencido: false }] }, empresa.email, "cliente").state.sessionEmail, empresa.email)

const comContador = criarContador(seed, { nome: "Contador Um", email: "contador@exemplo.com", senha: "acesso" })
assert.equal(comContador.error, undefined)
const outro = salvarCliente(comContador.state, { ...clienteVazio(), id: "c-admin", razao_social: "Cliente do Admin", cnpj: "11222333000181", email: "admin-cli@exemplo.com", criado_por: "dione2010@gmail.com" }, "senha1", "dione2010@gmail.com")
const proprio = salvarCliente(outro.state, { ...clienteVazio(), id: "c-cont", razao_social: "Cliente do Contador", cnpj: "44555666000172", email: "cont-cli@exemplo.com" }, "senha2", "contador@exemplo.com")
const sessaoContador = abrirSessao(proprio.state, "contador@exemplo.com").state
assert.deepEqual(clientesDoEscritorio(sessaoContador).map((cliente) => cliente.id), ["c-cont"])
const notaDoCliente = criarNota(abrirSessao(proprio.state, "dione2010@gmail.com").state, { ...base, cliente_email: "outro@exemplo.com", cliente_cnpj: "11222333000181", cliente_nome: "Cliente do Admin" })
const visaoCliente = notasVisiveis(abrirSessao(notaDoCliente.state, "admin-cli@exemplo.com").state)
assert.equal(visaoCliente.length, 1)
assert.equal(notasVisiveis({ ...notaDoCliente.state, sessionEmail: "dione2010@gmail.com", empresaId: "" }).some((nota) => nota.cliente_cnpj === "11222333000181"), true)
const emitidaAntiga = transmitir(notaDoCliente.state, notaDoCliente.nota!.id, new Date("2026-11-29T15:00:00Z"))
const painelAdmin = ultimasEmissoes({ ...emitidaAntiga.state, sessionEmail: "dione2010@gmail.com", empresaId: "" })
const painelCliente = ultimasEmissoes(abrirSessao(emitidaAntiga.state, "admin-cli@exemplo.com").state)
assert.equal(painelAdmin.some((nota) => nota.numero === notaDoCliente.nota?.numero && nota.situacao === "autorizada"), true)
assert.equal(painelCliente.some((nota) => nota.numero === notaDoCliente.nota?.numero && nota.situacao === "autorizada"), true)
const comPendencia = criarNota(emitidaAntiga.state, { ...base, cliente_email: "admin-cli@exemplo.com", cliente_cnpj: "11222333000181", valor: 25, numero: "3" })
const resumo = resumoDashboard({ ...comPendencia.state, sessionEmail: "dione2010@gmail.com", empresaId: "" }, "tudo", new Date("2026-12-04T12:00:00"))
assert.equal(resumo.quantidade, 1)
assert.equal(resumo.processamento, 1)
assert.equal(resumo.valor, 125)
assert.equal(salvarCliente(seed, { ...clienteVazio(), razao_social: "Sem senha", cnpj: "11222333000181", email: "novo@exemplo.com" }, "", "dione2010@gmail.com").error, "Crie uma senha de acesso com pelo menos 4 caracteres e envie ao cliente.")

console.log("domain ok")
