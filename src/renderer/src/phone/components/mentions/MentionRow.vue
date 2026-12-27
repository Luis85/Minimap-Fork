<script setup lang="ts">
/** Ein Treffer im Suchblatt (remote-control/246): Art, Titel und woran man gleich benannte unterscheidet. Ein Tipp wählt ihn oder nimmt ihn zurück. */
import { Check } from '@lucide/vue'
import { computed } from 'vue'
import type { RemoteHit } from '../../../../../shared/remote/mentions'
import MarkedText from '../../../components/search/MarkedText.vue'
import { sessionStatusWord } from '../../../sessions/status'
import { useRemoteText } from '../../composables/use-remote-text'
import MentionIcon from './MentionIcon.vue'

const props = defineProps<{ hit: RemoteHit; chosen: boolean; disabled: boolean }>()
defineEmits<{ toggle: [] }>()
const t = useRemoteText()
const about = computed(() => {
  const { kind, context, status } = props.hit
  const words = t.value.mentions
  const state = status === 'closed' ? words.closed : status && sessionStatusWord(status)
  return [(kind === 'feature' || kind === 'epic') && words.kinds[kind], context, state].filter(Boolean).join(' · ')
})
</script>

<template>
  <button type="button" class="hit" :aria-pressed="chosen" :disabled="disabled" @click="$emit('toggle')">
    <MentionIcon :kind="hit.kind" />
    <span class="text">
      <span class="title"
        ><template v-if="hit.number"><MarkedText :parts="[hit.number]" />{{ ' ' }}</template
        ><MarkedText :parts="hit.parts"
      /></span>
      <small v-if="about">{{ about }}</small>
    </span>
    <Check v-if="chosen" class="check" aria-hidden="true" />
  </button>
</template>

<style scoped>
.hit {
  display: flex;
  gap: 12px;
  align-items: center;
  width: 100%;
  min-height: 52px;
  padding: 6px 16px;
  color: var(--text);
  font: inherit;
  font-size: 15px;
  text-align: left;
  background: none;
  border: 0;
  cursor: pointer;
}

.hit:is(:hover, :active):not(:disabled) {
  background: var(--hover);
}

.hit:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.hit:disabled {
  color: var(--muted);
  cursor: default;
}

svg {
  flex: none;
  width: 18px;
  height: 18px;
  color: var(--muted);
}

.check {
  color: var(--accent);
}

.text {
  display: grid;
  flex: 1;
  min-width: 0;
}

.title {
  overflow-wrap: anywhere;
}

small {
  color: var(--muted);
  font-size: var(--text-s);
  overflow-wrap: anywhere;
}
</style>
