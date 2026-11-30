import type { Metadata } from "next"
import Link from "next/link"
import { Building2, FileStack, FileText, ShieldCheck, Users, Wallet } from "lucide-react"

export const metadata: Metadata = {
  title: "Serviços · FISCALPROBR",
  description: "Emissão de notas, captura de XML, certificado A1 e cobrança do escritório no mesmo painel.",
}

const servicos = [
  {
    icon: FileText,
    title: "Emissão de NF-e, NFC-e e NFS-e",
    text: "A nota nasce no painel da empresa, com tomador, serviço, valor e o PDF auxiliar. A transmissão desta cópia gera chave, protocolo e XML no próprio navegador.",
  },
  {
    icon: FileStack,
    title: "Captura de XML",
    text: "Entrada e saída ficam no mesmo mês. O escritório busca por emitente, valor e tipo de documento sem sair da carteira.",
  },
  {
    icon: ShieldCheck,
    title: "Certificado A1 monitorado",
    text: "Cada empresa mostra a validade do certificado. O vencimento aparece na carteira antes de a emissão parar.",
  },
  {
    icon: Wallet,
    title: "Cobrança recorrente",
    text: "Planos, vencimento e a situação do pagamento de cada cliente. O link de cobrança fica registrado no painel.",
  },
  {
    icon: Building2,
    title: "Painel do escritório",
    text: "O administrador troca a empresa em foco, vê as notas da carteira e acompanha certificado, plano e pendências.",
  },
  {
    icon: Users,
    title: "Painel da empresa",
    text: "O cliente entra só na própria empresa. Vê as notas, as vendas e a situação do certificado, sem acesso ao restante da carteira.",
  },
]

export default function ServicosPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14 md:px-6 md:py-20">
      <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#2f6bff]">Serviços</p>
      <h1 className="mt-3 max-w-2xl font-heading text-4xl font-extrabold tracking-tight text-[#121826] md:text-5xl">
        O que o escritório e a empresa fazem no mesmo sistema.
      </h1>
      <p className="mt-4 max-w-2xl text-[15.5px] leading-relaxed text-slate-500">
        Emissão, XML, certificado e cobrança ficam num painel só. O escritório enxerga a carteira. Cada cliente enxerga a própria empresa.
      </p>
      <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {servicos.map((item) => (
          <article key={item.title} className="rounded-2xl border border-card-line bg-white p-5">
            <item.icon className="size-5 text-[#2f6bff]" strokeWidth={1.75} />
            <h2 className="mt-4 font-heading text-[16px] font-bold">{item.title}</h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500">{item.text}</p>
          </article>
        ))}
      </div>
      <div className="mt-10">
        <Link
          href="/login"
          className="inline-flex h-11 items-center rounded-full border border-card-line bg-[#2f6bff] px-5 text-sm font-semibold text-white hover:bg-[#2458d6]"
        >
          Entrar no painel
        </Link>
      </div>
    </div>
  )
}
