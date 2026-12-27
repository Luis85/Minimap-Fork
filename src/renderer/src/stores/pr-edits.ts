/**
 * Nicht gespeicherte Eingaben an den Akten, je Ordner und Pull Request (REL-154). Sie überstehen einen neuen Stand, einen
 * anderen Reiter und eine Akte, die fehlt oder sich nicht lesen lässt; weg sind sie erst gespeichert oder verworfen.
 */
import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { PullRequest } from '../../../shared/pull-requests'
import { heldAt, openedEdits, withInput, withoutSent, type PrEdits, type PrField } from '../pull-requests/edits'
import { useEnvironmentStore } from './environment'

const NO_EDITS: PrEdits = {}

export const usePrEditsStore = defineStore('pr-edits', () => {
  const environment = useEnvironmentStore()
  const edits = shallowRef<ReadonlyMap<string, PrEdits>>(new Map())
  const key = (id: string) => JSON.stringify([environment.environment?.path, id])

  const editsOf = (id: string): PrEdits => edits.value.get(key(id)) ?? NO_EDITS
  function set(id: string, next: PrEdits): void {
    const all = new Map(edits.value)
    if (Object.keys(next).length) all.set(key(id), next)
    else all.delete(key(id))
    edits.value = all
  }

  /** Öffnet das Formular dieser Felder: Ab jetzt fragt jede fremde Änderung daran (native-pull-requests/35). */
  const open = (pr: PullRequest, fields: readonly PrField[]): void =>
    set(pr.id, { ...editsOf(pr.id), ...openedEdits(pr, fields) })
  const isOpen = (id: string): boolean => Object.values(editsOf(id)).some((edit) => edit.held)

  const input = (pr: PullRequest, field: PrField, to: string): void =>
    set(pr.id, withInput(editsOf(pr.id), field, to, pr))

  /** Die eigene Fassung behalten: Sie beruht ab jetzt auf der fremden, die der Nutzer gesehen hat. */
  function keep(id: string, field: PrField, seen: string): void {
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
    const kept = Object.entries(editsOf(id)).filter(([field]) => !fields.includes(field as PrField))
    set(id, Object.fromEntries(kept) as PrEdits)
  }

  const saved = (id: string, sent: PrEdits): void => set(id, withoutSent(editsOf(id), sent))

  return { editsOf, open, isOpen, input, keep, take, drop, saved }
})
