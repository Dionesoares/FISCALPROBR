import type { Metadata } from "next"
import Link from "next/link"
import { Check } from "lucide-react"
import { money } from "@/lib/format"

export const metadata: Metadata = {
  title: "Planos · FISCALPROBR",
  description: "Planos de emissão, captura de XML e painel completo do escritório.",
}

const planos = [
  {
    nome: "Captura de notas",
    preco: 29.9,
    texto: "Para a empresa que precisa reunir o XML do mês e acompanhar o certificado.",
    recursos: ["XML de entrada e saída", "Certificado A1", "1 empresa"],
    destaque: false,
  },
  {
    nome: "Emissor de NFS-e",
    preco: 39.9,
    texto: "Para quem emite nota de serviço e guarda o PDF e o XML no painel da empresa.",
    recursos: ["Emissão de NFS-e", "PDF e XML", "1 empresa"],
    destaque: false,
  },
  {
    nome: "Escritório completo",
    preco: 79.9,
    texto: "Para o escritório que cuida da carteira, da cobrança e das notas de cada cliente.",
    recursos: ["NFS-e e captura de XML", "Carteira de empresas", "Planos e cobranças", "Certificado monitorado"],
    destaque: true,
  },
]

export default function PrecosPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14 md:px-6 md:py-20">
      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#2f6bff]">Planos</p>
      <h1 className="mt-3 max-w-2xl font-heading text-4xl font-extrabold tracking-tight text-[#121826] md:text-5xl">
        Um plano para a empresa. Outro para o escritório.
      </h1>
      <p className="mt-4 max-w-2xl text-[15.5px] leading-relaxed text-slate-500">
        Os valores abaixo são os planos da demonstração. A cobrança é registrada no painel, sem débito real no cartão.
      </p>
      <div className="mt-10 grid gap-4 lg:grid-cols-3">
        {planos.map((plano) => (
          <article
            key={plano.nome}
            className={
              plano.destaque
                ? "rounded-2xl border-2 border-[#2f6bff] bg-white p-6 shadow-[0_18px_40px_-24px_rgba(47,107,255,0.6)]"
                : "rounded-2xl border border-slate-200 bg-white p-6"
            }
          >
            <h2 className="font-heading text-lg font-bold">{plano.nome}</h2>
            <p className="mt-2 min-h-12 text-[13.5px] leading-relaxed text-slate-500">{plano.texto}</p>
            <p className="mt-5 font-heading text-4xl font-extrabold tracking-tight">
              {money(plano.preco)}
              <span className="ml-1 text-sm font-semibold text-slate-400">/mês</span>
            </p>
            <ul className="mt-5 space-y-2">
              {plano.recursos.map((recurso) => (
                <li key={recurso} className="flex items-center gap-2 text-[13.5px] text-slate-600">
                  <Check className="size-4 text-[#2f6bff]" />
                  {recurso}
                </li>
              ))}
            </ul>
            <Link
              href="/register"
              className={
                plano.destaque
                  ? "mt-6 inline-flex h-11 w-full items-center justify-center rounded-full bg-[#2f6bff] text-sm font-semibold text-white hover:bg-[#2458d6]"
                  : "mt-6 inline-flex h-11 w-full items-center justify-center rounded-full border border-slate-200 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              }
            >
              Criar conta
            </Link>
          </article>
        ))}
      </div>
    </div>
  )
}
