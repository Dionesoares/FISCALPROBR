export function money(value: number) {
  return (Number(value) || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  })
}

export function dateBR(iso?: string) {
  if (!iso) return "—"
  const day = iso.slice(0, 10)
  const match = day.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return iso
  return `${match[3]}/${match[2]}/${match[1]}`
}

export function dateTimeBR(iso?: string) {
  if (!iso) return "—"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return dateBR(iso)
  return date.toLocaleString("pt-BR", { timeZone: "America/Araguaina" })
}

export function digits(value: string) {
  return String(value || "").replace(/\D/g, "")
}

export function formatCnpj(value: string) {
  const d = digits(value).slice(0, 14)
  if (d.length !== 14) return value || "CNPJ não informado"
  return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5")
}

export function formatDoc(value: string) {
  const d = digits(value)
  if (d.length === 14) return formatCnpj(d)
  if (d.length === 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4")
  return value || "—"
}

export function todayISO(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export function competenciaOf(iso?: string) {
  return String(iso || "").slice(0, 7)
}

export function monthLabel(ym: string) {
  const [y, m] = ym.split("-")
  const names = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
  const idx = Number(m) - 1
  if (!y || idx < 0 || idx > 11) return ym || "—"
  return `${names[idx]}/${y.slice(2)}`
}

export function parseMoney(value: string) {
  const raw = String(value ?? "").trim().replace(/[^\d,.-]/g, "")
  if (!raw) return 0
  if (raw.includes(",")) return Number(raw.replace(/\./g, "").replace(",", ".")) || 0
  return Number(raw) || 0
}

export function diasAte(iso: string, today = new Date()) {
  if (!iso) return null
  const end = new Date(`${iso.slice(0, 10)}T12:00:00`)
  if (Number.isNaN(end.getTime())) return null
  const start = new Date(today)
  start.setHours(12, 0, 0, 0)
  return Math.round((end.getTime() - start.getTime()) / 86400000)
}
