import assert from "node:assert/strict"
import { gzipSync } from "node:zlib"
import { lerCadastro, lerCorpo } from "../lib/cadastro-nacional"

const vazio = lerCadastro({ StatusProcessamento: "NENHUM_DOCUMENTO_LOCALIZADO" }, "12345678000199")
assert.equal(vazio, null)

const achou = lerCadastro({
  StatusProcessamento: "DOCUMENTOS_LOCALIZADOS",
  ListaCadastroMunicipal: [{
    CodigoMunicipio: 1721000,
    CodigoUF: 17,
    OpcaoSimplesNacional: "ME_EPP",
    InfCad: {
      Inscricao: "12345678000199",
      RazaoSocial: "REIS REPRESENTACAO E SERVICOS LTDA",
      NomeFantasia: "REIS",
      InscricaoMunicipal: "998877",
      InfoEndereco: { CEP: "77800-000" },
      SituacaoEmissaoNFSe: "HABILITADO",
    },
  }],
}, "12345678000199")

assert.equal(achou?.razao_social, "REIS REPRESENTACAO E SERVICOS LTDA")
assert.equal(achou?.nome_fantasia, "REIS")
assert.equal(achou?.im, "998877")
assert.equal(achou?.cep, "77800000")
assert.equal(achou?.uf, "TO")
assert.equal(achou?.regime, "simples")
assert.throws(() => lerCadastro({ StatusProcessamento: "REJEICAO", Erros: [{ Codigo: "E1", Descricao: "Consulta recusada" }] }, "123"), /Consulta recusada/)

const compactado = gzipSync(Buffer.from(JSON.stringify({ StatusProcessamento: "DOCUMENTOS_LOCALIZADOS", ListaCadastroMunicipal: [{ CodigoUF: 17, InfCad: { RazaoSocial: "EMPRESA GZIP" } }] })))
const aberto = lerCorpo(compactado, "")
assert.equal(lerCadastro(aberto || {}, "12345678000199")?.razao_social, "EMPRESA GZIP")
console.log("cadastro ok")
