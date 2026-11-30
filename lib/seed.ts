import type { AppState } from "@/lib/types"

export const STORAGE_KEY = "fiscalprobr-copia-v3"

export function createSeed(): AppState {
  return {
    sessionEmail: null,
    empresaId: "",
    users: [
      {
        id: "user-admin",
        nome: "Dione",
        email: "dione2010@gmail.com",
        senha: "",
        role: "admin",
      },
    ],
    escritorio: {
      razao_social: "",
      cnpj: "",
      email_notas: "",
      certificado_validade: "",
      certificado_nome: "",
    },
    alterdata: { token: "", conectado: false, empresas: [] },
    clientes: [],
    notas: [],
    produtos: [],
    planos: [],
    cobrancas: [],
    declaracoes: [],
    pedidos: [],
    conexoes: [],
    comunicacao: {},
    avisos: {},
  }
}
