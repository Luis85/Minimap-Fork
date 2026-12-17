import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { WorkContextEntry } from '../../../shared/work-contexts/entries'
import type { WorkContext, WorkContextAccess, WorkContextSummary } from '../../../shared/work-contexts/model'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'

type Problem = Exclude<WorkContextAccess<never>, { value: never }>

/**
 * Die Arbeitsstände des Projekts dieses Fensters (M15, Tickets 49 und 50): Liste, geöffneter Stand
 * mit Einträgen und offenen Konflikten und warum zuletzt etwas scheiterte. Eine Änderung aus einem
 * anderen Fenster liest den geöffneten Stand neu; Entwürfe hält `work-context-drafts.ts` getrennt.
 * Navigation und Editor (Ticket 53) zeigen sie.
 */
export const useWorkContextsStore = defineStore('work-contexts', () => {
  const contexts = ref<WorkContextSummary[]>([])
  const current = ref<WorkContext | null>(null)
  /** Der Grund des letzten Fehlschlags; `relink` mit Ursache, wenn der Ordner erst zuzuordnen ist. */
  const problem = ref<Problem | null>(null)

  function settle<T>(reply: WorkContextAccess<T>): T | undefined {
    if ('reason' in reply) {
      problem.value = reply
      return undefined
    }
    problem.value = null
    return reply.value
  }
  /** Übernimmt einen bestätigten Stand; ein älterer als der geöffnete ersetzt ihn nicht. */
  function show(context: WorkContext | undefined) {
    if (!context) return undefined
    const open = current.value
    if (!open || open.id !== context.id || open.revision <= context.revision) current.value = context
    const { entries: _entries, conflicts: _conflicts, ...summary } = context
    const at = contexts.value.findIndex(({ id }) => id === context.id)
    if (at < 0) contexts.value = [...contexts.value, summary]
    else contexts.value = contexts.value.map((entry, index) => (index === at ? summary : entry))
    return context
  }

  async function load() {
    const listed = settle(await api.workContexts.list())
    if (listed) contexts.value = listed
    return listed
  }
  async function create(title: string, entries: WorkContextEntry[] = []) {
    return show(settle(await api.workContexts.create({ operationId: crypto.randomUUID(), title, entries })))
  }
  async function open(id: string) {
    return show(settle(await api.workContexts.read({ id })))
  }

  /** Ein anderes Fenster oder ein Agent hat geschrieben: neu lesen, Entwürfe bleiben unberührt. */
  const follow = followOnce(() => [
    api.workContexts.onChanged(({ id, revision }) => {
      if (current.value?.id === id && current.value.revision < revision) void open(id)
      else if (contexts.value.some((entry) => entry.id === id && entry.revision < revision)) void load()
    })
  ])
  follow()

  return { contexts, current, problem, settle, show, load, create, open }
})
