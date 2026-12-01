"use client"

import { createContext, useContext, useEffect, useMemo, useState } from "react"
import { reidratarCertificados } from "@/lib/certificado-sessao"
import { createSeed, STORAGE_KEY } from "@/lib/seed"
import type { AppState } from "@/lib/types"

type Store = {
  ready: boolean
  state: AppState
  setState: (updater: (state: AppState) => AppState) => void
  reset: () => void
}

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setStateValue] = useState<AppState>(() => createSeed())
  const [ready, setReady] = useState(false)

  useEffect(() => {
    window.localStorage.removeItem("fiscalprobr-copia-v1")
    window.localStorage.removeItem("fiscalprobr-copia-v2")
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      try {
        const saved = JSON.parse(raw) as AppState
        if (saved?.users && saved?.notas && saved?.clientes) {
          reidratarCertificados(saved.clientes)
          setStateValue(saved)
        }
      } catch {
        window.localStorage.removeItem(STORAGE_KEY)
      }
    }
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    reidratarCertificados(state.clientes)
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [ready, state])

  const value = useMemo<Store>(
    () => ({
      ready,
      state,
      setState: (updater) => setStateValue((current) => updater(current)),
      reset: () => setStateValue(createSeed()),
    }),
    [ready, state],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const store = useContext(StoreContext)
  if (!store) throw new Error("useStore must be used within StoreProvider")
  return store
}
