import Link from "next/link"
import { ArrowRight, FileStack, Landmark, RefreshCcw, ShieldCheck } from "lucide-react"

const recursos = [
  { icon: Landmark, label: "SEFAZ e emissor nacional" },
  { icon: ShieldCheck, label: "Certificado A1 monitorado" },
  { icon: RefreshCcw, label: "Cobrança recorrente Stripe" },
  { icon: FileStack, label: "XML de entrada e saída" },
]

export default function HomePage() {
  return (
    <section className="mx-auto grid min-h-[calc(100vh-72px)] max-w-6xl items-center gap-12 px-4 py-14 md:grid-cols-[1.12fr_0.88fr] md:px-6 md:py-16">
      <div>
        <p className="inline-flex rounded-full bg-[#e7e9f6] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5c6494]">
          Reforma tributária · CBS e IBS implementados
        </p>
        <h1 className="mt-6 font-heading text-[2.65rem] font-extrabold leading-[1.05] tracking-tight text-[#121826] sm:text-5xl md:text-[3.35rem]">
          Sua empresa sob
          <br />
          controle,
          <br />
          <span className="relative mb-2 inline-block text-[#2f6bff]">
            sem complicação.
            <span className="absolute left-0 top-full mt-1 h-[6px] w-full rounded-full bg-[#f5c518]" aria-hidden />
          </span>
        </h1>
        <p className="mt-6 max-w-xl text-[15.5px] leading-relaxed text-slate-500">
          Emissão de NF-e, NFC-e e NFS-e, captura de XML, cobrança recorrente e o novo IVA dual calculado dentro do sistema. Um painel para o escritório, outro para cada cliente, com o certificado digital e as regras da Receita Federal no mesmo lugar.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/login"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#2f6bff] px-5 text-sm font-semibold text-white hover:bg-[#2458d6]"
          >
            Entrar no painel
            <ArrowRight className="size-4" />
          </Link>
          <Link
            href="/rtc"
            className="inline-flex h-11 items-center rounded-full border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50"
          >
            Como funciona a CBS e o IBS
          </Link>
        </div>
        <ul className="mt-10 grid max-w-lg grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
          {recursos.map((item) => (
            <li key={item.label} className="flex items-center gap-2.5 text-[13.5px] text-slate-600">
              <item.icon className="size-4 shrink-0 text-slate-400" strokeWidth={1.75} />
              {item.label}
            </li>
          ))}
        </ul>
      </div>

      <div className="relative min-h-[320px] rounded-[28px] border-2 border-[#3b82f6] bg-white shadow-[0_24px_60px_-28px_rgba(47,107,255,0.55)] md:min-h-[380px]">
        <span className="absolute right-5 top-5 rounded-full bg-[#f6c945] px-2.5 py-1 text-[11px] font-bold text-[#6b5420]">
          LC 214/2025
        </span>
        <div className="absolute left-10 right-10 top-1/2 -translate-y-2 space-y-8">
          <div className="h-1.5 w-[46%] rounded-full bg-[#f0b429]" />
          <div className="h-1.5 w-[78%] rounded-full bg-[#f0b429]" />
        </div>
      </div>
    </section>
  )
}
