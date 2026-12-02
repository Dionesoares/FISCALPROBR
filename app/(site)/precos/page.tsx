import type { Metadata } from "next"
import { Check } from "lucide-react"
import { AssinarPlano } from "@/components/assinar-plano"
import { PLANOS_SITE } from "@/lib/planos-site"

export const metadata: Metadata = {
  title: "Planos · FISCALPROBR",
  description: "Mensalidade por empresa, sem taxa de adesão. Pagamento pelo link seguro da Stripe, por cartão ou Pix.",
}

export default function PrecosPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14 md:px-6 md:py-16">
      <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#2f6bff]">Planos</p>
      <h1 className="mt-3 max-w-xl font-heading text-4xl font-extrabold leading-[1.1] tracking-tight text-[#121826] md:text-[2.7rem]">
        Mensalidade por empresa, sem taxa de adesão
      </h1>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-slate-500">
        Cada plano inclui o painel do cliente, a emissão de notas e a calculadora da reforma. O pagamento é feito pelo link seguro da Stripe, por cartão ou Pix. Depois de pagar, confirme o contato para o administrador liberar o acesso.
      </p>
      <div className="mt-10 grid items-stretch gap-5 lg:grid-cols-3">
        {PLANOS_SITE.map((plano) => (
          <article
            key={plano.id}
            className={
              plano.destaque
                ? "relative flex flex-col rounded-2xl border-2 border-[#2f6bff] bg-white p-6 shadow-[0_16px_40px_-18px_rgba(47,107,255,0.45)]"
                : "relative flex flex-col rounded-2xl border border-card-line bg-white p-6 shadow-[0_10px_30px_-22px_rgba(15,23,42,0.35)]"
            }
          >
            {plano.destaque && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#2f6bff] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-white">
                Mais escolhido
              </span>
            )}
            <h2 className="font-heading text-[17px] font-bold text-[#121826]">{plano.nome}</h2>
            <p className="mt-1 min-h-10 text-[13px] leading-snug text-slate-500">{plano.texto}</p>
            <p className="mt-5 font-heading text-[2.15rem] font-extrabold tracking-tight text-[#121826]">
              {plano.preco}
              <span className="ml-1 text-sm font-medium text-slate-400">{plano.periodo}</span>
            </p>
            <ul className="mt-5 flex-1 space-y-2.5">
              {plano.recursos.map((recurso) => (
                <li key={recurso} className="flex items-start gap-2 text-[13.5px] leading-snug text-slate-600">
                  <Check className="mt-0.5 size-4 shrink-0 text-[#2f6bff]" strokeWidth={2.5} />
                  {recurso}
                </li>
              ))}
            </ul>
            <AssinarPlano planoId={plano.id} nome={plano.nome} />
          </article>
        ))}
      </div>
    </div>
  )
}
