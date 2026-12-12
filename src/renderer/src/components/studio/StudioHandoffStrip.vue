<script setup lang="ts">
/**
 * Die Zeile über der Liste zum letzten Auftrag des Prototyps (design-studio/17,
 * Q10, N5, Clickdummy C07, C12): ID, Zustand als Wort und was jetzt geht.
 * „Wartet“ hervorgehoben mit „Zurückhalten“; „Zurückgehalten“ mit „Verwerfen“
 * und „Senden“; an einer beendeten Session „Verwerfen“ und „Fortsetzen und senden“.
 */
import { computed } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import type { StripAction } from '../../studio/handoffs'
import { useStudioHandoffsStore } from '../../stores/studio-handoffs'

const store = useStudioHandoffsStore()
const t = useMessages()

const words = computed(() => t.value.studio.handoff)
const strip = computed(() => store.strip)
const word = computed(() => {
  const now = strip.value?.word
  if (!now) return ''
  return now === 'ended' ? words.value.ended : words.value.state[now]
})
const labels = computed<Record<StripAction, string>>(() => ({
  hold: words.value.hold,
  discard: words.value.discard,
  deliver: words.value.send,
  resume: words.value.resumeAndSend
}))

function run(action: StripAction, id: string): void {
  if (action === 'hold') void store.hold(id)
  else if (action === 'discard') void store.discard(id)
  else if (action === 'deliver') void store.deliver(id)
  else void store.resumeAndSend(id)
}
</script>

<template>
  <div v-if="strip" class="handoff-strip" data-handoff-strip>
    <span class="mono">{{ strip.id }}</span>
    <span class="word" :class="{ strong: strip.strong }" data-handoff-state>{{ word }}</span>
    <span class="grow" />
    <button
      v-for="action in strip.actions"
      :key="action"
      type="button"
      class="button"
      :disabled="store.pending"
      :data-handoff-action="action"
      @click="run(action, strip.id)"
    >
      {{ labels[action] }}
    </button>
  </div>
</template>

<style scoped>
.handoff-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
  padding: 6px 10px;
  font-size: var(--text-s);
  border-bottom: 1px solid var(--line);
}

.mono {
  color: var(--muted);
  font-family: var(--mono);
}

.word {
  color: var(--muted);
}

.word.strong {
  color: var(--text);
  font-weight: 600;
}

.grow {
  flex: 1;
}
</style>
