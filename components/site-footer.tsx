"use client"

import { usePathname } from "next/navigation"

export function SiteFooter() {
  const pathname = usePathname()
  if (pathname === "/") return null

  return (
    <footer className="border-t border-slate-200/80 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-[12px] text-slate-500 md:flex-row md:items-center md:justify-between md:px-6">
        <p className="font-medium text-slate-700">FISCALPROBR · Notas fiscais e RTC</p>
        <p>A emissão envia a DPS assinada ao ambiente nacional da NFS-e com o certificado digital da empresa.</p>
      </div>
    </footer>
  )
}
