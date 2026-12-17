import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { WorkContext, WorkContextAccess, WorkContextSummary } from '../../../shared/work-contexts/model'
import { api } from '../app/api'

type Problem = Exclude<WorkContextAccess<never>, { value: never }>

/**
 * Die Arbeitsstände des Projekts dieses Fensters (M15, Ticket 49): Liste, geöffneter Stand
 * und warum zuletzt etwas scheiterte. Navigation und Editor (Ticket 53) zeigen sie.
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
  function show(context: WorkContext | undefined) {
    if (!context) return undefined
    current.value = context
    const { content: _content, ...summary } = context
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
  async function create(title: string, content = '') {
    return show(settle(await api.workContexts.create({ title, content })))
  }
  async function open(id: string) {
    return show(settle(await api.workContexts.read({ id })))
  }
  /** Speichert gegen die geöffnete Revision; bei `stale` bleibt der geöffnete Stand unverändert. */
  async function save(content: string, title?: string) {
    const base = current.value
    if (!base) return undefined
    const change = { id: base.id, base: base.revision, content, ...(title !== undefined && { title }) }
    return show(settle(await api.workContexts.update(change)))
  }

  return { contexts, current, problem, load, create, open, save }
})
