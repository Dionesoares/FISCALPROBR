import assert from "node:assert/strict"
import { gzipSync } from "node:zlib"
import { enderecosDanfse, juntarCookies, loginDoPortal, pdfDaResposta } from "../lib/danfse-nacional"

const pdf = Buffer.from("%PDF-1.4 oficial")
assert.equal(pdfDaResposta(pdf)?.toString(), pdf.toString())
assert.equal(pdfDaResposta(gzipSync(pdf), "gzip")?.toString(), pdf.toString())

const compactado = gzipSync(pdf).toString("base64")
const json = Buffer.from(JSON.stringify({ chaveAcesso: "1".repeat(50), nfsePdfGZipB64: compactado }))
assert.equal(pdfDaResposta(json)?.toString(), pdf.toString())
assert.equal(pdfDaResposta(Buffer.from("sem pdf")), null)
assert.equal(juntarCookies("a=1", ["b=2; Path=/", "a=3; Secure"]), "a=3; b=2")
const restrita = enderecosDanfse("17210002254696861000185000000000000426124318982551")
assert.match(restrita[0].certificado, /certificado\.producaorestrita\.nfse\.gov\.br/)
assert.match(restrita[0].download, /www\.producaorestrita\.nfse\.gov\.br/)
const producao = enderecosDanfse(`17210001${"0".repeat(42)}`)
assert.match(producao[0].certificado, /https:\/\/certificado\.nfse\.gov\.br\//)
assert.equal(loginDoPortal(restrita[0].download), "https://www.producaorestrita.nfse.gov.br/EmissorNacional/Certificado")
assert.equal(loginDoPortal(producao[0].download), "https://www.nfse.gov.br/EmissorNacional/Certificado")

console.log("danfse nacional ok")
