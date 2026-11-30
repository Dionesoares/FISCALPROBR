export type CertificadoAberto = {
  titular: string
  validade: string
}

export async function abrirCertificado(arquivo: File, senha: string): Promise<CertificadoAberto> {
  const forge = (await import("node-forge")).default
  const bytes = new Uint8Array(await arquivo.arrayBuffer())
  let binario = ""
  for (let indice = 0; indice < bytes.length; indice += 1) binario += String.fromCharCode(bytes[indice])
  let certificado
  try {
    const asn1 = forge.asn1.fromDer(binario)
    const pacote = forge.pkcs12.pkcs12FromAsn1(asn1, senha)
    certificado = pacote.getBags({ bagType: forge.pki.oids.certBag })[forge.pki.oids.certBag]?.[0]?.cert
  } catch {
    throw new Error("Não foi possível abrir o certificado. Confira o arquivo A1 e a senha de acesso.")
  }
  if (!certificado) throw new Error("O arquivo não contém um certificado digital A1.")
  if (certificado.validity.notAfter.getTime() < Date.now()) {
    throw new Error("Este certificado digital está vencido.")
  }
  const titular = certificado.subject.getField("CN")?.value || "Titular não identificado"
  const fim = certificado.validity.notAfter
  const validade = `${fim.getFullYear()}-${String(fim.getMonth() + 1).padStart(2, "0")}-${String(fim.getDate()).padStart(2, "0")}`
  return { titular, validade }
}

export async function calculadoraOficialDisponivel(regime: "simples" | "presumido" | "real") {
  const url = regime === "simples" ? "http://127.0.0.1:8082/api/versao" : "http://127.0.0.1:8080/api/calculadora/dados-abertos/aliquota-uniao"
  try {
    await fetch(url, { mode: "no-cors", cache: "no-store" })
    return true
  } catch {
    return false
  }
}
