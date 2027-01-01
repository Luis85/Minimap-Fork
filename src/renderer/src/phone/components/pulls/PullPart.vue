<script setup lang="ts">
/** Der Inhalt eines Reiters neben der Übersicht: Änderungen, Prüfungen oder Diskussion, davor sein Gerüst. */
import { ref, watch } from 'vue'
import type { RemotePullView } from '../../../../../shared/remote/pulls'
import type { PullTab } from '../../route'
import LoadingShape from '../ui/LoadingShape.vue'
import PullChanges from './PullChanges.vue'
import PullChecks from './PullChecks.vue'
import PullDiscussion from './PullDiscussion.vue'

const props = defineProps<{
  /** Fehlt, wenn die Zeile darüber sagt, warum hier nichts steht. */
  part: PullTab | 'loading' | undefined
  view: RemotePullView['view'] | undefined
  fix: 'ready' | 'waits' | undefined
}>()
defineEmits<{ fix: [] }>()
/** Eben stand hier noch das Gerüst: Dann blendet der Inhalt ein. */
const arrived = ref(false)
watch(
  () => props.part,
  (_now, before) => (arrived.value = before === 'loading')
)
</script>

<template>
  <LoadingShape v-if="part === 'loading'" form="rows" />
  <div v-else-if="part && view" :class="{ settles: arrived }">
    <PullChanges v-if="part === 'changes'" :files="view.files" />
    <PullChecks v-else-if="part === 'checks'" :checks="view.checks" :fix="fix" @fix="$emit('fix')" />
    <PullDiscussion v-else :comments="view.comments" />
  </div>
</template>

<style scoped>
.settles {
  animation: settle 0.35s ease-out;
}

@keyframes settle {
  from {
    opacity: 0.35;
  }
}

@media (prefers-reduced-motion: reduce) {
  .settles {
    animation: none;
  }
}
</style>
