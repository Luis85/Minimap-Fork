/** Je Änderung nur eine Geltung schreiben. Eine ältere Ansicht verdrängt keine neuere Wahl. */
import * as v from 'valibot'
import { computed, ref, shallowRef, watch } from 'vue'
import { stricterLimits, type RunLimits } from '../../../shared/sessions/harness-rules'
import { harnessChange, type HarnessValues } from '../../../shared/sessions/harness-settings'
import { api } from '../app/api'
import { useEnvironmentStore } from '../stores/environment'
import { useSettingsStore } from '../stores/settings'

export type Draft = Record<keyof RunLimits, string | number>
type Scope = 'all' | 'folder' | 'patterns'
type State = 'invalid' | 'stale' | 'saved' | 'failed'

function draft(limits?: RunLimits | null): Draft {
  return { steps: limits?.steps ?? '', timeMs: limits?.timeMs ?? '', costUSD: limits?.costUSD ?? '' }
}

function draftValue(input: Draft | string) {
  if (typeof input === 'string') return input ? input.split('\n') : []
  return Object.fromEntries(Object.entries(input).filter(([, number]) => number !== ''))
}

export function useHarnessSettings() {
  const environment = useEnvironmentStore()
  const settings = useSettingsStore()
  const values = shallowRef<HarnessValues>()
  const edits = ref({ all: draft(), folder: draft(), patterns: '' })
  const states = ref<Partial<Record<Scope, State>>>({})
  const busy = ref(false)
  const failed = ref<Scope | 'initial'>()
  const effective = computed(() => stricterLimits(values.value?.all ?? {}, values.value?.folder ?? {}))
  // Nur der Stand, aus dem ein Entwurf entstanden ist, darf dessen Überschreiben erlauben.
  let seen: HarnessValues | undefined
  let generation = 0

  function accept(read: HarnessValues, scope?: Scope) {
    values.value = read
    if (!scope || !seen) {
      seen = read
      edits.value = { all: draft(read.all), folder: draft(read.folder), patterns: read.patterns?.join('\n') ?? '' }
      states.value = {}
      return
    }
    seen = { ...seen, [scope]: read[scope] }
    if (scope === 'patterns') edits.value.patterns = read.patterns?.join('\n') ?? ''
    else edits.value[scope] = draft(read[scope])
    if (failed.value === scope) failed.value = undefined
    delete states.value[scope]
  }

  async function load(scope?: Scope) {
    const current = ++generation
    if (!scope) values.value = undefined
    failed.value = undefined
    busy.value = true
    try {
      const read = await api.settings.harness()
      if (current === generation) accept(read, scope)
    } catch {
      if (current === generation) failed.value = scope ?? 'initial'
    } finally {
      if (current === generation) busy.value = false
    }
  }

  watch(
    () => environment.environment?.path,
    () => load(),
    { immediate: true }
  )

  async function save(scope: Scope) {
    if (!seen || busy.value) return
    const value = draftValue(edits.value[scope])
    const change = v.safeParse(harnessChange, { scope, value, seen: seen[scope] })
    if (!change.success) {
      states.value[scope] = 'invalid'
      return
    }
    const current = generation
    busy.value = true
    try {
      const result = await settings.saveHarness(change.output)
      if (current !== generation) return
      if ('reason' in result) {
        states.value[scope] = result.reason === 'stale' ? 'stale' : 'failed'
        return
      }
      const read = await api.settings.harness()
      if (current !== generation) return
      accept(read, scope)
      states.value[scope] = 'saved'
    } catch {
      if (current === generation) states.value[scope] = 'failed'
    } finally {
      if (current === generation) busy.value = false
    }
  }
  return { values, edits, effective, states, busy, failed, load, save }
}
