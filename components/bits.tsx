import { cn } from "cn"

export const controlClass =
  "h-9 w-full rounded-lg border border-input bg-card px-2.5 text-[13px] outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/20"

export function Field({
  label,
  children,
  className,
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1 block text-[11px] font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  )
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="px-6 py-14 text-center">
      <p className="text-[13px] font-semibold">{title}</p>
      <p className="mt-1 text-[12px] text-muted-foreground">{text}</p>
    </div>
  )
}

export function Metric({
  label,
  value,
  hint,
  tone = "blue",
}: {
  label: string
  value: string
  hint: string
  tone?: "blue" | "green" | "red" | "amber"
}) {
  const tones = {
    blue: "text-slate-400",
    green: "text-emerald-600",
    red: "text-red-600",
    amber: "text-amber-700",
  }
  return (
    <article className="rounded-2xl border border-[#e7e9ef] bg-white px-5 py-4">
      <p className="text-[13px] text-slate-500">{label}</p>
      <p className="mt-3 font-heading text-[26px] font-bold tracking-tight text-slate-950">{value}</p>
      <p className={cn("mt-1 text-[12px]", tones[tone])}>{hint}</p>
    </article>
  )
}
