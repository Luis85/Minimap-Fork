<script setup lang="ts">
/** Vor „PR erstellen“: was hineinkommt und wohin. Erst die Bestätigung legt an; geht es nicht, steht hier der Grund. */
import { computed } from 'vue'
import type { ChatWork } from '../../composables/use-work'
import { useRemoteText } from '../../composables/use-remote-text'
import { useTapGuard } from '../../composables/use-tap-guard'
import ScreenBar from '../frame/ScreenBar.vue'

const props = defineProps<{ work: ChatWork; locked: boolean }>()
const t = useRemoteText()
const waiting = useTapGuard()
const reasons = computed(() => ({ ...t.value.idea.problem, ...t.value.work.problem }))
const problem = computed(() => props.work.refusal ?? props.work.failed)
/** Alles, dem der Nutzer zustimmt; vorher lässt sich nichts bestätigen. */
const agreed = computed(() => {
  const { shown, place, refusal } = props.work
  if (!shown || !place || refusal) return undefined
  const { idea, work } = t.value
  return {
    title: shown.title,
    target: `${place.repository} · ${place.isPublic ? idea.public : idea.private}`,
    count: work.files(shown.total),
    files: shown.files,
    more: shown.total - shown.files.length
  }
})
const reading = computed(() => !agreed.value && !problem.value)
/** Lässt sich hier nichts anlegen, bis der Chat selbst anders ist, hilft auch kein neuer Versuch. */
const retries = computed(() => !!props.work.failed && !props.work.refusal)
const next = computed(() => {
  const { create, load } = props.work
  return { word: retries.value ? t.value.retry : t.value.idea.publish, run: agreed.value ? create : load }
})
</script>

<template>
  <ScreenBar class="work" role="group" :aria-label="t.work.create">
    <span v-if="work.sending" role="status">{{ t.idea.publishing }}</span>
    <template v-else>
      <b v-if="problem" class="problem" role="alert">{{ reasons[problem] }}</b>
      <span v-if="reading" role="status">{{ t.loading }}</span>
      <div v-if="agreed" class="content">
        <b class="title">{{ agreed.title }}</b>
        <span>{{ agreed.target }}</span>
        <span>{{ agreed.count }}</span>
        <ul tabindex="0" :aria-label="agreed.count">
          <li v-for="file in agreed.files" :key="file">{{ file }}</li>
          <li v-if="agreed.more">{{ t.work.more(agreed.more) }}</li>
        </ul>
      </div>
      <div class="actions">
        <button type="button" class="button" @click="work.toggle(false)">
          {{ work.refusal ? t.close : t.cancel }}
        </button>
        <button
          v-if="!work.refusal"
          type="button"
          class="button primary"
          :disabled="locked || waiting || (!agreed && !retries)"
          @click="next.run"
        >
          {{ next.word }}
        </button>
      </div>
    </template>
  </ScreenBar>
</template>

<style scoped>
.content {
  display: flex;
  flex: 1 1 100%;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  overflow-wrap: anywhere;
}

.title {
  color: var(--text);
}

.content ul {
  max-height: 24vh;
  margin: 6px 0 0;
  padding: 0;
  overflow-y: auto;
  color: var(--text);
  list-style: none;
}

.content li {
  padding-block: 3px;
}

.actions {
  display: flex;
  flex: 1 1 100%;
  gap: 8px;
  justify-content: flex-end;
}
</style>
