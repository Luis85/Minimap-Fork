import { defineStore } from 'pinia'
import { computed, reactive, ref, shallowRef, watch } from 'vue'
import type { IdeaFailure, IdeaRequest, IdeaVersion } from '../../../shared/contract/ideation'
import { api } from '../app/api'
import { m } from '../composables/use-i18n'
import { useBrowserTabsStore } from './browser-tabs'
import { useEnvironmentStore } from './environment'
import { useStudioStore } from './studio'

type Reason = IdeaFailure['reason']
type Research = { id: string; status: 'running' | 'done' | 'failed' | 'cancelled'; insights: string[] }
type Row = { version: IdeaVersion; root: string; number: number; from?: number }

function historyRows(versions: IdeaVersion[]): Row[] {
  const rows = new Map<string, Row>()
  const groups = new Map<string, Row[]>()
  for (const version of versions) {
    const parent = version.parent ? rows.get(version.parent) : undefined
    const root = parent?.root ?? version.id
    const group = groups.get(root) ?? []
    const number = group.length + 1
    groups.set(root, group)
    const row = { version, number, root, ...(parent && { from: parent.number }) }
    rows.set(version.id, row)
    group.push(row)
  }
  return [...groups.values()].reverse().flat()
}

function failed(): IdeaFailure {
  return { reason: 'failed' }
}

export const useStudioIdeasStore = defineStore('studio-ideas', () => {
  const studio = useStudioStore()
  const tabs = useBrowserTabsStore()
  const env = useEnvironmentStore()
  const visible = ref(false)
  const versions = shallowRef<IdeaVersion[]>([])
  const rows = computed(() => historyRows(versions.value))
  const selected = ref<string>()
  const current = computed(() => rows.value.find((row) => row.version.id === selected.value))
  const drafts = reactive(new Map<string, string>())
  const draft = computed({
    get: () => drafts.get(selected.value ?? '') ?? '',
    set: (text: string) => drafts.set(selected.value ?? '', text)
  })
  const includeResearch = ref(false)
  const studies = reactive(new Map<string, Research>())
  const research = computed(() => studies.get(current.value?.root ?? ''))
  const error = ref<Reason>()
  const historyError = ref<Reason>()
  const pending = ref(false)
  const job = ref<string>()
  let turn = 0
  let listing = 0

  const path = computed(() => {
    const source = tabs.active?.source
    return source?.kind === 'file' ? source.path : undefined
  })
  function followTab(): void {
    const match = versions.value.find((item) => item.path === path.value)
    if (match && !pending.value) select(match.id)
  }
  watch(path, followTab)

  function select(id?: string): void {
    selected.value = id
    error.value = undefined
  }
  async function show(): Promise<void> {
    visible.value = true
    const request = ++listing
    const result = await api.ideation.history().catch(failed)
    if (request !== listing) return
    historyError.value = 'reason' in result ? result.reason : undefined
    if ('reason' in result) return
    versions.value = result.versions.toReversed()
    if (!draft.value) followTab()
  }

  function open(row: Row): void {
    if (pending.value) return
    const { version, number } = row
    select(version.id)
    void studio.openFile(version.path, m().studio.ideas.prototype(number, version.idea))
  }

  async function study(state: Research): Promise<void> {
    const result = await api.ideation.research({ id: state.id }).catch(failed)
    if (state.status !== 'running') return
    if ('reason' in result) state.status = result.reason === 'cancelled' ? 'cancelled' : 'failed'
    else {
      state.insights = result.insights
      state.status = 'done'
    }
  }

  function stop(id: string): void {
    void api.ideation.cancel({ id }).catch(failed)
  }

  function cancel(): void {
    ++turn
    pending.value = false
    error.value = 'cancelled'
    if (job.value) {
      stop(job.value)
      if (research.value?.id === job.value && research.value.status === 'running') research.value.status = 'cancelled'
    }
    job.value = undefined
  }

  function stopResearch(): void {
    if (research.value?.status !== 'running') return
    stop(research.value.id)
    research.value.status = 'cancelled'
  }

  function requestFor(text: string): IdeaRequest {
    const parent = current.value?.version
    return parent
      ? { idea: parent.idea, parent: parent.id, feedback: text, research: false }
      : { idea: text, research: includeResearch.value }
  }

  function accept(version: IdeaVersion): void {
    ++listing
    drafts.delete(selected.value ?? '')
    if (!version.parent && research.value) {
      studies.set(version.id, research.value)
      studies.delete('')
    }
    versions.value = [...versions.value, version]
    const row = rows.value.find((item) => item.version.id === version.id)
    if (row) open(row)
  }

  async function submit(): Promise<void> {
    const text = draft.value.trim()
    if (pending.value || !text || text.length > 4000) return
    const request = requestFor(text)
    const ticket = ++turn
    pending.value = true
    error.value = undefined
    const start = await api.ideation.start(request).catch(failed)
    if (ticket !== turn) {
      if ('id' in start) stop(start.id)
      return
    }
    if ('reason' in start) {
      error.value = start.reason
      pending.value = false
      return
    }
    job.value = start.id
    const result = api.ideation.generate(start).catch(failed)
    if (!request.parent) {
      stopResearch()
      studies.delete('')
    }
    if (request.research) {
      const state = reactive<Research>({ id: start.id, status: 'running', insights: [] })
      studies.set('', state)
      void study(state)
    }
    const outcome = await result
    if (ticket !== turn) return
    pending.value = false
    job.value = undefined
    if ('reason' in outcome) error.value = outcome.reason
    else accept(outcome)
  }

  watch(
    () => env.environment?.path ?? env.environment,
    () => {
      ++listing
      cancel()
      for (const state of studies.values()) if (state.status === 'running') stop(state.id)
      studies.clear()
      drafts.clear()
      versions.value = []
      visible.value = false
      includeResearch.value = false
      historyError.value = undefined
      select()
    },
    { flush: 'sync' }
  )

  return {
    visible,
    rows,
    current,
    draft,
    includeResearch,
    research,
    pending,
    job,
    error,
    historyError,
    show,
    open,
    select,
    submit,
    cancel,
    stopResearch
  }
})
