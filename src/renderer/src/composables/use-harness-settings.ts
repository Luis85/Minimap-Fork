/** Je Änderung nur eine Geltung schreiben. Eine ältere Ansicht verdrängt keine neuere Wahl. */
import * as v from 'valibot'
import { computed, ref, shallowRef, watch } from 'vue'
import { stricterLimits, type RunLimits } from '../../../shared/sessions/harness-rules'
import { harnessChange, type HarnessValues } from '../../../shared/sessions/harness-settings'
import { api } from '../app/api'
import { useEnvironmentStore } from '../stores/environment'

export const limitFields = ['steps', 'timeMs', 'costUSD'] as const
type Draft = Record<keyof RunLimits, string | number>
type Scope = 'all' | 'folder' | 'patterns'
type State = 'invalid' | 'stale' | 'saved' | 'failed'

function draft(limits?: RunLimits | null): Draft {
  return { steps: limits?.steps ?? '', timeMs: limits?.timeMs ?? '', costUSD: limits?.costUSD ?? '' }
}

export function useHarnessSettings() {
  const environment = useEnvironmentStore()
  const values = shallowRef<HarnessValues>()
  const edits = ref({ all: draft(), folder: draft(), patterns: '' })
  const states = ref<Partial<Record<Scope, State>>>({})
  const busy = ref(false)
  const failed = ref(false)
  const effective = computed(() => stricterLimits(values.value?.all ?? {}, values.value?.folder ?? {}))
  let generation = 0

  async function load() {
    const current = ++generation
    values.value = undefined
    failed.value = false
    busy.value = true
    try {
      const read = await api.settings.harness()
      if (current !== generation) return
      edits.value = { all: draft(read.all), folder: draft(read.folder), patterns: read.patterns?.join('\n') ?? '' }
      states.value = {}
      values.value = read
    } catch {
      if (current === generation) failed.value = true
    } finally {
      if (current === generation) busy.value = false
    }
  }

  watch(() => environment.environment?.path, load, { immediate: true })

  async function save(scope: Scope) {
    if (!values.value || busy.value) return
    const input = edits.value[scope]
    const value =
      typeof input === 'string'
        ? input
          ? input.split('\n')
          : []
        : Object.fromEntries(Object.entries(input).filter(([, number]) => number !== ''))
    const change = v.safeParse(harnessChange, { scope, value, seen: values.value[scope] })
    if (!change.success) {
      states.value[scope] = 'invalid'
      return
    }
    const current = generation
    busy.value = true
    try {
      const result = await api.settings.saveHarness(change.output)
      if (current !== generation) return
      if ('reason' in result) {
        states.value[scope] = result.reason === 'stale' ? 'stale' : 'failed'
        return
      }
      const read = await api.settings.harness()
      if (current !== generation) return
      // Nur den gerade gespeicherten Entwurf ersetzen, damit die anderen ihren Vergleichsstand behalten.
      values.value = { ...values.value, [scope]: read[scope] }
      if (scope === 'patterns') edits.value.patterns = read.patterns?.join('\n') ?? ''
      else edits.value[scope] = draft(read[scope])
      states.value[scope] = 'saved'
    } catch {
      if (current === generation) states.value[scope] = 'failed'
    } finally {
      if (current === generation) busy.value = false
    }
  }
  return { values, edits, effective, states, busy, failed, load, save }
}
