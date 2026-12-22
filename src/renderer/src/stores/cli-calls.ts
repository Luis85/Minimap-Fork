import { defineStore } from 'pinia'
import { reactive } from 'vue'
import type { CallValue } from '../../../shared/cli-calls/types'
import type { CliCallReason } from '../../../shared/cli-calls/types'
import { api } from '../app/api'
import type { CallProvider, SavedVariable } from '../settings/call-view'

/** Das Programm eines Anbieters, wie `cliCalls.program` es liefert. */
export type ProgramState =
  | { file: string; chosen: boolean }
  | { reason: 'program-missing' | 'program-incompatible' | 'unsaved' | 'canceled'; chosen: boolean }

type Saved = { saved: true } | { reason: CliCallReason | 'unsaved' }
type ResetTarget = Parameters<typeof api.cliCalls.resetOverride>[0]

const unsaved = { reason: 'unsaved' } as const

/**
 * Ändern und Zurücksetzen im Teil „Aufruf“ (cli-aufrufe/10): einzelne Werte sofort, Zusatzargumente und
 * Zusatzvariablen mit „Übernehmen“ (Q21), dazu das Programm je Anbieter. Jede Änderung meldet der Hauptprozess als
 * `cli-calls.changed`; die Vorschau liest die Komponente danach neu. Ein Fehler der Verbindung ist „nicht gespeichert“.
 */
export const useCliCallsStore = defineStore('cli-calls', () => {
  /** Je Anbieter das zuletzt gelesene Programm; fehlt, bis es gelesen ist. */
  const programs = reactive<Partial<Record<CallProvider, ProgramState>>>({})

  const saved = (write: () => Promise<Saved>): Promise<Saved> =>
    Promise.resolve()
      .then(write)
      .catch(() => unsaved)

  /** Ein Wert; gleich der Vorgabe heißt zurücksetzen. */
  function setEntry(path: string, entry: string, value: CallValue): Promise<Saved> {
    return saved(() => api.cliCalls.setOverride({ path, change: { part: 'entry', entry, value } }))
  }

  /** Die Zusatzargumente; leer heißt zurücksetzen. */
  function setExtra(path: string, args: string[]): Promise<Saved> {
    if (!args.length) return reset({ scope: 'extra', path })
    return saved(() => api.cliCalls.setOverride({ path, change: { part: 'extra', args } }))
  }

  /** Die Zusatzvariablen; geheime ohne neuen Wert behalten ihren (`keep`, Q22). Leer heißt zurücksetzen. */
  function setVariables(path: string, variables: SavedVariable[]): Promise<Saved> {
    if (!variables.length) return reset({ scope: 'env', path })
    return saved(() => api.cliCalls.setOverride({ path, change: { part: 'env', variables } }))
  }

  function reset(target: ResetTarget): Promise<Saved> {
    return saved(() => api.cliCalls.resetOverride(target))
  }

  /** Liest, wählt (Dateidialog des Fensters) oder setzt das Programm zurück; ein Abbruch ändert nichts. */
  async function program(provider: CallProvider, action: 'read' | 'choose' | 'reset'): Promise<void> {
    const reply = await Promise.resolve()
      .then(() => api.cliCalls.program({ provider, action }))
      .catch(() => undefined)
    if (!reply || ('reason' in reply && reply.reason === 'canceled')) return
    programs[provider] = reply
  }

  return { programs, setEntry, setExtra, setVariables, reset, program }
})
