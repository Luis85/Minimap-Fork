import { defineStore } from 'pinia'
import { ref, shallowRef, computed } from 'vue'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import type { MonitoredRun, RunControl, RunReason, RunStart } from '../../../shared/contract/workflow-runs'
import type { EffectPlan } from '../../../shared/workflows/effects'

export const useWorkflowRunsStore = defineStore('workflow-runs', () => {
  const items = shallowRef<MonitoredRun[]>([])
  const busy = ref(false)
  const problem = ref<RunReason>()
  const plan = shallowRef<EffectPlan>()
  let generation = 0
  const active = computed(() =>
    items.value.filter(
      (item) => !['stopped', 'completed', 'cancelled'].includes(item.run.checkpoints.at(-1)?.state.status ?? '')
    )
  )
  async function refresh() {
    const ticket = ++generation
    try {
      const result = await api.workflowRuns.list()
      if (generation !== ticket) return
      if ('reason' in result) problem.value = result.reason
      else items.value = result.items
    } catch {
      if (generation === ticket) problem.value = 'unavailable'
    }
  }
  const follow = followOnce(() => {
    const unsubscribe = api.workflowRuns.onChanged(() => void refresh())
    void refresh()
    return [unsubscribe]
  })
  async function perform<T extends object>(request: () => Promise<T>) {
    if (busy.value) return
    busy.value = true
    problem.value = undefined
    try {
      const response = await request()
      await refresh()
      return response
    } catch {
      problem.value = 'unavailable'
    } finally {
      busy.value = false
    }
  }
  async function preview(id: string, version: string) {
    plan.value = undefined
    const response = await perform(() => api.workflowRuns.preview({ id, version }))
    if (!response) return
    if ('reason' in response) problem.value = response.reason
    else plan.value = response.plan
  }
  async function change(input: RunStart | RunControl) {
    const response = await perform(() =>
      'plan' in input ? api.workflowRuns.start(input) : api.workflowRuns.control(input)
    )
    if (!response) return
    if ('reason' in response) {
      problem.value = response.reason
      return
    }
    return response.runId
  }
  async function saveSecret(name: string, value: string) {
    const response = await perform(() => api.workflowRuns.saveSecret({ name, value }))
    if (!response) return false
    if ('reason' in response) {
      problem.value = response.reason
      return false
    }
    return true
  }
  async function revoke(file: string) {
    const response = await perform(() => api.workflowRuns.revoke({ file }))
    if (response && 'reason' in response) problem.value = response.reason
    return !!response && 'ok' in response
  }
  return { items, active, busy, problem, plan, refresh, follow, preview, change, saveSecret, revoke }
})
