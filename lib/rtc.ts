export const CBS_REF = 8.7
export const IBS_REF = 17.7
export const IVA_REF = 26.4

export const ANOS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033] as const

export type AnoRtc = (typeof ANOS)[number]

type Fase = { cbs: number; ibs: number; icms: number; pisCofins: number; fase: string }

export const FASES: Record<number, Fase> = {
  2026: { cbs: 0.009, ibs: 0.001, icms: 1, pisCofins: 1, fase: "Ano de teste" },
  2027: { cbs: 0.087, ibs: 0.001, icms: 1, pisCofins: 0, fase: "CBS cheia · IBS de teste" },
  2028: { cbs: 0.087, ibs: 0.001, icms: 1, pisCofins: 0, fase: "CBS cheia · IBS de teste" },
  2029: { cbs: 0.087, ibs: 0.0177, icms: 0.9, pisCofins: 0, fase: "Transição IBS (10%)" },
  2030: { cbs: 0.087, ibs: 0.0354, icms: 0.8, pisCofins: 0, fase: "Transição IBS (20%)" },
  2031: { cbs: 0.087, ibs: 0.0531, icms: 0.7, pisCofins: 0, fase: "Transição IBS (30%)" },
  2032: { cbs: 0.087, ibs: 0.0708, icms: 0.6, pisCofins: 0, fase: "Transição IBS (40%)" },
  2033: { cbs: 0.087, ibs: 0.177, icms: 0, pisCofins: 0, fase: "Sistema definitivo" },
}

function num(value: number) {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : 0
}

export function calcularRegular(input: {
  receita: number
  compras: number
  icmsRate: number
  pisCofinsRate: number
  ano: number
  reducao: number
}) {
  const fase = FASES[input.ano] || FASES[2026]
  const receita = num(input.receita)
  const compras = Math.min(num(input.compras), receita)
  const fator = 1 - num(input.reducao) / 100
  const icms = receita * (num(input.icmsRate) / 100) * fase.icms
  const pisCofins = receita * (num(input.pisCofinsRate) / 100) * fase.pisCofins
  const cbsBruta = receita * fase.cbs * fator
  const ibsBruta = receita * fase.ibs * fator
  const creditoCbs = compras * fase.cbs * fator
  const creditoIbs = compras * fase.ibs * fator
  const cbs = Math.max(cbsBruta - creditoCbs, 0)
  const ibs = Math.max(ibsBruta - creditoIbs, 0)
  const iva = cbs + ibs
  const total = icms + pisCofins + iva
  return {
    icms,
    pisCofins,
    cbs,
    ibs,
    iva,
    total,
    efetiva: receita ? (total / receita) * 100 : 0,
    fase: fase.fase,
  }
}

export function calcularSimples(input: {
  receita: number
  compras: number
  dasRate: number
  ano: number
  reducao: number
  manterNoSimples: boolean
}) {
  const fase = FASES[input.ano] || FASES[2026]
  const receita = num(input.receita)
  const compras = Math.min(num(input.compras), receita)
  const fator = 1 - num(input.reducao) / 100
  const das = receita * (num(input.dasRate) / 100)
  const aliquota = (fase.cbs + fase.ibs) * fator
  const iva = input.manterNoSimples && input.ano === 2026 ? 0 : Math.max(receita * aliquota - compras * aliquota, 0)
  const total = das + iva
  const soma = fase.cbs + fase.ibs || 1
  return {
    das,
    iva,
    cbs: iva * (fase.cbs / soma),
    ibs: iva * (fase.ibs / soma),
    total,
    efetiva: receita ? (total / receita) * 100 : 0,
    fase: fase.fase,
  }
}

export function projetar(input: {
  regime: "regular" | "simples"
  receita: number
  compras: number
  icmsRate: number
  pisCofinsRate: number
  dasRate: number
  reducao: number
  manterNoSimples: boolean
}) {
  return ANOS.map((ano) => {
    const row =
      input.regime === "simples"
        ? calcularSimples({ ...input, ano })
        : calcularRegular({ ...input, ano })
    return {
      ano,
      total: Number(row.total.toFixed(2)),
      efetiva: Number(row.efetiva.toFixed(2)),
      fase: row.fase,
      cbs: row.cbs,
      ibs: row.ibs,
    }
  })
}
