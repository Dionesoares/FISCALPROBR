"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { Menu, X } from "lucide-react"
import { cn } from "cn"

const links = [
  { href: "/", label: "Página inicial" },
  { href: "/servicos", label: "Serviços" },
  { href: "/precos", label: "Planos" },
  { href: "/quem-somos", label: "Quem somos" },
]

export function SiteHeader() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white">
      <div className="relative mx-auto flex h-[72px] max-w-6xl items-center justify-between px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2.5" onClick={() => setOpen(false)}>
          <img src="/logo-mark.png" alt="" className="size-10 shrink-0 object-contain" />
          <span className="leading-tight">
            <span className="block font-heading text-[15px] font-extrabold tracking-tight text-slate-950">FISCALPROBR</span>
            <span className="block text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-400">Notas fiscais e RTC</span>
          </span>
        </Link>

        <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-full border border-card-line px-3 py-1.5 text-[14px] font-medium text-slate-500 transition hover:text-slate-900",
                pathname === link.href && "text-slate-900",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/login"
            className="inline-flex h-9 items-center rounded-full border border-card-line bg-white px-4 text-[13.5px] font-semibold text-slate-800 hover:bg-slate-50"
          >
            Entrar
          </Link>
          <Link
            href="/precos"
            className="inline-flex h-9 items-center rounded-full border border-card-line bg-[#2f6bff] px-4 text-[13.5px] font-semibold text-white hover:bg-[#2458d6]"
          >
            Ver planos
          </Link>
        </div>

        <button
          type="button"
          className="inline-flex size-9 items-center justify-center rounded-full border border-card-line text-slate-700 md:hidden"
          aria-label={open ? "Fechar menu" : "Abrir menu"}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X className="size-4" /> : <Menu className="size-4" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <nav className="flex flex-col">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-lg border border-card-line px-2 py-2.5 text-[15px] font-medium text-slate-600",
                  pathname === link.href && "bg-slate-50 text-slate-950",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="mt-2 flex gap-2">
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="inline-flex h-10 flex-1 items-center justify-center rounded-full border border-card-line text-sm font-semibold"
            >
              Entrar
            </Link>
            <Link
              href="/precos"
              onClick={() => setOpen(false)}
              className="inline-flex h-10 flex-1 items-center justify-center rounded-full border border-card-line bg-[#2f6bff] text-sm font-semibold text-white"
            >
              Ver planos
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}

