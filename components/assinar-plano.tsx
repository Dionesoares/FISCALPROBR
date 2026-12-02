"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { CreditCard } from "lucide-react"

export function AssinarPlano({ planoId, nome }: { planoId: string; nome: string }) {
  const [link, setLink] = useState("")

  useEffect(() => {
    fetch("/api/comercial")
      .then((resposta) => resposta.json())
      .then((data) => {
        const plano = (data.planos || []).find((item: { id: string; stripe_link?: string }) => item.id === planoId)
        setLink(plano?.stripe_link || "")
      })
      .catch(() => undefined)
  }, [planoId])

  return (
    <div className="mt-6 space-y-2">
      {link ? (
        <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2f6bff] text-sm font-semibold text-white hover:bg-[#2458d6]">
          <CreditCard className="size-4" />
          Assinar
        </a>
      ) : (
        <p className="rounded-xl border border-slate-200 px-3 py-3 text-center text-[12px] text-slate-500">O administrador ainda não publicou o link de pagamento deste plano.</p>
      )}
      <Link href={`/assinatura?plano=${encodeURIComponent(nome)}`} className="block text-center text-[12px] font-semibold text-[#2f6bff]">
        Já paguei, confirmar contato
      </Link>
    </div>
  )
}
