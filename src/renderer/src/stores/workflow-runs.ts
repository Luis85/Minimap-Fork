import { defineStore } from 'pinia'
import { ref, shallowRef, computed } from 'vue'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'
import type {
  MonitoredRun,
  RunActivation,
  RunControl,
  RunGrant,
  ServiceTest,
  RunReason,
  RunStart,
  TriggerStatus,
  CatchUp,
  CalledWorkflow
} from '../../../shared/contract/workflow-runs'
import type { workflowsWatchStack } from '../../../shared/agent-api/operations/read-the-workflow-runs'
import { haltOf } from '../../../shared/workflows/halt'
import { followStream } from '../app/follow-stream'
import type { StackView } from '../../../shared/workflows/autopilots/stack-view'
import type { EffectPlan } from '../../../shared/workflows/effects'
import type { RepeatInput, BackgroundStatus } from '../../../shared/workflow/repeat-check'

export const useWorkflowRunsStore = defineStore('workflow-runs', () => {
  const items = shallowRef<MonitoredRun[]>([])
  const background = shallowRef<BackgroundStatus[]>([])
  /** Der Stapel des Rechners (workflows/90); ohne Wert ist er noch nicht gelesen. */
  const stack = shallowRef<StackView>()
  const busy = ref(false)
  const problem = ref<RunReason>()
  const plan = shallowRef<EffectPlan>()
  /** Die Workflows, die der Lauf aufruft, mit ihren Rechten (workflows/64). */
  const calls = shallowRef<CalledWorkflow[]>([])
  const automation = shallowRef<TriggerStatus>()
  /** Das Register der Auslöser ließ sich nicht lesen: Keiner löst aus, und keiner steht als aktiv da (app-rahmen/143). */
  const triggersUnreadable = ref(false)
  /** Das Register der Freigaben ließ sich nicht lesen: Keine gilt, und kein Workflow startet. */
  const grantsUnreadable = computed(() => !!automation.value?.grantsUnreadable)
  /** Liest den Stand der Auslöser neu; `undefined`, wenn er nicht zu lesen ist. */
  async function loadTriggers(): Promise<TriggerStatus | undefined> {
    try {
      const response = await api.workflowRuns.triggers()
      triggersUnreadable.value = 'reason' in response
      if ('reason' in response) problem.value = response.reason
      automation.value = 'reason' in response ? undefined : response
    } catch {
      automation.value = undefined
    }
    return automation.value
  }
  /** Erteilt zuerst, was der Mensch wählte, und ruft dann (workflow-board/89); ohne Erteilung geschieht nichts weiter. */
  async function granting<T>(grant: RunGrant | undefined, run: () => Promise<T>) {
    const granted = grant && (await api.workflowRuns.grant(grant))
    return granted && 'reason' in granted ? granted : run()
  }
  async function configure(input: RunActivation | CatchUp | { file: string }, grant?: RunGrant) {
    const response = await perform(() => {
      if ('plan' in input) return granting(grant, () => api.workflowRuns.activate(input))
      if ('decision' in input) return api.workflowRuns.catchUp(input)
      return api.workflowRuns.deactivate(input)
    })
    if (response && 'reason' in response) problem.value = response.reason
    await loadTriggers()
    return !!response && 'ok' in response
  }
  let generation = 0
  const active = computed(() =>
    items.value.filter(
      (item) => !['stopped', 'completed', 'cancelled'].includes(item.run.checkpoints.at(-1)?.state.status ?? '')
    )
  )
  /** Minimap hat den Lauf angehalten und setzt ihn selbst fort (`haltOf`), für den Rahmen, der das Modell nicht kennt. */
  const isHalted = (run: MonitoredRun['run']): boolean => !!haltOf(run)
  async function refresh() {
    const ticket = ++generation
    try {
      const result = await api.workflowRuns.list()
      if (generation !== ticket) return
      background.value = 'items' in result ? (result.background ?? []) : []
      if ('reason' in result) {
        items.value = []
        problem.value = result.reason
      } else items.value = result.items
    } catch {
      if (generation === ticket) {
        items.value = []
        problem.value = 'unavailable'
      }
    }
  }
  /** Ein einzelner Lauf, auch ein abgelegter; `undefined`, wenn es ihn nicht gibt. */
  async function load(runId: string): Promise<MonitoredRun | undefined> {
    try {
      const answer = await api.workflowRuns.one({ runId })
      return 'item' in answer ? answer.item : undefined
    } catch {
      return undefined
    }
  }
  const follow = followOnce(() => {
    // Der Teil der Ansicht, dessen Revision kam (architecture/135).
    const unsubscribe = api.workflowRuns.onChanged(({ part }) => {
      if (part === 'triggers') void loadTriggers()
      else if (part === 'runs') void refresh()
    })
    void refresh()
    return [
      unsubscribe,
      followStream<typeof workflowsWatchStack>(
        'workflows.watch-stack',
        {},
        {
          snapshot: (view) => (stack.value = view),
          change: (view) => (stack.value = view),
          // Der letzte Stapel bleibt stehen, bis der Strom wieder da ist.
          failed: () => undefined
        }
      )
    ]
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
  async function preview(id: string, version: string, file: string) {
    plan.value = undefined
    calls.value = []
    const response = await perform(() => api.workflowRuns.preview({ id, version, file }))
    if (!response) return
    if ('reason' in response) problem.value = response.reason
    else if (response.plan.file !== file || response.plan.id !== id || response.plan.version !== version)
      problem.value = 'changed'
    else {
      plan.value = response.plan
      calls.value = response.calls ?? []
    }
  }
  async function change(input: RunStart | RunControl, grant?: RunGrant) {
    const response = await perform(() =>
      granting(grant, () => ('plan' in input ? api.workflowRuns.start(input) : api.workflowRuns.control(input)))
    )
    if (!response) return
    if ('reason' in response) {
      problem.value = response.reason
      return
    }
    return response.runId
  }
  async function copyTemplate(template: string) {
    try {
      return (await api.clipboard.writeText(template)).ok
    } catch {
      return false
    }
  }
  /** Ein Probelauf: Die Erteilung nennt die Kennung, unter der er startet. */
  async function testService(input: Omit<ServiceTest, 'runId'>, keys: string[]) {
    const { id, version, file } = input.run.plan
    const response = await perform(async () => {
      const grant = { kind: 'service-test', id, version, file, nodeId: input.nodeId, keys } as const
      const granted = await api.workflowRuns.grant(grant)
      if ('reason' in granted) return granted
      return api.workflowRuns.testService({ ...input, runId: granted.runId ?? '' })
    })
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
  return {
    background,
    stack,
    async repeat(input: RepeatInput) {
      try {
        const answer = await api.workflowRuns.repeat(input)
        if ('runId' in answer) await refresh()
        return answer
      } catch {
        return { reason: 'unavailable' as const }
      }
    },
    automation,
    triggersUnreadable,
    grantsUnreadable,
    loadTriggers,
    configure,
    items,
    active,
    isHalted,
    busy,
    problem,
    plan,
    calls,
    refresh,
    load,
    follow,
    preview,
    change,
    copyTemplate,
    testService,
    saveSecret,
    revoke
  }
})
