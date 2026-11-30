"use client"

import Link from "next/link"
import { LoginForm } from "@/components/login-form"

export default function LoginPage() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#f4f6fb] px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <Link href="/" className="flex items-center gap-2">
          <img src="/logo-mark.png" alt="" className="size-9 object-contain" />
          <span className="font-heading text-sm font-extrabold">FISCALPROBR</span>
        </Link>
        <h1 className="mt-4 font-heading text-2xl font-extrabold">Acesso do administrador</h1>
        <p className="mt-1 text-[13px] text-slate-500">Entre com o e-mail e a senha do administrador do escritório.</p>
        <div className="mt-4">
          <LoginForm />
        </div>
      </div>
    </div>
  )
}
