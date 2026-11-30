import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Quem somos · FISCALPROBR",
  description: "O FISCALPROBR é o painel fiscal do escritório de contabilidade e da empresa cliente.",
}

const blocos = [
  {
    titulo: "O escritório",
    texto: "Vê a carteira inteira, troca a empresa em foco e acompanha certificado, notas e a mensalidade de cada cliente.",
  },
  {
    titulo: "A empresa",
    texto: "Entra com o próprio acesso e encontra só as notas, as vendas e o certificado daquela empresa.",
  },
  {
    titulo: "O mesmo lugar",
    texto: "Emissão, XML de entrada e saída e a cobrança do honorário convivem no painel, sem planilha paralela.",
  },
]

export default function QuemSomosPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14 md:px-6 md:py-20">
      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#2f6bff]">Quem somos</p>
      <h1 className="mt-3 max-w-3xl font-heading text-4xl font-extrabold tracking-tight text-[#121826] md:text-5xl">
        Um painel fiscal para o escritório e para cada cliente.
      </h1>
      <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-slate-500">
        O FISCALPROBR organiza a rotina de quem emite nota e de quem cuida de várias empresas. O escritório conduz a carteira. A empresa acompanha a própria operação, com o certificado e os documentos no mesmo acesso.
      </p>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {blocos.map((bloco) => (
          <article key={bloco.titulo} className="rounded-2xl border border-card-line bg-white p-5">
            <h2 className="font-heading text-[16px] font-bold">{bloco.titulo}</h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500">{bloco.texto}</p>
          </article>
        ))}
      </div>
      <div className="mt-8 max-w-2xl rounded-2xl border border-card-line bg-white p-5 text-[14px] leading-relaxed text-slate-600">
        Esta versão é uma demonstração. As empresas, os certificados e as notas são fictícios, ficam neste navegador e não são transmitidos ao ambiente nacional da Receita Federal.
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/servicos"
          className="inline-flex h-11 items-center rounded-full border border-card-line bg-[#2f6bff] px-5 text-sm font-semibold text-white hover:bg-[#2458d6]"
        >
          Ver serviços
        </Link>
        <Link
          href="/precos"
          className="inline-flex h-11 items-center rounded-full border border-card-line bg-white px-5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          Ver planos
        </Link>
      </div>
    </div>
  )
}
