export type PlanoSite = {
  id: string
  nome: string
  texto: string
  preco: string
  periodo: string
  recursos: string[]
  destaque: boolean
}

export const PLANOS_SITE: PlanoSite[] = [
  {
    id: "completo",
    nome: "Completo",
    texto: "Emissão + captura de XML",
    preco: "R$ 59,90",
    periodo: "/mês",
    recursos: ["Tudo do Essencial", "Captura automática de NF-e, NFC-e, CT-e e NFS-e", "XML e PDF em lote", "Integração com contabilidade"],
    destaque: false,
  },
  {
    id: "semestral",
    nome: "Semestral",
    texto: "Emissão de NFS-e para uma empresa",
    preco: "R$ 305,00",
    periodo: "/semestre",
    recursos: ["Emissão de NFS-e ilimitada", "Certificado A1 monitorado", "Relatório mensal, tudo do plano mensal."],
    destaque: true,
  },
  {
    id: "anual",
    nome: "Anual Completo",
    texto: "Plano Completo acesso a todo o sistema e contato direto ao suporte",
    preco: "R$ 439,90",
    periodo: "/ano",
    recursos: ["Plano Completo acesso a todo o sistema.", "Suporte prioritário"],
    destaque: false,
  },
]
