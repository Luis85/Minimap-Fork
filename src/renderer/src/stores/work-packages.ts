import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { LINK_LIMITS, validRef } from '../../../shared/work-contexts/links'
import { api } from '../app/api'
import { useWorkContextAssignmentsStore } from './work-context-assignments'
import { useWorkContextLifecycleStore } from './work-context-lifecycle'
import { useWorkContextsStore } from './work-contexts'

interface PendingPackage {
  title: string
  paths: string[]
  id: string
  checkout: string
  operationId: string
  assigned: boolean
}

/** Ein Paket ist ein Arbeitsstand mit einer eigenen Arbeitskopie und festen Ticketverweisen.
 * Bei Teilfehlern setzt der nächste Versuch am letzten bestätigten Schritt an. */
export const useWorkPackagesStore = defineStore('work-packages', () => {
  const assignments = useWorkContextAssignmentsStore()
  const contexts = useWorkContextsStore()
  const lifecycle = useWorkContextLifecycleStore()
  const pending = ref<PendingPackage>()
  const savedId = ref('')
  const busy = ref(false)
  const incomplete = ref('')
  const targets = computed(() =>
    contexts.contexts.filter((row) => row.purpose === 'package' && row.state === 'active' && !row.damaged)
  )
  async function load() {
    return !!(await contexts.load())
  }

  async function prepare(job: PendingPackage) {
    if (!job.checkout) {
      const result = await api.newSession.packageWorktree({ title: job.title })
      if (!result.ok) {
        incomplete.value = result.incomplete ?? ''
        return false
      }
      job.checkout = result.path
    }
    if (!job.id) {
      const context = await contexts.add(job.title, [], undefined, job.operationId)
      if (!context) return false
      job.id = context.id
    }
    job.assigned = await assignments.assign(job.id, job.checkout)
    return job.assigned
  }

  async function attach(job: PendingPackage) {
    const links = await lifecycle.loadLinks(job.id)
    if (!links) return false
    const known = new Set(links.filter((link) => link.kind === 'ticket').map((link) => link.ref))
    const missing = job.paths.filter((path) => !known.has(path))
    if (missing.length + links.length > LINK_LIMITS.links) return false
    for (const path of missing) {
      const result = await api.workContexts.link({ id: job.id, link: { kind: 'ticket', ref: path } })
      if ('reason' in result) return false
    }
    await Promise.all([lifecycle.loadLinks(job.id), contexts.load()])
    return true
  }

  async function save(title: string, target: string, selected: string[]) {
    if (busy.value || incomplete.value) return false
    const paths = [...new Set(selected)]
    if (
      !paths.length ||
      paths.length > LINK_LIMITS.links ||
      paths.some((path) => !validRef('ticket', path) || path.length > LINK_LIMITS.ref)
    )
      return false
    busy.value = true
    try {
      if (!pending.value) {
        if (!(await load()) || (target && !targets.value.some((row) => row.id === target))) return false
        pending.value = { operationId: crypto.randomUUID(), title, paths, id: target, checkout: '', assigned: !!target }
      }
      const job = pending.value
      if (!job.assigned && !(await prepare(job))) return false
      if (!(await attach(job))) return false
      savedId.value = job.id
      pending.value = undefined
      return true
    } catch {
      return false
    } finally {
      busy.value = false
    }
  }

  function reset() {
    if (busy.value) return
    pending.value = undefined
    incomplete.value = ''
  }
  return { savedId, load, targets, pending, busy, incomplete, save, reset }
})
