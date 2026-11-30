"use client"

import { toast } from "sonner"
import { empresaEmFoco, currentUser } from "@/lib/domain"
import { digits, formatCnpj } from "@/lib/format"
import { useStore } from "@/lib/store"

export default function ComoChegamPage() {
  const { state } = useStore()
  const empresa = empresaEmFoco(state) || (currentUser(state)?.role === "admin" ? state.clientes[0] : null)
  const cnpj = state.escritorio.cnpj
  function copiar(valor: string) {
    navigator.clipboard.writeText(valor).then(() => toast.success("Copiado.")).catch(() => toast.error("Não foi possível copiar."))
  }
  if (!empresa) return <p className="text-sm">Selecione uma empresa.</p>
  const email = `notas.${digits(empresa.cnpj).slice(0, 8)}@fiscalprobr.demo`
  return (
    <section className="max-w-2xl space-y-4 rounded-xl border border-card-line bg-card p-4 text-[13px] leading-relaxed">
      <h2 className="font-heading text-lg font-bold">Como chegam as notas</h2>
      <p>Entrada, CT-e e NFS-e de terceiros chegam pelo certificado de cada cliente. Para as de saída, há três caminhos:</p>
      <ol className="list-decimal space-y-3 pl-5">
        <li>A empresa coloca o CNPJ da contabilidade <button type="button" className="font-semibold text-primary" onClick={() => copiar(cnpj)}>{formatCnpj(cnpj)}</button> no autXML do emissor. Só vale para as notas emitidas depois da configuração.</li>
        <li>No emissor ou PDV, ligue o envio automático do XML para o e-mail exclusivo <button type="button" className="font-semibold text-primary" onClick={() => copiar(email)}>{email}</button>.</li>
        <li>NFC-e: cole a chave de uma nota da empresa e o sistema usa essa chave como ponto de partida da busca. Em São Paulo e nos estados da SEFAZ Virtual, a NF-e de venda não tem download por chave.</li>
      </ol>
      <ul className="space-y-1 text-[12px] text-muted-foreground">
        <li>Certificado da empresa: {empresa.certificado_validade ? `válido até ${empresa.certificado_validade}` : "não cadastrado"}</li>
        <li>E-mail exclusivo: {email}</li>
        <li>CNPJ da contabilidade: {formatCnpj(cnpj)}</li>
      </ul>
    </section>
  )
}
