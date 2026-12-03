import assert from "node:assert/strict"
import { randomBytes } from "node:crypto"
import { gzipSync } from "node:zlib"
import { lerRespostaEmissao } from "../lib/sefin"

const xml = `<NFSe xmlns="http://www.sped.fazenda.gov.br/nfse"><infNFSe Id="NFS${"1".repeat(50)}">${randomBytes(5000).toString("base64")}</infNFSe></NFSe>`
const corpo = JSON.stringify({
  idDps: "DPS172100021234567800019500001000000000000001",
  chaveAcesso: "1".repeat(50),
  nfseXmlGZipB64: gzipSync(Buffer.from(xml)).toString("base64"),
})
assert.ok(corpo.length > 4000)
const lida = lerRespostaEmissao(201, corpo, "fallback", "6")
assert.equal(lida.chave, "1".repeat(50))
assert.match(lida.xml, /<NFSe[\s>]/)
assert.equal(lida.numero, "6")
assert.equal(lida.protocolo, "DPS172100021234567800019500001000000000000001")

assert.throws(() => lerRespostaEmissao(400, JSON.stringify({ erros: [{ codigo: "E0014", descricao: "DPS já existente" }] })), /E0014/)
console.log("resposta ok")
