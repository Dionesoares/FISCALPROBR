import { NextResponse } from "next/server"
import { completarCodigos, emitirNaSefin } from "@/lib/sefin"
import { digits } from "@/lib/format"

export const runtime = "nodejs"
export const maxDuration = 60

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const senha = String(body?.senha || "")
  const arquivo = Buffer.from(String(body?.certificado || ""), "base64")
  if (!senha || arquivo.length < 32) {
    return NextResponse.json({ error: "Selecione o certificado digital A1 e informe a senha de acesso." }, { status: 400 })
  }
  const cnpj = digits(String(body?.cnpj || ""))
  const documento = digits(String(body?.documento || ""))
  const semTomador = Boolean(body?.semTomador)
  if (cnpj.length !== 14) return NextResponse.json({ error: "Informe o CNPJ da empresa emitente." }, { status: 400 })
  if (!semTomador && documento.length !== 11 && documento.length !== 14) {
    return NextResponse.json({ error: "Informe o CPF ou CNPJ do tomador." }, { status: 400 })
  }
  if (!semTomador && (!String(body?.municipio || "").trim() || digits(String(body?.cep || "")).length !== 8)) {
    return NextResponse.json({ error: "Informe o município e o CEP do tomador." }, { status: 400 })
  }
  try {
    const codigos = await completarCodigos({
      numero: String(body?.numero || "1"),
      cnpj,
      im: String(body?.im || ""),
      regime: body?.regime === "presumido" || body?.regime === "real" ? body.regime : "simples",
      semTomador,
      tomador: String(body?.tomador || ""),
      documento,
      email: String(body?.email || ""),
      telefone: String(body?.telefone || ""),
      cep: String(body?.cep || ""),
      logradouro: String(body?.logradouro || ""),
      numeroEndereco: String(body?.numeroEndereco || ""),
      bairro: String(body?.bairro || ""),
      descricao: String(body?.descricao || ""),
      codigo: String(body?.codigo || ""),
      nbs: String(body?.nbs || ""),
      valor: Number(body?.valor) || 0,
      iss: Number(body?.iss) || 0,
      aliquotaSimples: Number(body?.aliquotaSimples) || 0,
      issTributacao: String(body?.issTributacao || "1"),
      issRetencao: String(body?.issRetencao || "1"),
      ibs: body?.ibs !== false,
      cstIbs: String(body?.cstIbs || "000"),
      classificacao: String(body?.classificacao || "000001"),
      cidade: String(body?.cidade || ""),
      uf: String(body?.uf || ""),
      municipio: String(body?.municipio || ""),
      ufTomador: String(body?.ufTomador || ""),
    })
    if ((Number(body?.valor) || 0) <= 0) return NextResponse.json({ error: "Informe o valor do serviço." }, { status: 400 })
    const resultado = await emitirNaSefin({ ...codigos, numero: String(body?.numero || "1"), cnpj, im: String(body?.im || ""), regime: body?.regime === "presumido" || body?.regime === "real" ? body.regime : "simples", semTomador, tomador: String(body?.tomador || ""), documento, email: String(body?.email || ""), telefone: String(body?.telefone || ""), cep: String(body?.cep || ""), logradouro: String(body?.logradouro || ""), numeroEndereco: String(body?.numeroEndereco || ""), bairro: String(body?.bairro || ""), descricao: String(body?.descricao || ""), codigo: String(body?.codigo || ""), nbs: String(body?.nbs || ""), valor: Number(body?.valor) || 0, iss: Number(body?.iss) || 0, aliquotaSimples: Number(body?.aliquotaSimples) || 0, issTributacao: String(body?.issTributacao || "1"), issRetencao: String(body?.issRetencao || "1"), ibs: body?.ibs !== false, cstIbs: String(body?.cstIbs || "000"), classificacao: String(body?.classificacao || "000001"), indicador: String(body?.indicador || "") }, arquivo, senha)
    return NextResponse.json(resultado)
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Não foi possível emitir a NFS-e no ambiente nacional."
    return NextResponse.json({ error: mensagem }, { status: 422 })
  }
}
