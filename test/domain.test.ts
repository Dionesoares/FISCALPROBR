import assert from "node:assert/strict"
import { createSeed } from "../lib/seed"
import { abrirSessao, apurarCreditos, cancelarNota, criarNota, excluirNota, login, notasVisiveis, transmitir } from "../lib/domain"

const seed = createSeed()
assert.equal(login(seed, "dione2010@gmail.com", "qualquer").error, "E-mail ou senha inválidos")
const admin = abrirSessao(seed, "dione2010@gmail.com").state
assert.equal(admin.sessionEmail, "dione2010@gmail.com")
assert.equal(notasVisiveis(admin).length, seed.notas.length)

const focada = { ...admin, empresaId: "cli-padaria" }
assert.ok(notasVisiveis(focada).every((nota) => nota.cliente_email === "joao@padaria.demo"))

const cliente = abrirSessao(seed, "joao@padaria.demo").state
assert.ok(notasVisiveis(cliente).every((nota) => nota.cliente_email === "joao@padaria.demo"))

const criada = criarNota(focada, {
  cliente_email: "joao@padaria.demo",
  cliente_nome: "Padaria Bom Pão Ltda",
  cliente_cnpj: "12345678000195",
  direcao: "saida",
  tipo: "NFS-e",
  serie: "1",
  emissao: "2026-11-29",
  competencia: "2026-11",
  emitente: "Padaria Bom Pão Ltda",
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
})
assert.equal(criada.nota?.situacao, "pendente")
assert.ok(criada.nota)

const bloqueio = excluirNota(focada, "nf-1")
assert.match(bloqueio.error || "", /Cancele/)

const transmitida = transmitir(criada.state, criada.nota.id, new Date("2026-11-29T15:00:00Z"))
assert.equal(transmitida.chave?.length, 50)
assert.equal(transmitida.state.notas.find((nota) => nota.id === criada.nota?.id)?.situacao, "autorizada")

const cancelada = cancelarNota(transmitida.state, criada.nota.id, "valor incorreto")
assert.equal(cancelada.state.notas.find((nota) => nota.id === criada.nota?.id)?.situacao, "cancelada")

const creditos = apurarCreditos(seed, "joao@padaria.demo")
assert.ok(creditos.linhas.length > 0)
assert.equal(creditos.aliquota, 0.264)

console.log("domain ok")
