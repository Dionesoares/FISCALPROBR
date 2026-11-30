"use client"

import { useState } from "react"
import { money } from "@/lib/format"
import { calcularRegular, calcularSimples, projetar } from "@/lib/rtc"

export default function RtcPage() {
  const [regime, setRegime] = useState<"regular" | "simples">("simples")
  const [receita, setReceita] = useState("80000")
  const [compras, setCompras] = useState("35000")
  const [icms, setIcms] = useState("4")
  const [pis, setPis] = useState("3.65")
  const [das, setDas] = useState("6")
  const [reducao, setReducao] = useState("0")
  const [manter, setManter] = useState(true)
  const [ano, setAno] = useState(2026)
  const input = {
    regime,
    receita: Number(receita.replace(",", ".")) || 0,
    compras: Number(compras.replace(",", ".")) || 0,
    icmsRate: Number(icms.replace(",", ".")) || 0,
    pisCofinsRate: Number(pis.replace(",", ".")) || 0,
    dasRate: Number(das.replace(",", ".")) || 0,
    reducao: Number(reducao.replace(",", ".")) || 0,
    manterNoSimples: manter,
  }
  const atual = regime === "simples" ? calcularSimples({ ...input, ano }) : calcularRegular({ ...input, ano })
  const serie = projetar(input)

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-heading text-xl font-bold">Calculadora RTC</h2>
        <p className="max-w-3xl text-[13px] text-muted-foreground">Simulação de CBS, IBS e da carga que ainda resta de ICMS, ISS, PIS e COFINS. Modelo estimativo com as alíquotas de referência da LC 214/2025. Não substitui a apuração oficial.</p>
      </div>
      <section className="grid gap-3 rounded-xl border border-card-line bg-card p-4 md:grid-cols-4">
        <label className="text-[12px]">Regime
          <select className="mt-1 h-9 w-full rounded-lg border border-input bg-card px-2" value={regime} onChange={(event) => setRegime(event.target.value as "regular" | "simples")}>
            <option value="simples">Simples Nacional</option>
            <option value="regular">Regime regular</option>
          </select>
        </label>
        <Num label="Receita mensal (R$)" value={receita} onChange={setReceita} />
        <Num label="Compras com crédito (R$)" value={compras} onChange={setCompras} />
        <Num label="Redução de alíquota (%)" value={reducao} onChange={setReducao} />
        {regime === "regular" ? (
          <>
            <Num label="ICMS/ISS atual (%)" value={icms} onChange={setIcms} />
            <Num label="PIS/COFINS atual (%)" value={pis} onChange={setPis} />
          </>
        ) : (
          <>
            <Num label="DAS (%)" value={das} onChange={setDas} />
            <label className="flex items-end gap-2 pb-2 text-[12px]"><input type="checkbox" checked={manter} onChange={(event) => setManter(event.target.checked)} /> Manter no Simples em 2026</label>
          </>
        )}
        <label className="text-[12px]">Ano
          <select className="mt-1 h-9 w-full rounded-lg border border-input bg-card px-2" value={ano} onChange={(event) => setAno(Number(event.target.value))}>
            {serie.map((item) => <option key={item.ano} value={item.ano}>{item.ano}</option>)}
          </select>
        </label>
      </section>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card label="Carga do ano" value={money(atual.total)} hint={`${atual.efetiva.toFixed(2).replace(".", ",")}% efetiva · ${atual.fase}`} />
        {"das" in atual ? <Card label="DAS" value={money(atual.das)} hint="guia do Simples" /> : <Card label="ICMS + PIS/COFINS" value={money(atual.icms + atual.pisCofins)} hint="tributos atuais ainda devidos" />}
        <Card label="CBS" value={money(atual.cbs)} hint="depois do crédito das compras" />
        <Card label="IBS" value={money(atual.ibs)} hint="depois do crédito das compras" />
      </div>
      <section className="overflow-hidden rounded-xl border border-card-line bg-card">
        <h3 className="border-b border-border px-4 py-3 font-heading text-sm font-bold">Projeção até 2033</h3>
        <table className="w-full text-left text-[13px]">
          <thead className="text-[10px] uppercase text-muted-foreground"><tr>{["Ano", "Fase", "CBS", "IBS", "Total", "Efetiva"].map((head) => <th key={head} className="px-3 py-2">{head}</th>)}</tr></thead>
          <tbody>
            {serie.map((item) => (
              <tr key={item.ano} className={`border-t border-border ${item.ano === ano ? "bg-primary/5" : ""}`}>
                <td className="px-3 py-2 font-semibold">{item.ano}</td>
                <td className="px-3 py-2">{item.fase}</td>
                <td className="px-3 py-2">{money(item.cbs)}</td>
                <td className="px-3 py-2">{money(item.ibs)}</td>
                <td className="px-3 py-2">{money(item.total)}</td>
                <td className="px-3 py-2">{item.efetiva.toFixed(2).replace(".", ",")}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}

function Num({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="text-[12px]">{label}<input className="mt-1 h-9 w-full rounded-lg border border-input bg-card px-2" value={value} onChange={(event) => onChange(event.target.value)} /></label>
}
function Card({ label, value, hint }: { label: string; value: string; hint: string }) {
  return <article className="rounded-xl border border-card-line bg-card p-4"><p className="text-[11px] uppercase text-muted-foreground">{label}</p><p className="mt-1 text-xl font-bold">{value}</p><p className="text-[12px] text-muted-foreground">{hint}</p></article>
}
