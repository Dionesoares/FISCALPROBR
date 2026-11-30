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
    blue: "bg-primary/10 text-primary",
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-red-50 text-red-700",
    amber: "bg-amber-50 text-amber-800",
  }
  return (
    <article className="rounded-xl border border-card-line bg-card p-4">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={cn("mt-2 inline-flex rounded-md px-2 py-1 text-[20px] font-bold", tones[tone])}>{value}</p>
      <p className="mt-2 text-[12px] text-muted-foreground">{hint}</p>
    </article>
  )
}
