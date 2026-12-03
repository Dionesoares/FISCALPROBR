import assert from "node:assert/strict"
import test from "node:test"
import forge from "node-forge"
import { escolherNumeroLivre, idDps, montarDps, numeroDpsDoXml } from "../lib/dps"
import { abrirPfx, assinarDps } from "../lib/sefin"

assert.equal(numeroDpsDoXml("<DPS><nDPS>4</nDPS><nDPS>18</nDPS></DPS>"), 18)
test("escolhe o próximo número de DPS que ainda não virou NFS-e", async () => {
  const ocupados = new Set([1, 2, 3, 4, 5])
  assert.equal(await escolherNumeroLivre(1, (numero) => ocupados.has(numero)), 6)
  assert.equal(await escolherNumeroLivre(9, (numero) => ocupados.has(numero)), 9)
  assert.equal(await escolherNumeroLivre(1, () => null), 1)
})

const identificador = idDps("1721000", "12345678000195", "1")
assert.equal(identificador.id, "DPS172100021234567800019500001000000000000001")
assert.equal(identificador.id.length, 45)

const dps = montarDps({
  numero: "1",
  cnpj: "12345678000195",
  im: "",
  regime: "simples",
  semTomador: true,
  tomador: "",
  documento: "",
  email: "",
  telefone: "",
  cep: "",
  logradouro: "",
  numeroEndereco: "",
  bairro: "",
  descricao: "Análise e desenvolvimento de sistemas",
  codigo: "010101",
  nbs: "1.1501.10.00",
  valor: 50,
  iss: 2.01,
  aliquotaSimples: 6,
  issTributacao: "1",
  issRetencao: "1",
  ibs: true,
  cstIbs: "000",
  classificacao: "000001",
  cLocEmi: "1721000",
  cMunToma: "1721000",
  dhEmi: "2026-11-30T20:00:00-03:00",
})
assert.match(dps.xml, /<cTribNac>010101<\/cTribNac><xDescServ>Análise e desenvolvimento de sistemas<\/xDescServ><cNBS>115011000<\/cNBS>/)
assert.doesNotMatch(dps.xml, /<toma>/)
assert.match(dps.xml, /<pTotTribSN>6.00<\/pTotTribSN>/)
assert.doesNotMatch(dps.xml, /<indTotTrib>/)

const comTomador = montarDps({
  ...{
    numero: "1",
    cnpj: "12345678000195",
    im: "",
    regime: "presumido" as const,
    semTomador: false,
    tomador: "Cliente Teste",
    documento: "12345678000195",
    email: "cliente@exemplo.com",
    telefone: "63999999999",
    cep: "77000000",
    logradouro: "Avenida JK",
    numeroEndereco: "100",
    bairro: "Centro",
    descricao: "Análise e desenvolvimento de sistemas",
    codigo: "010101",
    nbs: "1.1501.10.00",
    valor: 50,
    iss: 2.01,
    aliquotaSimples: 0,
    issTributacao: "1",
    issRetencao: "1",
    ibs: true,
    cstIbs: "000",
    classificacao: "000001",
    cLocEmi: "1721000",
    cMunToma: "1721000",
    dhEmi: "2026-11-30T20:00:00-03:00",
  },
})
assert.match(comTomador.xml, /<xNome>Cliente Teste<\/xNome><end><endNac>/)
assert.match(comTomador.xml, /<\/xBairro><\/end><fone>63999999999<\/fone><email>cliente@exemplo.com<\/email>/)
assert.match(comTomador.xml, /<pAliq>2.01<\/pAliq>/)
assert.match(comTomador.xml, /<indTotTrib>0<\/indTotTrib>/)
assert.doesNotMatch(comTomador.xml, /<pTotTribSN>/)

const keys = forge.pki.rsa.generateKeyPair(2048)
const cert = forge.pki.createCertificate()
cert.publicKey = keys.publicKey
cert.serialNumber = "01"
cert.validity.notBefore = new Date()
cert.validity.notAfter = new Date(Date.now() + 86400000)
const attrs = [{ name: "commonName", value: "Empresa Teste" }]
cert.setSubject(attrs)
cert.setIssuer(attrs)
cert.sign(keys.privateKey, forge.md.sha256.create())
const p12 = forge.pkcs12.toPkcs12Asn1(keys.privateKey, [cert], "senha-teste", { algorithm: "3des" })
const der = forge.asn1.toDer(p12).getBytes()
const aberto = abrirPfx(Buffer.from(der, "binary"), "senha-teste")
const assinado = assinarDps(dps.xml, dps.id, aberto)
assert.match(assinado, /<Signature xmlns="http:\/\/www.w3.org\/2000\/09\/xmldsig#">/)
assert.doesNotMatch(assinado, /<ds:Signature/)
assert.match(assinado, new RegExp(`URI="#${dps.id}"`))

console.log("dps ok")
