import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import type { ResearchDraft, ResearchNote, ResearchResult } from '../../../shared/contract/research-pool'
import { api } from '../app/api'
import { useEnvironmentStore } from './environment'

type Refusal = Exclude<ResearchResult, { notes: ResearchNote[] }>

function failed(): Refusal {
  return { reason: 'failed' }
}

export const useResearchPoolStore = defineStore('research-pool', () => {
  const env = useEnvironmentStore()
  const path = computed(() => env.environment?.path)
  const visible = ref(false)
  const notes = shallowRef<ResearchNote[]>([])
  const error = ref<Refusal['reason']>()
  const pending = ref(false)
  const selected = shallowRef<ResearchNote>()
  const draft = ref<ResearchDraft>()
  const canSave = computed(() => Boolean(!pending.value && draft.value?.source.trim() && draft.value.text.trim()))
  const filter = ref<'all' | 'unassigned'>('all')
  let turn = 0

  function reset(): void {
    ++turn
    filter.value = 'all'
    notes.value = []
    error.value = undefined
    draft.value = undefined
    selected.value = undefined
    pending.value = false
  }

  async function show(): Promise<void> {
    visible.value = true
    if (draft.value) return
    reset()
    const environment = path.value
    if (!environment) {
      error.value = 'unavailable'
      return
    }
    const request = turn
    pending.value = true
    const result = await api.researchPool.list({ environment }).catch(failed)
    if (request !== turn) return
    pending.value = false
    if ('reason' in result) error.value = result.reason
    else notes.value = result.notes
  }

  function close(): void {
    visible.value = false
    reset()
  }

  watch(
    path,
    () => {
      if (visible.value) {
        draft.value = undefined
        void show()
      } else reset()
    },
    { flush: 'sync' }
  )

  async function save(): Promise<void> {
    const environment = path.value
    if (!environment || !draft.value || !canSave.value) return
    const request = turn
    pending.value = true
    error.value = undefined
    const result = await api.researchPool.create({ environment, ...draft.value }).catch(failed)
    if (request !== turn) return
    pending.value = false
    if ('reason' in result) {
      error.value = result.reason
      return
    }
    draft.value = undefined
    notes.value = result.notes
    selected.value = result.notes[0]
  }

  return { visible, notes, error, pending, selected, draft, filter, canSave, show, close, save }
})
