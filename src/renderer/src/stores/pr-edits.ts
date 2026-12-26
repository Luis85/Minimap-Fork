/**
 * Nicht gespeicherte Eingaben an den Akten, je Ordner und Pull Request (REL-154). Sie überstehen einen neuen Stand, einen
 * anderen Reiter und eine Akte, die fehlt oder sich nicht lesen lässt; weg sind sie erst gespeichert oder verworfen.
 */
import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { PullRequest } from '../../../shared/pull-requests'
import { withInput, withoutSent, type PrEdits, type PrField } from '../pull-requests/edits'
import { useEnvironmentStore } from './environment'

const NO_EDITS: PrEdits = {}

export const usePrEditsStore = defineStore('pr-edits', () => {
  const environment = useEnvironmentStore()
  const edits = shallowRef<ReadonlyMap<string, PrEdits>>(new Map())
  /** Wo das Formular für Titel, Beschreibung und Tickets offen ist. */
  const opened = ref(new Set<string>())
  const key = (id: string) => JSON.stringify([environment.environment?.path, id])

  const editsOf = (id: string): PrEdits => edits.value.get(key(id)) ?? NO_EDITS
  function set(id: string, next: PrEdits): void {
    const all = new Map(edits.value)
    if (Object.keys(next).length) all.set(key(id), next)
    else all.delete(key(id))
    edits.value = all
  }

  const input = (pr: PullRequest, field: PrField, to: string): void =>
    set(pr.id, withInput(editsOf(pr.id), field, to, pr))

  /** Die eigene Fassung behalten: Sie beruht ab jetzt auf der fremden, die der Nutzer gesehen hat. */
  function keep(id: string, field: PrField, seen: string): void {
    const edit = editsOf(id)[field]
    if (edit) set(id, { ...editsOf(id), [field]: { from: seen, to: edit.to } })
  }

  /** Verwirft die Eingaben dieser Felder; dann gilt dort die Akte. */
  function drop(id: string, fields: readonly PrField[]): void {
    const kept = Object.entries(editsOf(id)).filter(([field]) => !fields.includes(field as PrField))
    set(id, Object.fromEntries(kept) as PrEdits)
  }

  const saved = (id: string, sent: PrEdits): void => set(id, withoutSent(editsOf(id), sent))

  return {
    editsOf,
    input,
    keep,
    drop,
    saved,
    isOpen: (id: string) => opened.value.has(key(id)),
    open: (id: string) => void opened.value.add(key(id)),
    close: (id: string) => void opened.value.delete(key(id))
  }
})
