"use client"

import { toast } from "sonner"
import { baixarDanfse, baixarXml } from "@/lib/danfse"
import type { Nota } from "@/lib/types"

export function BaixarNota({ nota, completo = false }: { nota: Nota; completo?: boolean }) {
  return (
    <span className="inline-flex shrink-0 gap-1">
      <button type="button" onClick={() => void baixarDanfse(nota)} className="inline-flex h-8 items-center rounded-md border border-[#5b9cf5] bg-white px-2.5 text-[12px] font-semibold text-[#2f6bff] hover:bg-[#f4f8ff]">
        {completo ? "Baixar PDF" : "PDF"}
      </button>
      <button
        type="button"
        onClick={() => { if (!baixarXml(nota)) toast.error("O XML fica disponível depois da autorização da nota.") }}
        className="inline-flex h-8 items-center rounded-md border border-[#5b9cf5] bg-white px-2.5 text-[12px] font-semibold text-[#2f6bff] hover:bg-[#f4f8ff]"
      >
        {completo ? "Baixar XML" : "XML"}
      </button>
    </span>
  )
}
