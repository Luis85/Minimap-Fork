<script setup lang="ts">
/**
 * Wie weit der Rechner mit einer neuen Session ist (remote-control/296): die eigene Nachricht, darunter jeder Schritt.
 * Scheitert einer, stehen dort der Grund und „Erneut versuchen“. Gilt für jeden Start vom Handy.
 */
import { computed, onScopeDispose, ref, watch } from 'vue'
import UButton from '@nuxt/ui/components/Button.vue'
import type { StartProblem } from '../../api/starts'
import type { ImageInput } from '../../composables/use-images'
import { usePhone } from '../../composables/use-phone'
import { useRemoteText } from '../../composables/use-remote-text'
import { startProblemText } from '../../start/start-choice'
import ChatMessage from '../chat/ChatMessage.vue'
import ScreenNotice from '../frame/ScreenNotice.vue'
import StartSteps from './StartSteps.vue'

/** Ab da dauert ein Schritt auffällig lange. */
const SLOW_MS = 30_000

const props = defineProps<{
  starting: boolean
  problem?: StartProblem | undefined
  /** Die Nachricht, solange sie nirgends sonst steht. */
  text?: string | undefined
  images?: ImageInput | undefined
  /** Über dem Eingabefeld: nur so hoch, dass dahinter noch etwas zu sehen ist. */
  docked?: boolean
}>()
defineEmits<{ retry: [] }>()
defineSlots<{
  /** Was sich zu einem gescheiterten Start noch tun lässt. */
  default?(): unknown
}>()
const t = useRemoteText()
const { starts, sessions, navigation } = usePhone()
const { progress, cancel, stopping } = starts

const why = computed(() => props.problem && startProblemText(props.problem, t.value))
/** Der Chat, den der erste Versuch schon begann (remote-control/449). */
const first = computed(() => sessions.rows.value?.find(({ id }) => id === props.problem?.chat))
/** Was mit der Nachricht mitgeht. */
const carried = computed(() => {
  const { list, files, mentions } = props.images ?? {}
  return { images: list?.length, previews: list, files: files?.map(({ name }) => name), mentions: mentions?.list }
})
/** Der Grund gehört zu einem Schritt; ein zweiter Start begann gar nicht erst. */
const failed = computed(
  () => !props.starting && !!progress.value && !!props.problem && props.problem.reason !== 'occupied'
)

const slow = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
watch(
  () => (props.starting ? progress.value?.since : undefined),
  (since) => {
    clearTimeout(timer)
    slow.value = false
    if (since === undefined) return
    timer = setTimeout(() => (slow.value = true), Math.max(0, since + SLOW_MS - performance.now()))
  },
  { immediate: true }
)
onScopeDispose(() => clearTimeout(timer))
</script>

<template>
  <section v-if="starting || failed" class="start" :class="{ docked }" :aria-label="t.startSteps.label">
    <ChatMessage v-if="starting && text" :text="text" v-bind="carried" />
    <StartSteps :failed="failed" :at="problem?.step" />
    <p v-if="slow" class="slow" role="status">{{ t.startSteps.slow }}</p>
    <UButton v-if="starting" color="neutral" variant="outline" :disabled="stopping" @click="cancel">{{
      stopping ? t.startSteps.stopping : t.cancel
    }}</UButton>
    <div v-if="failed" class="why">
      <span role="alert">{{ why }}</span>
      <UButton color="neutral" variant="outline" @click="$emit('retry')">{{ t.retry }}</UButton>
      <UButton v-if="first" color="neutral" variant="outline" @click="navigation.openSession(first)">{{
        t.tree.toOpen
      }}</UButton>
      <slot />
    </div>
  </section>
  <ScreenNotice v-else alert :text="why"><slot /></ScreenNotice>
</template>

<style scoped>
.start {
  flex: none;
  font-size: var(--text-m);
}

.docked {
  max-height: 45dvh;
  padding: 0 16px 4px;
  overflow-y: auto;
}

.slow {
  margin: 0 0 8px;
  color: var(--muted);
}

.why {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
  overflow-wrap: anywhere;
}

.why > [role='alert'] {
  flex: 1 1 12rem;
}
</style>
