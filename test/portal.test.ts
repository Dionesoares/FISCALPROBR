import assert from "node:assert/strict"
import { createSeed } from "../lib/seed"
import { abrirSessao, incorporarNotasPortal, notasVisiveis } from "../lib/domain"
import { chavesCanceladas, motivoCancelamento, notaDoXml } from "../lib/nfse-portal"

const chave = "17210001212345678000195000000000000126010000000011"
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<NFSe xmlns="http://www.sped.fazenda.gov.br/nfse"><infNFSe Id="NFS${chave}"><nNFSe>15</nNFSe><cStat>100</cStat><dhProc>2026-11-20T10:00:00-03:00</dhProc><emit><CNPJ>12345678000195</CNPJ><xNome>Traffic Clicks Ltda</xNome></emit><valores><vServ>50.00</vServ><pAliqAplic>2.01</pAliqAplic></valores><DPS><infDPS><serie>00001</serie><dCompet>2026-11-01</dCompet><prest><CNPJ>12345678000195</CNPJ></prest><toma><CNPJ>99888777000155</CNPJ><xNome>Cliente Real</xNome></toma><serv><cServ><cTribNac>010101</cTribNac><xDescServ>Análise e desenvolvimento</xDescServ></cServ></serv></infDPS></DPS></infNFSe></NFSe>`

const nota = notaDoXml(xml, "12345678000195")
assert.ok(nota)
assert.equal(nota?.chave, chave)
assert.equal(nota?.numero, "15")
assert.equal(nota?.tomador, "Cliente Real")
assert.equal(nota?.valor, 50)
assert.equal(notaDoXml(xml, "99888777000155"), null)

const evento = `<evento><infEvento><tpEvento>101101</tpEvento><chNFSe>${chave}</chNFSe></infEvento></evento>`
assert.deepEqual(chavesCanceladas(evento), [chave])
const oficial = `<pedRegEvento><infPedReg><chNFSe>${chave}</chNFSe><e101101><xDesc>Cancelamento de NFS-e</xDesc><xMotivo>Serviço não prestado</xMotivo></e101101></infPedReg></pedRegEvento>`
assert.deepEqual(chavesCanceladas(oficial), [chave])
assert.equal(motivoCancelamento(oficial), "Serviço não prestado")

const state = abrirSessao(createSeed(), "dione2010@gmail.com").state
const cliente = { email: "empresa@exemplo.com", razao_social: "Traffic Clicks Ltda", cnpj: "12345678000195" }
const comCliente = { ...state, clientes: [{ id: "c1", razao_social: cliente.razao_social, nome_fantasia: "", cnpj: cliente.cnpj, email: cliente.email, telefone: "", cidade: "Palmas", uf: "TO", im: "", cep: "", logradouro: "", numero: "", bairro: "", regime: "simples" as const, certificado_validade: "", certificado_nome: "", certificado_conteudo: "", certificado_senha: "", status: "ativo" as const, cancelar_acesso_vencido: false, produtos: [], plano_valor: 0, situacao_pagamento: "sem_cobranca" as const, observacao: "", arquivado: false, criado_por: "dione2010@gmail.com" }], empresaId: "c1" }
const importada = incorporarNotasPortal(comCliente, cliente, [nota!], [])
assert.equal(importada.incluidas, 1)
assert.equal(notasVisiveis(importada.state).length, 1)
assert.match(importada.state.notas[0].xml_conteudo, /<nNFSe>15<\/nNFSe>/)
const deNovo = incorporarNotasPortal(importada.state, cliente, [nota!], [chave])
assert.equal(deNovo.incluidas, 0)
assert.equal(deNovo.atualizadas, 1)
assert.equal(deNovo.state.notas[0].situacao, "cancelada")

console.log("portal ok")
