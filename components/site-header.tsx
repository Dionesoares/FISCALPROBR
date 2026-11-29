"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { Menu, X } from "lucide-react"
import { cn } from "cn"

const links = [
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
          <Mark />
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
                "text-[14px] font-medium text-slate-500 transition hover:text-slate-900",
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
            className="inline-flex h-9 items-center rounded-full border border-slate-200 bg-white px-4 text-[13.5px] font-semibold text-slate-800 hover:bg-slate-50"
          >
            Entrar
          </Link>
          <Link
            href="/precos"
            className="inline-flex h-9 items-center rounded-full bg-[#2f6bff] px-4 text-[13.5px] font-semibold text-white hover:bg-[#2458d6]"
          >
            Ver planos
          </Link>
        </div>

        <button
          type="button"
          className="inline-flex size-9 items-center justify-center rounded-full border border-slate-200 text-slate-700 md:hidden"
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
                  "rounded-lg px-2 py-2.5 text-[15px] font-medium text-slate-600",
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
              className="inline-flex h-10 flex-1 items-center justify-center rounded-full border border-slate-200 text-sm font-semibold"
            >
              Entrar
            </Link>
            <Link
              href="/precos"
              onClick={() => setOpen(false)}
              className="inline-flex h-10 flex-1 items-center justify-center rounded-full bg-[#2f6bff] text-sm font-semibold text-white"
            >
              Ver planos
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}

function Mark() {
  return (
    <svg viewBox="0 0 40 40" className="size-10 shrink-0" aria-hidden>
      <circle cx="20" cy="20" r="18.25" fill="#fff" stroke="#e6eaf2" strokeWidth="1.5" />
      <rect x="13" y="9.5" width="14" height="18" rx="2.2" fill="#2f6bff" />
      <path d="M23.2 9.5h1.2a2 2 0 0 1 2 2V14l-3.2-4.5Z" fill="#7ee0a8" />
      <rect x="16" y="15" width="8" height="1.6" rx="0.8" fill="#b7f3cf" />
      <rect x="16" y="18.4" width="8" height="1.6" rx="0.8" fill="#fff" />
      <rect x="16" y="21.8" width="5.2" height="1.6" rx="0.8" fill="#5ddeaf" />
    </svg>
  )
}
