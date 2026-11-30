import { digits } from "@/lib/format"
import type { Nota } from "@/lib/types"

export const EMISSOR_LOGIN_URL = "https://www.nfse.gov.br/EmissorNacional/Login?ReturnUrl=%2fEmissorNacional"
export const EMISSOR_CERTIFICADO_URL = "https://certificado.nfse.gov.br/EmissorNacional/Certificado"

function xml(valor: unknown) {
  return String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function documento(tag: string, valor: string) {
  const numeros = digits(valor)
  if (numeros.length === 14) return `<CNPJ>${numeros}</CNPJ>`
  if (numeros.length === 11) return `<CPF>${numeros}</CPF>`
  return `<${tag}>${xml(valor)}</${tag}>`
}

function local(municipio: string) {
  const [cidade, uf] = municipio.split("/").map((parte) => parte.trim())
  return { cidade: cidade || municipio || "", uf: uf || "" }
}

export function valoresDaNota(nota: Nota) {
  const iss = Math.round(nota.valor * (nota.iss_aliquota || 0)) / 100
  const retido = nota.iss_retencao === "2" || nota.iss_retencao === "3"
  const retencoes = retido ? iss : 0
  const liquido = Math.round((nota.valor - retencoes) * 100) / 100
  return { iss, retido, retencoes, liquido }
}

export function xmlNacional(nota: Nota) {
  const { cidade, uf } = local(nota.municipio_prestacao)
  const { iss, retencoes, liquido } = valoresDaNota(nota)
  const competencia = nota.emissao || `${nota.competencia}-01`
  const dh = nota.transmitida_em || `${competencia}T00:00:00-03:00`
  const id = `NFS${nota.chave || nota.numero}`
  return `<?xml version="1.0" encoding="UTF-8"?>
<NFSe versao="1.01" xmlns="http://www.sped.fazenda.gov.br/nfse">
  <infNFSe Id="${xml(id)}">
    <xLocEmi>${xml(cidade)}</xLocEmi>
    <xLocPrestacao>${xml(cidade)}</xLocPrestacao>
    <nNFSe>${xml(nota.numero)}</nNFSe>
    <xLocIncid>${xml(cidade)}</xLocIncid>
    <xTribNac>${xml(nota.codigo_tributacao_nacional)}</xTribNac>
    <xNBS>${xml(nota.nbs)}</xNBS>
    <verAplic>FISCALPROBR</verAplic>
    <ambGer>Sistema Nacional NFS-e</ambGer>
    <tpAmb>1</tpAmb>
    <cStat>${nota.situacao === "cancelada" ? "101" : "100"}</cStat>
    <dhProc>${xml(dh)}</dhProc>
    <nDFSe>${xml(nota.numero)}</nDFSe>
    <emit>
      ${documento("xNome", nota.cnpj_emitente)}
      <xNome>${xml(nota.emitente)}</xNome>
      <enderNac>
        <xMun>${xml(cidade)}</xMun>
        <UF>${xml(uf)}</UF>
      </enderNac>
    </emit>
    <valores>
      <vServPrest>${nota.valor.toFixed(2)}</vServPrest>
      <vBC>${nota.valor.toFixed(2)}</vBC>
      <pAliqAplic>${(nota.iss_aliquota || 0).toFixed(2)}</pAliqAplic>
      <vISSQN>${iss.toFixed(2)}</vISSQN>
      <vTotalRet>${retencoes.toFixed(2)}</vTotalRet>
      <vLiq>${liquido.toFixed(2)}</vLiq>
    </valores>
    <DPS versao="1.01">
      <infDPS Id="DPS${xml(nota.chave || nota.numero)}">
        <dhEmi>${xml(dh)}</dhEmi>
        <serie>${xml(nota.serie || "1")}</serie>
        <nDPS>${xml(nota.numero)}</nDPS>
        <dCompet>${xml(competencia)}</dCompet>
        <prest>
          ${documento("xNome", nota.cnpj_emitente)}
          <xNome>${xml(nota.emitente)}</xNome>
        </prest>
        <toma>
          ${documento("xNome", nota.tomador_documento)}
          <xNome>${xml(nota.tomador)}</xNome>
          <fone>${xml(nota.tomador_telefone)}</fone>
          <email>${xml(nota.tomador_email)}</email>
          <end>${xml(nota.tomador_endereco)}</end>
        </toma>
        <serv>
          <locPrest>
            <xLocPrestacao>${xml(cidade)}</xLocPrestacao>
            <UF>${xml(uf)}</UF>
          </locPrest>
          <cServ>
            <cTribNac>${xml(nota.codigo_tributacao_nacional)}</cTribNac>
            <cNBS>${xml(nota.nbs)}</cNBS>
            <xDescServ>${xml(nota.descricao)}</xDescServ>
          </cServ>
        </serv>
      </infDPS>
    </DPS>
    ${nota.situacao === "cancelada" ? `<motCancel>${xml(nota.motivo_cancelamento)}</motCancel>` : ""}
  </infNFSe>
</NFSe>
`
}
