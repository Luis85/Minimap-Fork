<script setup lang="ts">
/**
 * Bedienung eines verbundenen Terminals: Tasten und Text einfügen mit dem Recht dazu, ein ganzer Auftrag nur, wenn die
 * Eingabe von Claude frei und leer ist (`writable`). Enter und Strg+C wirken sofort und fragen vorher nach. Die Rückfrage zu
 * Enter gilt nur für den Bildschirm, auf dem getippt wurde; Strg+C meint das Laufende und gilt für den aktuellen Stand.
 */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed, ref, watch } from 'vue'
import type { RemoteView } from '../../../../../shared/remote'
import type { TerminalKey } from '../../composables/use-session'
import { useReading } from '../../composables/use-reading'
import { useRemoteText } from '../../composables/use-remote-text'
import { canType } from '../../sessions/session-dock'
import ConfirmDock from './ConfirmDock.vue'
import ComposerDock from '../composer/ComposerDock.vue'
import TerminalKeys from './TerminalKeys.vue'

const props = defineProps<{ view: RemoteView; locked: boolean }>()
const emit = defineEmits<{ press: [key: TerminalKey, sequence: number]; type: []; send: [] }>()
const draft = defineModel<string>({ required: true })
const t = useRemoteText()
const read = useReading()
function type(): void {
  emit('type')
  read()
}
const steers = computed(() => !!props.view.control && !!props.view.terminal?.interactive)
const pending = ref<{ key: TerminalKey; label: string; sequence: number }>()
watch(
  () => props.view.sequence,
  () => {
    if (pending.value?.key !== 'interrupt') pending.value = undefined
  }
)

function tap(key: TerminalKey, label: string): void {
  const { sequence } = props.view
  if (key === 'enter' || key === 'interrupt') pending.value = { key, label, sequence }
  else emit('press', key, sequence)
}
function confirm(): void {
  if (pending.value) {
    const { key, sequence } = pending.value
    emit('press', key, key === 'interrupt' ? props.view.sequence : sequence)
  }
  pending.value = undefined
}
</script>

<template>
  <ConfirmDock
    v-if="pending"
    :question="t.keyWarning"
    :action="pending.label"
    :locked="locked"
    @confirm="confirm"
    @cancel="pending = undefined"
  />
  <ComposerDock
    v-else
    v-model="draft"
    :at="view.writable ? 'terminal' : 'busy-terminal'"
    :ready="!!draft.trim()"
    :locked="locked"
    @send="$emit('send')"
  >
    <template v-if="steers" #keys><TerminalKeys :locked="locked" @tap="tap" /></template>
    <template v-if="steers" #type>
      <UButton class="type" color="neutral" variant="ghost" :disabled="locked || !canType(draft)" @click="type">
        {{ t.type }}
      </UButton>
    </template>
  </ComposerDock>
</template>

<style scoped>
.type {
  margin-right: auto;
}
</style>
