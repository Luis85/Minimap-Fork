<script setup lang="ts">
/**
 * Die Aktivierung der Entscheidungen in der Gruppe „Dieser Ordner“ der Einstellungen (agent-driven-interactions/10,
 * Q75, Q92): Wie für alle Ordner, Ein oder Aus, mit dem Zustand als Wort. Gesperrt, wenn dieser Build keinen Lauf
 * vorbereitet oder die CLI den Server nicht annimmt (Fähigkeit `interactions` von `native.capabilities`). Die Wahl
 * gilt ab dem nächsten Lauf und ändert keine Konfiguration von Claude. Ein Beitrag zu `folderSettings`.
 */
import * as v from 'valibot'
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import type { InteractionAccessState } from '../../../../shared/contract/interaction-access'
import { ACTIVATION_CHOICES, type ActivationChoice } from '../../../../shared/interactions/activation'
import type { NativeCapabilities } from '../../../../shared/sessions/native-provider'
import { providerId } from '../../../../shared/sessions/native-values'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { reportError } from '../../errors/report-error'
import { accessStatusOf } from '../../interactions/access-status'

const t = useMessages()
const claude = v.parse(providerId, 'claude')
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

/** Ohne bereite CLI nimmt kein Lauf den Server an: dann nicht unterstützt. */
async function loadSupport(): Promise<void> {
  try {
    const read = await api.native.capabilities(claude)
    support.value = 'value' in read ? read.value.features.interactions : 'unsupported'
  } catch (error) {
    reportError('Fähigkeiten von Claude lesen', error)
  }
}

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

const label = (choice: ActivationChoice, globalDefault: boolean): string =>
  choice === 'default'
    ? t.value.interactionAccess.choice.default(globalDefault)
    : t.value.interactionAccess.choice[choice]

let stop: (() => void) | undefined
onMounted(() => {
  stop = api.interactionAccess.onChanged(() => void load())
  void load()
  void loadSupport()
})
onBeforeUnmount(() => stop?.())
</script>

<template>
  <li v-if="state && status" class="settings-line" data-setting="interactions">
    <label
      >{{ t.interactionAccess.folder }}
      <select
        name="interactions-folder"
        :value="state.choice"
        :disabled="status.disabled"
        @change="choose(($event.target as HTMLSelectElement).value as ActivationChoice)"
      >
        <option v-for="choice in ACTIVATION_CHOICES" :key="choice" :value="choice">
          {{ label(choice, state.globalDefault) }}
        </option>
      </select>
    </label>
    <span role="status" :data-state="status.word">{{ t.interactionAccess.state[status.word] }}</span>
  </li>
</template>
