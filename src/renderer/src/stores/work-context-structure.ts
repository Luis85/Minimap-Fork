import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { AccessState, SectionRight } from '../../../shared/work-contexts/access'
import type { EntryChange } from '../../../shared/work-contexts/entries'
import type { SectionChange, SectionLayout } from '../../../shared/work-contexts/structure'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import { rightOf, withRole } from '../work-contexts/sections'
import { useWorkContextsStore } from './work-contexts'

type Tick = 'confirm' | 'export'

/**
 * Struktur, Rechte, Freigaben und Aufgaben der geöffneten Arbeitsstände (M15, Ticket 54). Jede
 * Änderung schickt nur ihr eigenes Feld und die übrigen aus dem zuletzt gelesenen Stand: Eine neue
 * Rolle nimmt kein Häkchen weg. Eine Änderung aus einem anderen Fenster liest neu. Gründe eines
 * Fehlschlags stehen wie beim Editor in `useWorkContextsStore().problem`.
 */
export const useWorkContextStructureStore = defineStore('work-context-structure', () => {
  const contexts = useWorkContextsStore()
  const layouts = shallowRef<Record<string, SectionLayout[]>>({})
  const access = shallowRef<Record<string, AccessState>>({})

  async function loadLayout(id: string) {
    const layout = contexts.settle(await api.workContexts.structure({ id }))
    if (layout) layouts.value = { ...layouts.value, [id]: layout }
    return layout
  }
  async function loadAccess(id: string) {
    const state = contexts.settle(await api.workContexts.access({ id }))
    if (state) access.value = { ...access.value, [id]: state }
    return state
  }
  const load = (id: string) => Promise.all([loadLayout(id), loadAccess(id)])

  function keepLayout(id: string, layout: SectionLayout[] | undefined) {
    if (layout) layouts.value = { ...layouts.value, [id]: layout }
    return !!layout
  }
  async function setSection(id: string, change: SectionChange) {
    return keepLayout(id, contexts.settle(await api.workContexts.setSection({ id, change })))
  }
  /** Ändert ein Feld eines Abschnitts; die anderen bleiben, wie sie sind. */
  function patch(id: string, item: SectionLayout, next: Partial<Omit<SectionChange, 'section'>>) {
    const { section, name, hidden, base } = { ...item, ...next }
    return setSection(id, { section, hidden, base, ...(name !== undefined && { name }) })
  }
  async function move(id: string, section: string, position: number) {
    return keepLayout(id, contexts.settle(await api.workContexts.moveSection({ id, section, position })))
  }
  async function addSection(id: string, name: string) {
    const added = keepLayout(id, contexts.settle(await api.workContexts.addSection({ id, name })))
    if (added) await loadAccess(id)
    return added
  }

  async function setRight(id: string, right: SectionRight) {
    const state = contexts.settle(await api.workContexts.setSectionRight({ id, right }))
    if (state) access.value = { ...access.value, [id]: state }
    return !!state
  }
  const currentRight = (id: string, section: string) => rightOf(access.value[id]?.sections ?? [], section)
  /** Nur die Rolle; Bestätigung und Export bleiben, wie sie gespeichert sind. */
  const setRole = (id: string, section: string, role: SectionRight['role']) =>
    setRight(id, withRole(currentRight(id, section), role))
  const setTick = (id: string, section: string, tick: Tick, value: boolean) =>
    setRight(id, { ...currentRight(id, section), [tick]: value })

  async function revoke(id: string, grantId: string) {
    const revoked = contexts.settle(await api.workContexts.revoke({ id, grantId }))
    if (revoked) await loadAccess(id)
    return !!revoked
  }

  /**
   * Ändert den bestätigten Inhalt sofort, ohne Entwurf: Aufgaben aus dem rechten Bereich. Andere
   * Einträge und ein offener Entwurf bleiben; zusammengeführt wird je Eintrag. Ein Board-Ticket
   * bleibt unberührt.
   */
  async function apply(id: string, changes: EntryChange[]) {
    const open = contexts.current?.id === id ? contexts.current : undefined
    if (!open) return false
    const reply = await api.workContexts.update({ id, operationId: crypto.randomUUID(), base: open.revision, changes })
    return !!contexts.show(contexts.settle(reply))
  }

  const follow = followOnce(() => [
    api.workContexts.onStructureChanged(({ id }) => {
      if (layouts.value[id]) void loadLayout(id)
    }),
    api.workContexts.onAccessChanged(({ id }) => {
      if (access.value[id]) void loadAccess(id)
    })
  ])

  return { layouts, access, load, setSection, patch, move, addSection, setRole, setTick, revoke, apply, follow }
})
