import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import type { PersonaFailure, PersonaItem, PersonaProfile } from '../../../shared/contract/personas'
import { api } from '../app/api'
import { useEnvironmentStore } from './environment'

function failed(): PersonaFailure {
  return { reason: 'failed' }
}

export const usePersonasStore = defineStore('personas', () => {
  const env = useEnvironmentStore()
  const path = computed(() => env.environment?.path)
  const items = shallowRef<PersonaItem[]>([])
  const problems = shallowRef<string[]>([])
  const selected = shallowRef<PersonaItem>()
  const draft = ref<PersonaProfile>()
  const error = ref<PersonaFailure['reason']>()
  const pending = ref(false)
  const canSave = computed(
    () => !!draft.value && !pending.value && Object.values(draft.value).every((value) => value.trim())
  )
  let turn = 0

  function clear(): void {
    turn++
    items.value = []
    problems.value = []
    selected.value = undefined
    draft.value = undefined
    pending.value = false
    error.value = undefined
  }
  watch(path, clear, { flush: 'sync' })

  async function load(): Promise<void> {
    if (draft.value) return
    clear()
    const environment = path.value
    if (!environment) {
      error.value = 'unavailable'
      return
    }
    const request = turn
    pending.value = true
    const result = await api.personas.list({ environment }).catch(failed)
    if (turn !== request) return
    pending.value = false
    if ('reason' in result) error.value = result.reason
    else {
      items.value = result.items
      problems.value = result.problems
    }
  }
  function edit(): void {
    error.value = undefined
    draft.value = selected.value
      ? { ...selected.value.profile }
      : { id: crypto.randomUUID(), name: '', role: '', goal: '', conditions: '' }
  }
  function cancel(): void {
    if (pending.value) return
    draft.value = undefined
    if (error.value) void load()
  }
  async function save(): Promise<void> {
    const environment = path.value
    if (!environment || !draft.value || !canSave.value) return
    const request = ++turn
    pending.value = true
    error.value = undefined
    const result = await api.personas
      .save({ environment, profile: { ...draft.value }, version: selected.value?.version ?? null })
      .catch(failed)
    if (turn !== request) return
    pending.value = false
    if ('reason' in result) {
      error.value = result.reason
      return
    }
    items.value = [result, ...items.value.filter((item) => item.profile.id !== result.profile.id)]
    selected.value = result
    draft.value = undefined
  }
  return { items, problems, selected, draft, error, pending, canSave, load, edit, cancel, save }
})
