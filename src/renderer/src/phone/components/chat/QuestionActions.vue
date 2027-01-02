<script setup lang="ts">
/** Die Knöpfe unter der Frage eines Agenten (remote-control/431): ablehnen und antworten, danach schließen. */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed } from 'vue'
import type { GivenAnswer } from '../../composables/use-question-answer'
import { useRemoteText } from '../../composables/use-remote-text'

const props = defineProps<{
  open: boolean
  /** Welche Antwort gerade unterwegs ist. */
  underway: GivenAnswer['action'] | undefined
  /** Gerade nimmt die Karte nichts an. */
  inert: boolean
  /** Es ist etwas gewählt oder geschrieben. */
  ready: boolean
}>()
defineEmits<{ decline: []; send: []; close: [] }>()
const t = useRemoteText()
const declines = computed(() => props.underway === 'decline')
const sends = computed(() => !!props.underway && !declines.value)
/** Was gerade nichts annimmt, sieht auch so aus; was unterwegs ist, bleibt lesbar. */
const dimmed = computed(() => (props.underway ? undefined : 'disabled:opacity-40'))
</script>

<template>
  <div class="actions">
    <UButton v-if="!open" color="neutral" variant="ghost" @click="$emit('close')">{{ t.close }}</UButton>
    <template v-else>
      <UButton
        color="neutral"
        variant="ghost"
        :class="dimmed"
        :disabled="inert"
        :aria-busy="declines"
        @click="$emit('decline')"
        >{{ declines ? t.sending : t.deny }}</UButton
      >
      <UButton :class="dimmed" :disabled="inert || !ready" :aria-busy="sends" @click="$emit('send')">{{
        sends ? t.sending : t.reply
      }}</UButton>
    </template>
  </div>
</template>

<style scoped>
.actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}
</style>
