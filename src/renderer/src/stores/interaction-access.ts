import { defineStore } from 'pinia'
import * as v from 'valibot'
import { computed, ref, shallowRef } from 'vue'
import type { InteractionAccessState } from '../../../shared/contract/interaction-access'
import type { ActivationChoice } from '../../../shared/interactions/activation'
import type { NativeCapabilities } from '../../../shared/sessions/native-provider'
import { providerId } from '../../../shared/sessions/native-values'
import { api } from '../app/api'
import { reportError } from '../errors/report-error'
import { accessStatusOf } from '../interactions/access-status'

const claude = v.parse(providerId, 'claude')

/**
 * Die Aktivierung der Entscheidungen für die Umgebung dieses Fensters (agent-driven-interactions/10): Stand aus
 * dem Hauptprozess, neu gelesen bei `interaction-access.changed`, dazu die Fähigkeit `interactions` der CLI.
 * Ohne bereite CLI nimmt kein Lauf den Server an: dann nicht unterstützt.
 */
export const useInteractionAccessStore = defineStore('interaction-access', () => {
  const state = shallowRef<InteractionAccessState>()
  const support = ref<NativeCapabilities['features']['interactions']>()
  const unsaved = ref(false)
  const status = computed(() => state.value && accessStatusOf(state.value, support.value, unsaved.value))

  async function load(): Promise<void> {
    try {
      const read = await api.interactionAccess.state()
      state.value = 'reason' in read ? undefined : read
    } catch (error) {
      reportError('Aktivierung der Entscheidungen lesen', error)
    }
  }

  async function loadSupport(): Promise<void> {
    try {
      const read = await api.native.capabilities(claude)
      support.value = 'value' in read ? read.value.features.interactions : 'unsupported'
    } catch (error) {
      reportError('Fähigkeiten von Claude lesen', error)
    }
  }

  /** Liest Stand und Fähigkeit und folgt Änderungen, bis die Rückgabe aufgerufen wird. */
  function follow(): () => void {
    const stop = api.interactionAccess.onChanged(() => void load())
    void load()
    void loadSupport()
    return stop
  }

  /** Setzt die Wahl der Umgebung; scheitert das Speichern, steht „Nicht gespeichert“. */
  async function choose(choice: ActivationChoice): Promise<void> {
    try {
      const result = await api.interactionAccess.choose({ choice })
      unsaved.value = 'reason' in result && result.reason === 'unsaved'
      if (!('reason' in result)) state.value = result
    } catch (error) {
      unsaved.value = true
      reportError('Aktivierung der Entscheidungen setzen', error)
    }
  }

  return { state, status, follow, choose }
})
