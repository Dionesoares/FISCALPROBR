"use client"

import { useMemo, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { controlClass, EmptyState, Metric } from "@/components/bits"
import { notasVisiveis } from "@/lib/domain"
import { baixarPdfOficial } from "@/lib/baixar-pdf"
import { baixarXml } from "@/lib/danfse"
import { dateBR, money } from "@/lib/format"
import { useStore } from "@/lib/store"

const tipos = ["Todos", "NF-e", "NFC-e", "CT-e", "NFS-e"] as const

export default function VendasPage() {
  const { state } = useStore()
  const [tipo, setTipo] = useState<(typeof tipos)[number]>("Todos")
  const [busca, setBusca] = useState("")
  const [mes, setMes] = useState(() => new Date().toISOString().slice(0, 7))
  const [situacao, setSituacao] = useState("todas")
  const [selecionadas, setSelecionadas] = useState<string[]>([])
  const base = notasVisiveis(state).filter((nota) => nota.direcao === "saida")
  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return base.filter((nota) => {
      const tipoOk = tipo === "Todos" || nota.tipo === tipo
      const sitOk = situacao === "todas" || nota.situacao === situacao
      const mesOk = !mes || String(nota.emissao).slice(0, 7) === mes
      const texto = [nota.numero, nota.emitente, nota.cnpj_emitente, nota.cliente_nome, nota.tomador].join(" ").toLowerCase()
      return tipoOk && sitOk && mesOk && (!q || texto.includes(q))
    })
  }, [base, tipo, situacao, mes, busca])
  const total = lista.reduce((sum, nota) => sum + Number(nota.valor || 0), 0)
  const servicos = lista.filter((nota) => nota.tipo === "NFS-e")
  const mercadorias = lista.filter((nota) => nota.tipo !== "NFS-e")

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Vendas no mês" value={money(total)} hint={`${lista.length} nota(s) de saída`} tone="green" />
        <Metric label="Ticket médio" value={money(lista.length ? total / lista.length : 0)} hint="média do mês" />
        <Metric label="Serviços" value={money(servicos.reduce((sum, nota) => sum + nota.valor, 0))} hint="receita de serviços" />
        <Metric label="Mercadorias" value={money(mercadorias.reduce((sum, nota) => sum + nota.valor, 0))} hint={`${mercadorias.length} NF-e / NFC-e / CT-e`} />
      </div>
      <section className="overflow-hidden rounded-xl border border-card-line bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
          {tipos.map((item) => (
            <button key={item} type="button" onClick={() => setTipo(item)} className={`rounded-md border border-card-line px-2.5 py-1.5 text-[12px] ${tipo === item ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}>
              {item}
            </button>
          ))}
          <input className={`${controlClass} w-44`} type="month" value={mes} onChange={(event) => setMes(event.target.value)} />
          <input className={`${controlClass} w-52`} placeholder="Nº, emitente ou CNPJ" value={busca} onChange={(event) => setBusca(event.target.value)} />
          <select className={`${controlClass} w-36`} value={situacao} onChange={(event) => setSituacao(event.target.value)}>
            <option value="todas">Todas as situações</option>
            <option value="autorizada">Autorizadas</option>
            <option value="pendente">Pendentes</option>
            <option value="cancelada">Canceladas</option>
          </select>
          <span className="text-[11px] text-muted-foreground">Baixar em lote:</span>
          <Button
            size="sm"
            variant="outline"
            disabled={!selecionadas.length}
            onClick={() => {
              const escolhidas = lista.filter((nota) => selecionadas.includes(nota.id) && nota.xml_conteudo)
              if (!escolhidas.length) {
                toast.error("As notas selecionadas ainda não têm XML.")
                return
              }
              const blob = new Blob([escolhidas.map((nota) => nota.xml_conteudo).join("\n")], { type: "application/xml" })
              const url = URL.createObjectURL(blob)
              const link = document.createElement("a")
              link.href = url
              link.download = "notas-selecionadas.xml"
              link.click()
              URL.revokeObjectURL(url)
            }}
          >
            XML
          </Button>
          <Button size="sm" variant="outline" disabled={!selecionadas.length} onClick={() => lista.filter((nota) => selecionadas.includes(nota.id)).forEach((nota) => void baixarPdfOficial(nota, state.clientes))}>PDF</Button>
        </div>
        {lista.length === 0 ? (
          <EmptyState title="Nenhuma nota na lista" text="Nenhum documento encontrado com esses filtros. Ajuste o mês ou a busca." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-[12px]">
              <thead className="bg-card text-[10px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-2 py-2"><input type="checkbox" checked={selecionadas.length === lista.length} onChange={() => setSelecionadas(selecionadas.length === lista.length ? [] : lista.map((nota) => nota.id))} /></th>
                  {["Tipo", "Número", "Emissão", "Emitente", "Situação", "Valor", "Baixar"].map((head) => <th key={head} className="px-2 py-2">{head}</th>)}
                </tr>
              </thead>
              <tbody>
                {lista.map((nota) => (
                  <tr key={nota.id} className="border-t border-border">
                    <td className="px-2 py-2"><input type="checkbox" checked={selecionadas.includes(nota.id)} onChange={() => setSelecionadas((current) => current.includes(nota.id) ? current.filter((id) => id !== nota.id) : [...current, nota.id])} /></td>
                    <td className="px-2 py-2 font-semibold">{nota.tipo}</td>
                    <td className="px-2 py-2">{nota.numero}</td>
                    <td className="px-2 py-2">{dateBR(nota.emissao)}</td>
                    <td className="px-2 py-2">{nota.emitente}</td>
                    <td className="px-2 py-2 capitalize">{nota.situacao}</td>
                    <td className="px-2 py-2 text-right font-semibold">{money(nota.valor)}</td>
                    <td className="px-2 py-2">
                      <button type="button" className="mr-2 rounded-md border border-card-line px-2 py-0.5 text-primary" onClick={() => void baixarPdfOficial(nota, state.clientes)}>PDF</button>
                      <button type="button" className="rounded-md border border-card-line px-2 py-0.5 text-primary" onClick={() => { if (!baixarXml(nota)) toast.error("XML ainda não disponível.") }}>XML</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
