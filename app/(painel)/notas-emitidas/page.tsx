"use client"

import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { controlClass, EmptyState, Field } from "@/components/bits"
import { atualizarNota, cancelarNota, excluirNota, notasVisiveis, transmitir } from "@/lib/domain"
import { baixarDanfse, baixarXml } from "@/lib/danfse"
import { dateBR, money } from "@/lib/format"
import { useStore } from "@/lib/store"
import type { Nota, SituacaoNota } from "@/lib/types"
import { cn } from "cn"

const tons: Record<string, string> = {
  autorizada: "bg-emerald-100 text-emerald-800",
  cancelada: "bg-red-100 text-red-800",
  pendente: "bg-amber-100 text-amber-900",
  rascunho: "bg-muted text-muted-foreground",
}
const nomes: Record<string, string> = {
  autorizada: "Autorizada",
  cancelada: "Cancelada",
  pendente: "Pendente",
  rascunho: "Rascunho",
}

export default function NotasPage() {
  const { state, setState } = useStore()
  const [busca, setBusca] = useState("")
  const [situacao, setSituacao] = useState<"" | SituacaoNota>("")
  const [cancelar, setCancelar] = useState<Nota | null>(null)
  const [editar, setEditar] = useState<Nota | null>(null)
  const [excluir, setExcluir] = useState<Nota | null>(null)
  const [motivo, setMotivo] = useState("")
  const [enviando, setEnviando] = useState("")

  const notas = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return notasVisiveis(state)
      .filter((nota) => nota.tipo === "NFS-e" && nota.direcao === "saida")
      .filter((nota) => !situacao || nota.situacao === situacao)
      .filter((nota) => !q || [nota.numero, nota.tomador, nota.chave, nota.descricao].some((value) => String(value || "").toLowerCase().includes(q)))
      .sort((a, b) => String(b.numero).localeCompare(String(a.numero), "pt-BR", { numeric: true }))
  }, [state, busca, situacao])

  return (
    <section className="overflow-hidden rounded-xl border border-card-line bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div>
          <h2 className="font-heading text-sm font-bold">Notas emitidas</h2>
          <p className="text-[11px] text-muted-foreground">NFS-e de saída da empresa em foco · PDF e XML depois da transmissão</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input className={`${controlClass} w-60`} placeholder="Buscar por número, tomador ou chave" value={busca} onChange={(event) => setBusca(event.target.value)} />
          <select className={`${controlClass} w-40`} value={situacao} onChange={(event) => setSituacao(event.target.value as SituacaoNota | "")}>
            <option value="">Todas as situações</option>
            <option value="autorizada">Autorizadas</option>
            <option value="pendente">Pendentes</option>
            <option value="cancelada">Canceladas</option>
          </select>
          <span className="self-center text-[11px] text-muted-foreground">{notas.length} nota(s)</span>
        </div>
      </div>
      {notas.length === 0 ? (
        <EmptyState title="Nenhuma NFS-e encontrada" text="Ajuste os filtros ou emita a primeira nota." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left">
            <thead className="bg-muted/50 text-[10px] uppercase tracking-wider text-muted-foreground">
              <tr>
                {["Nº / Série", "Emissão", "Tomador", "Valor", "Situação", "Ações"].map((head) => (
                  <th key={head} className="px-3 py-2 font-semibold">{head}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {notas.map((nota) => {
                const aberta = nota.situacao !== "autorizada" && nota.situacao !== "cancelada"
                return (
                  <tr key={nota.id} className="border-t border-border align-middle">
                    <td className="px-3 py-2.5 text-[12px] font-semibold">nº {nota.numero}<div className="text-[10px] font-normal text-muted-foreground">série {nota.serie}</div></td>
                    <td className="px-3 py-2.5 text-[12px] text-muted-foreground">{dateBR(nota.emissao)}</td>
                    <td className="max-w-[240px] px-3 py-2.5"><div className="truncate text-[12px] font-medium">{nota.tomador || "Consumidor não identificado"}</div><div className="truncate text-[10px] text-muted-foreground">{nota.descricao}</div></td>
                    <td className="px-3 py-2.5 text-[12px] font-semibold">{money(nota.valor)}</td>
                    <td className="px-3 py-2.5"><span className={cn("rounded-full px-2 py-0.5 text-[10px] font-bold uppercase", tons[nota.situacao] || tons.rascunho)}>{nomes[nota.situacao] || nota.situacao}</span></td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap justify-end gap-1">
                        {aberta && <Button size="sm" variant="outline" onClick={() => setEditar(nota)}>Editar</Button>}
                        {aberta && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={enviando === nota.id}
                            onClick={() => {
                              setEnviando(nota.id)
                              const result = transmitir(state, nota.id)
                              setEnviando("")
                              if (result.error || !result.state) {
                                toast.error(result.error || "Não foi possível transmitir a nota.")
                                return
                              }
                              setState(() => result.state)
                              toast.success(`NFS-e nº ${nota.numero} autorizada. O DANFSe e o XML nacional estão disponíveis.`)
                            }}
                          >
                            Transmitir
                          </Button>
                        )}
                        {(nota.situacao === "autorizada" || nota.situacao === "cancelada") && (
                          <>
                            <Button size="sm" variant="outline" onClick={() => baixarDanfse(nota)}>DANFSe</Button>
                            <Button size="sm" variant="outline" onClick={() => { if (!baixarXml(nota)) toast.error("O XML nacional fica disponível depois da autorização da nota.") }}>XML</Button>
                          </>
                        )}
                        {nota.situacao === "autorizada" && <Button size="sm" variant="outline" className="text-destructive" onClick={() => { setMotivo(""); setCancelar(nota) }}>Cancelar</Button>}
                        <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setExcluir(nota)}>Excluir</Button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={!!cancelar} onOpenChange={(open) => !open && setCancelar(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Cancelar NFS-e nº {cancelar?.numero}</DialogTitle></DialogHeader>
          <p className="text-[12px] text-muted-foreground">Nesta cópia o cancelamento só muda o registro local. No sistema original ele gera evento no ambiente nacional e não pode ser desfeito.</p>
          <Field label="Motivo do cancelamento"><textarea className={`${controlClass} h-24 py-2`} value={motivo} onChange={(event) => setMotivo(event.target.value)} placeholder="Ex.: valor incorreto na prestação do serviço" /></Field>
          <DialogFooter>
            <Button
              variant="destructive"
              onClick={() => {
                if (!cancelar) return
                const result = cancelarNota(state, cancelar.id, motivo)
                if (result.error || !result.state) {
                  toast.error(result.error || "Não foi possível cancelar a nota.")
                  return
                }
                setState(() => result.state)
                toast.success(`NFS-e nº ${cancelar.numero} cancelada.`)
                setCancelar(null)
              }}
            >
              Cancelar nota
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!excluir} onOpenChange={(open) => !open && setExcluir(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Excluir NFS-e nº {excluir?.numero}</DialogTitle></DialogHeader>
          <p className="text-[12px] text-muted-foreground">O registro será removido desta cópia. Notas autorizadas precisam ser canceladas antes.</p>
          <DialogFooter>
            <Button
              variant="destructive"
              onClick={() => {
                if (!excluir) return
                const result = excluirNota(state, excluir.id)
                if (result.error || !result.state) {
                  toast.error(result.error || "Não foi possível excluir a nota.")
                  return
                }
                setState(() => result.state)
                toast.success(`NFS-e nº ${excluir.numero} excluída.`)
                setExcluir(null)
              }}
            >
              Excluir registro
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <EditarNota nota={editar} onClose={() => setEditar(null)} />
    </section>
  )
}

function EditarNota({ nota, onClose }: { nota: Nota | null; onClose: () => void }) {
  const { state, setState } = useStore()
  const [form, setForm] = useState({ tomador: "", documento: "", descricao: "", valor: "", iss: "" })
  useEffect(() => {
    if (!nota) return
    setForm({
      tomador: nota.tomador,
      documento: nota.tomador_documento,
      descricao: nota.descricao,
      valor: String(nota.valor),
      iss: String(nota.iss_aliquota),
    })
  }, [nota])
  return (
    <Dialog open={!!nota} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Editar NFS-e nº {nota?.numero}</DialogTitle></DialogHeader>
        <p className="text-[12px] text-muted-foreground">Ajuste os dados antes da transmissão. Depois de autorizada, a nota só pode ser cancelada.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Tomador"><input className={controlClass} value={form.tomador} onChange={(event) => setForm({ ...form, tomador: event.target.value })} /></Field>
          <Field label="CPF/CNPJ"><input className={controlClass} value={form.documento} onChange={(event) => setForm({ ...form, documento: event.target.value })} /></Field>
          <Field label="Descrição" className="sm:col-span-2"><textarea className={`${controlClass} h-20 py-2`} value={form.descricao} onChange={(event) => setForm({ ...form, descricao: event.target.value })} /></Field>
          <Field label="Valor"><input className={controlClass} value={form.valor} onChange={(event) => setForm({ ...form, valor: event.target.value })} /></Field>
          <Field label="Alíquota ISS"><input className={controlClass} value={form.iss} onChange={(event) => setForm({ ...form, iss: event.target.value })} /></Field>
        </div>
        <DialogFooter>
          <Button
            onClick={() => {
              if (!nota) return
              const valor = Number(String(form.valor).replace(",", "."))
              if (!form.descricao.trim() || valor <= 0) {
                toast.error("Informe a descrição e um valor maior que zero.")
                return
              }
              const result = atualizarNota(state, nota.id, {
                tomador: form.tomador,
                tomador_documento: form.documento,
                descricao: form.descricao,
                valor,
                iss_aliquota: Number(form.iss) || 0,
              })
              if (result.error || !result.state) {
                toast.error(result.error || "Não foi possível salvar as alterações.")
                return
              }
              setState(() => result.state)
              toast.success(`NFS-e nº ${nota.numero} atualizada.`)
              onClose()
            }}
          >
            Salvar alterações
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
