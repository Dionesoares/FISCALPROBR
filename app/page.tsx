import Link from "next/link"
import { ArrowRight, Calculator, FileText, ShieldCheck, Wallet } from "lucide-react"
import { Button } from "@/components/ui/button"

const modules = [
  ["NFS-e nacional", "Tomador, código do serviço, ISS, retenções e o PDF auxiliar da nota."],
  ["Captura de XML", "Entrada, saída, NFC-e e CT-e no mesmo mês, com busca por emitente e valor."],
  ["Certificado A1", "Validade monitorada por empresa, com alerta de vencimento na carteira."],
  ["Calculadora RTC", "CBS, IBS e a carga efetiva de 2026 a 2033, no regime regular e no Simples."],
  ["Créditos tributários", "Cruzamento de notas, declarações e pedidos para estimar o que pode ser recuperado."],
  ["Cobrança do escritório", "Planos, vencimentos e a situação do pagamento de cada cliente."],
]

const fases = [
  ["2026", "Ano de teste", "CBS de 0,9% e IBS de 0,1%."],
  ["2027", "CBS cheia", "A CBS substitui PIS e COFINS. O IBS segue em teste."],
  ["2029–2032", "Transição do IBS", "ICMS e ISS caem e o IBS sobe na mesma proporção."],
  ["2033", "Sistema definitivo", "ICMS e ISS extintos. IVA dual em vigor pleno."],
]

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-[11px] font-extrabold text-primary-foreground">FP</span>
          <div>
            <div className="font-heading text-sm font-extrabold">FISCALPROBR</div>
            <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Notas fiscais e ERP</div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" render={<Link href="/login" />}>Entrar</Button>
          <Button render={<Link href="/register" />}>Criar conta</Button>
        </div>
      </header>
      <main>
        <section className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-[1.2fr_0.8fr] md:py-20">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-primary">Escritório e empresa no mesmo painel</p>
            <h1 className="mt-3 font-heading text-4xl font-extrabold tracking-tight md:text-5xl">Sua empresa sob controle, sem complicação.</h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
              Emissão de NFS-e, captura de XML, cobrança do honorário e o IVA dual calculado dentro do sistema. O administrador vê a carteira. Cada cliente entra só na própria empresa.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" render={<Link href="/login" />}>
                Entrar no painel <ArrowRight />
              </Button>
              <Button size="lg" variant="outline" render={<Link href="#reforma" />}>Como funcionam CBS e IBS</Button>
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Contas de demonstração</p>
            <div className="mt-3 space-y-3 text-[13px]">
              <div className="rounded-lg bg-muted/60 p-3">
                <div className="font-semibold">Administrador do escritório</div>
                <div className="text-muted-foreground">marina@escritorio.demo · escritorio</div>
              </div>
              <div className="rounded-lg bg-muted/60 p-3">
                <div className="font-semibold">Cliente da padaria</div>
                <div className="text-muted-foreground">joao@padaria.demo · cliente</div>
              </div>
            </div>
            <p className="mt-4 text-[12px] leading-relaxed text-muted-foreground">
              Esta cópia guarda os dados neste navegador. Ela não lê a conta Base44, não usa certificado real e não transmite nota à Receita.
            </p>
          </div>
        </section>
        <section id="modulos" className="border-y border-border bg-muted/40">
          <div className="mx-auto grid max-w-6xl gap-4 px-4 py-12 md:grid-cols-3">
            {modules.map(([title, text]) => (
              <article key={title} className="rounded-xl border border-border bg-card p-4">
                <h2 className="font-heading text-[15px] font-bold">{title}</h2>
                <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{text}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="reforma" className="mx-auto max-w-6xl px-4 py-14">
          <div className="flex items-center gap-2 text-primary">
            <Calculator className="size-4" />
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em]">Reforma tributária</p>
          </div>
          <h2 className="mt-2 font-heading text-3xl font-extrabold">CBS e IBS dentro do sistema</h2>
          <p className="mt-3 max-w-3xl text-[14px] leading-relaxed text-muted-foreground">
            A transição de 2026 a 2033 está na calculadora. O modelo usa as alíquotas de referência da LC 214/2025: CBS de 8,7% e IBS de 17,7%. Em 2026 entram só as alíquotas de teste. A simulação não substitui a apuração oficial.
          </p>
          <div className="mt-6 grid gap-3 md:grid-cols-4">
            {fases.map(([ano, nome, texto]) => (
              <article key={ano} className="rounded-xl border border-border p-4">
                <div className="text-[12px] font-bold text-primary">{ano}</div>
                <h3 className="mt-1 font-heading text-sm font-bold">{nome}</h3>
                <p className="mt-2 text-[12px] text-muted-foreground">{texto}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="border-t border-border">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-12 md:grid-cols-3">
            <div className="flex gap-3"><FileText className="mt-0.5 size-5 text-primary" /><p className="text-[13px]">A nota nasce pendente. A transmissão gera chave, protocolo e XML nesta cópia.</p></div>
            <div className="flex gap-3"><ShieldCheck className="mt-0.5 size-5 text-primary" /><p className="text-[13px]">Dois perfis: o escritório troca a empresa em foco; o cliente vê só a própria.</p></div>
            <div className="flex gap-3"><Wallet className="mt-0.5 size-5 text-primary" /><p className="text-[13px]">Planos e cobranças ficam no painel. O pagamento é marcado aqui, sem Stripe real.</p></div>
          </div>
        </section>
      </main>
      <footer className="border-t border-border px-4 py-6 text-center text-[12px] text-muted-foreground">
        FISCALPROBR · cópia local para uso e estudo. Simulações conforme a LC 214/2025. Não substituem a apuração da Receita Federal.
      </footer>
    </div>
  )
}
