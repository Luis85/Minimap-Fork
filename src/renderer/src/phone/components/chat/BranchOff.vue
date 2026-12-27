<script setup lang="ts">
/** Der Knopf an einer fertigen Antwort: Ab hier geht die nächste Nachricht einen eigenen Weg. */
import UButton from '@nuxt/ui/components/Button.vue'
import { Split } from '@lucide/vue'
import { gistOfText } from '../../../../../shared/remote/gist'
import type { Spot } from '../../composables/use-branches'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{
  /** Der Auftrag, zu dem die Antwort gehört; ohne ihn lässt sich hier nichts abzweigen. */
  turn: string | undefined
  text: string
  /** Die gewählte Stelle. */
  chosen: string | undefined
}>()
const emit = defineEmits<{ pick: [spot: Spot] }>()
const t = useRemoteText()
function pick(): void {
  if (props.turn !== undefined) emit('pick', { turn: props.turn, text: gistOfText(props.text) ?? '' })
}
</script>

<template>
  <UButton
    v-if="turn !== undefined"
    class="min-w-11 justify-center px-2 text-xs text-muted aria-pressed:text-primary"
    :icon="Split"
    color="neutral"
    variant="ghost"
    :ui="{ leadingIcon: 'size-4' }"
    :aria-label="t.branchHere"
    :aria-pressed="chosen === turn"
    @click="pick"
    ><span class="word">{{ t.branchOff }}</span></UButton
  >
</template>
