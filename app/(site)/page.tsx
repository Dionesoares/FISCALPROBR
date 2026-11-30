import Link from "next/link"
import { ArrowRight } from "lucide-react"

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
          Emissão de NF-e descomplicada para sua empresa.
        </p>
        <div className="mt-8">
          <Link
            href="/login"
            className="inline-flex h-11 items-center gap-2 rounded-full border border-card-line bg-[#2f6bff] px-5 text-sm font-semibold text-white hover:bg-[#2458d6]"
          >
            Entrar no painel
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>

      <div className="flex items-center justify-center">
        <img src="/logo-fiscalprobr.png" alt="FISCALPROBR" className="h-auto w-full max-w-[420px]" />
      </div>
    </section>
  )
}
