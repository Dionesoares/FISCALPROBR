import assert from "node:assert/strict"
import { lerCadastro } from "../lib/cadastro-nacional"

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
console.log("cadastro ok")
