<script setup lang="ts">
/** Unter einer Idee: wohin ihr Draft-PR geht, das Anlegen, und was dabei schiefging. */
import { computed } from 'vue'
import type { IdeaPlace } from '../../../../shared/remote/publish'
import type { PublishProblem } from '../api/ideas'
import { useRemoteText } from '../composables/use-remote-text'

const props = defineProps<{
  allowed: boolean
  place: IdeaPlace | undefined
  /** Es gibt ihn schon; hier steht dann nur, ob er den letzten Stand hat. */
  exists: boolean
  running: boolean
  problem: PublishProblem | undefined
  /** Der Entwurf ist leer, der Agent schreibt gerade daran, oder der Rechner fehlt. */
  locked: boolean
}>()
defineEmits<{ publish: []; load: []; device: [] }>()
const t = useRemoteText()
const target = computed(() => {
  if (!props.place) return t.value.loading
  return `${props.place.repository} · ${props.place.isPublic ? t.value.idea.public : t.value.idea.private}`
})
const shown = computed(() => props.running || !!props.problem || !props.exists)
</script>

<template>
  <div v-if="shown" class="publish">
    <template v-if="!allowed">
      <span>{{ t.noRight }}</span>
      <button type="button" class="button" @click="$emit('device')">{{ t.toDevice }}</button>
    </template>
    <span v-else-if="running" role="status">{{ t.idea.publishing }}</span>
    <template v-else>
      <span
        ><b v-if="problem" class="problem" role="alert">{{ t.idea.problem[problem] }}</b
        ><span v-if="place || !problem">{{ target }}</span></span
      >
      <button v-if="problem && !place" type="button" class="button" @click="$emit('load')">{{ t.retry }}</button>
      <button
        v-else
        type="button"
        class="button"
        :class="{ primary: !problem }"
        :disabled="locked || !place"
        @click="$emit('publish')"
      >
        {{ problem ? t.retry : t.idea.publish }}
      </button>
    </template>
  </div>
</template>

<style scoped>
.publish {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 44px;
  padding: 8px 16px;
  color: var(--muted);
  font-size: var(--text-m);
  background: var(--sidebar);
  border-top: 1px solid var(--line);
}

.publish span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.problem {
  display: block;
  color: var(--amber);
  font-weight: 600;
}

.button {
  flex: none;
}
</style>
