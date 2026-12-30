<script setup lang="ts">
/** Unter einer Idee: wohin ihr Draft-PR geht, das Anlegen, und was dabei schiefging. */
import UButton from '@nuxt/ui/components/Button.vue'
import { computed } from 'vue'
import type { IdeaPlace } from '../../../../../shared/remote/publish'
import type { PublishProblem } from '../../api/ideas'
import { useRemoteText } from '../../composables/use-remote-text'
import ScreenBar from '../frame/ScreenBar.vue'

const props = defineProps<{
  allowed: boolean
  place: IdeaPlace | undefined
  /** Es gibt ihn schon; hier steht dann nur, ob er den letzten Stand hat. */
  exists: boolean
  running: boolean
  problem: PublishProblem | undefined
  /** Der Entwurf ist leer, der Agent schreibt gerade daran, oder der Rechner fehlt. */
  locked: boolean
  /** Der nächste Schritt; steht schon eine Nachricht da, ist es das Senden. */
  main: boolean
}>()
const emit = defineEmits<{ publish: []; load: []; device: [] }>()
const t = useRemoteText()
const target = computed(() => {
  if (!props.place) return t.value.loading
  return `${props.place.repository} · ${props.place.isPublic ? t.value.idea.public : t.value.idea.private}`
})
/** Ohne Ziel bleibt nach einem Fehler nur, noch einmal zu lesen, wohin er ginge. */
const lost = computed(() => !!props.problem && !props.place)
const action = computed(() => {
  const quiet = { color: 'neutral', variant: 'outline' } as const
  if (lost.value) return { word: t.value.retry, look: quiet, disabled: false, run: () => emit('load') }
  return {
    word: props.problem ? t.value.retry : t.value.idea.publish,
    look: props.main && !props.problem ? ({ color: 'primary', variant: 'solid' } as const) : quiet,
    disabled: props.locked || !props.place,
    run: () => emit('publish')
  }
})
const shown = computed(() => props.running || !!props.problem || !props.exists)
</script>

<template>
  <ScreenBar v-if="shown" class="publish">
    <template v-if="!allowed">
      <span>{{ t.noRight }}</span>
      <UButton color="neutral" variant="outline" @click="$emit('device')">{{ t.toDevice }}</UButton>
    </template>
    <span v-else-if="running" role="status">{{ t.idea.publishing }}</span>
    <template v-else>
      <span
        ><b v-if="problem" class="problem" role="alert">{{ t.idea.problem[problem] }}</b
        ><span v-if="!lost">{{ target }}</span></span
      >
      <UButton v-bind="action.look" :disabled="action.disabled" @click="action.run">
        {{ action.word }}
      </UButton>
    </template>
  </ScreenBar>
</template>

<style scoped>
.problem {
  display: block;
}
</style>
