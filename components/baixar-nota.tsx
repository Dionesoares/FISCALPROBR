"use client"

import { toast } from "sonner"
import { baixarDanfse, baixarXml } from "@/lib/danfse"
import type { Nota } from "@/lib/types"

export function BaixarNota({ nota }: { nota: Nota }) {
  return (
    <span className="inline-flex gap-1">
      <button type="button" onClick={() => void baixarDanfse(nota)} className="inline-flex h-7 items-center rounded-md border border-[#e6e8ee] bg-white px-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
        PDF
      </button>
      <button
        type="button"
        onClick={() => { if (!baixarXml(nota)) toast.error("O XML fica disponível depois da autorização da nota.") }}
        className="inline-flex h-7 items-center rounded-md border border-[#e6e8ee] bg-white px-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
      >
        XML
      </button>
    </span>
  )
}
