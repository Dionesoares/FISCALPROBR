"use client"

import { useMemo, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Suspense } from "react"
import { toast } from "sonner"
import { PLANOS_SITE } from "@/lib/planos-site"

function Formulario() {
  const params = useSearchParams()
  const inicial = params.get("plano") || PLANOS_SITE[1].nome
  const [form, setForm] = useState({ nome: "", email: "", telefone: "", empresa: "", plano: inicial })
  const [enviado, setEnviado] = useState(false)
  const plano = useMemo(() => PLANOS_SITE.find((item) => item.nome === form.plano) || PLANOS_SITE[0], [form.plano])

  return (
    <div className="mx-auto max-w-lg px-4 py-14">
      <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#2f6bff]">Pagamento</p>
      <h1 className="mt-2 font-heading text-3xl font-extrabold text-[#121826]">Confirme seu contato</h1>
      <p className="mt-2 text-[14px] leading-relaxed text-slate-500">
        Depois de pagar o plano {plano.nome} pelo link da Stripe, deixe seus dados. O administrador entra em contato e libera o acesso ao sistema.
      </p>
      {enviado ? (
        <p className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[14px] text-emerald-800">
          Recebemos seu contato. O administrador vai finalizar o cadastro e enviar a senha de acesso.
        </p>
      ) : (
        <form
          className="mt-6 space-y-3"
          onSubmit={async (event) => {
            event.preventDefault()
            const resposta = await fetch("/api/notificacoes", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(form),
            })
            const data = await resposta.json().catch(() => ({}))
            if (!resposta.ok) {
              toast.error(data.error || "Não foi possível enviar o contato.")
              return
            }
            setEnviado(true)
          }}
        >
          <label className="block text-[13px] font-medium text-slate-700">Plano
            <select className="mt-1 h-11 w-full rounded-lg border border-[#5b9cf5] bg-white px-3" value={form.plano} onChange={(event) => setForm({ ...form, plano: event.target.value })}>
              {PLANOS_SITE.map((item) => <option key={item.id}>{item.nome}</option>)}
            </select>
          </label>
          <label className="block text-[13px] font-medium text-slate-700">Nome
            <input className="mt-1 h-11 w-full rounded-lg border border-[#5b9cf5] bg-white px-3" value={form.nome} onChange={(event) => setForm({ ...form, nome: event.target.value })} />
          </label>
          <label className="block text-[13px] font-medium text-slate-700">E-mail
            <input className="mt-1 h-11 w-full rounded-lg border border-[#5b9cf5] bg-white px-3" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          </label>
          <label className="block text-[13px] font-medium text-slate-700">Telefone
            <input className="mt-1 h-11 w-full rounded-lg border border-[#5b9cf5] bg-white px-3" value={form.telefone} onChange={(event) => setForm({ ...form, telefone: event.target.value })} />
          </label>
          <label className="block text-[13px] font-medium text-slate-700">Empresa
            <input className="mt-1 h-11 w-full rounded-lg border border-[#5b9cf5] bg-white px-3" value={form.empresa} onChange={(event) => setForm({ ...form, empresa: event.target.value })} />
          </label>
          <button type="submit" className="h-11 w-full rounded-xl bg-[#2f6bff] text-sm font-semibold text-white">Enviar contato</button>
        </form>
      )}
    </div>
  )
}

export default function AssinaturaPage() {
  return (
    <Suspense fallback={<p className="px-4 py-14 text-sm text-slate-500">Abrindo a confirmação...</p>}>
      <Formulario />
    </Suspense>
  )
}
