/**
 * Nicht gespeicherte Eingaben an den Akten, je Ordner und Pull Request (REL-154). Sie überstehen einen neuen Stand, einen
 * anderen Reiter und eine Akte, die fehlt oder sich nicht lesen lässt; weg sind sie erst gespeichert oder verworfen.
 */
import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { PrAction, PullRequest } from '../../../shared/pull-requests'
import { heldAt, openedEdits, withInput, withoutSent, type PrEdits, type PrField } from '../pull-requests/edits'
import { useEnvironmentStore } from './environment'

const NO_EDITS: PrEdits = {}

export const usePrEditsStore = defineStore('pr-edits', () => {
  const environment = useEnvironmentStore()
  const edits = shallowRef<ReadonlyMap<string, PrEdits>>(new Map())
  // Welche Wahl oder bestätigte Speicherung je Feld bereits gilt, auch wenn man in den Ordner zurückkehrt.
  const confirmed = new Map<string, Partial<Record<PrField, number>>>()
  let sequence = 0
  const key = (id: string) => JSON.stringify([environment.environment?.path, id])

  const editsOf = (id: string): PrEdits => edits.value.get(key(id)) ?? NO_EDITS
  function put(at: string, next: PrEdits): void {
    const all = new Map(edits.value)
    if (Object.keys(next).length) all.set(at, next)
    else {
      all.delete(at)
      confirmed.delete(at)
    }
    edits.value = all
  }

  const set = (id: string, next: PrEdits) => put(key(id), next)

  /** Öffnet das Formular dieser Felder: Ab jetzt fragt jede fremde Änderung daran (native-pull-requests/35). */
  const open = (pr: PullRequest, fields: readonly PrField[]): void =>
    set(pr.id, { ...editsOf(pr.id), ...openedEdits(pr, fields) })
  const isOpen = (id: string): boolean => Object.values(editsOf(id)).some((edit) => edit.held)

  const input = (pr: PullRequest, field: PrField, to: string): void =>
    set(pr.id, withInput(editsOf(pr.id), field, to, pr))

  function decided(id: string, fields: readonly PrField[]) {
    const saved = confirmed.get(key(id))
    if (saved) for (const field of fields) saved[field] = ++sequence
  }

  /** Die eigene Fassung behalten: Sie beruht ab jetzt auf der fremden, die der Nutzer gesehen hat. */
  function keep(id: string, field: PrField, seen: string): void {
    decided(id, [field])
    const edit = editsOf(id)[field]
    if (edit) set(id, { ...editsOf(id), [field]: { ...edit, from: seen } })
  }

  /** Die fremde Fassung übernehmen, die der Nutzer gesehen hat. */
  function take(id: string, field: PrField, seen: string): void {
    if (editsOf(id)[field]?.held) set(id, { ...editsOf(id), [field]: heldAt(seen) })
    else drop(id, [field])
  }

  /** Verwirft die Eingaben dieser Felder und schließt ihr Formular; dann gilt dort die Akte. */
  function drop(id: string, fields: readonly PrField[]): void {
    decided(id, fields)
    const kept = Object.entries(editsOf(id)).filter(([field]) => !fields.includes(field as PrField))
    set(id, Object.fromEntries(kept) as PrEdits)
  }

  /** Bindet die Antwort an diesen Ordner und dieses Öffnen. Abbrechen beendet die Bindung auch bei gleicher Akte. */
  function beginSave(id: string, fields: readonly PrField[], action: PrAction) {
    const at = key(id)
    const request = ++sequence
    const saved = confirmed.get(at) ?? {}
    confirmed.set(at, saved)
    const before = editsOf(id)
    const sent: PrEdits = Object.fromEntries(fields.flatMap((field) => (before[field] ? [[field, before[field]]] : [])))
    return (): boolean => {
      const current = edits.value.get(at) ?? NO_EDITS
      if (confirmed.get(at) !== saved) return false
      // Eine spätere Wahl gilt nur für ihr Feld. Die anderen behalten den gespeicherten
      // Stand als Grundlage für alles, was seit dem Absenden hinzugekommen ist.
      const accepted = fields.filter(
        (field) => current[field]?.held === sent[field]?.held && (saved[field] ?? 0) < request
      )
      if (!accepted.length) return false
      for (const field of accepted) saved[field] = request
      const part = Object.fromEntries(accepted.flatMap((field) => (sent[field] ? [[field, sent[field]]] : [])))
      put(at, withoutSent(current, part, action))
      return accepted.length === fields.length && at === key(id)
    }
  }

  return { editsOf, open, isOpen, input, keep, take, drop, beginSave }
})
