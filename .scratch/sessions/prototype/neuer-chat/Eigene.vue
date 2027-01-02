<script setup lang="ts">
/** Eine eigene Nachricht, gesendet oder noch wartend: der Text und alles, was mitgeht. */
import { CornerDownRight, FileText, MousePointerClick, Ticket } from '@lucide/vue'
import { computed } from 'vue'
import type { texts } from './texte'
import type { Row } from './Verlauf.vue'

const props = defineProps<{ row: Extract<Row, { kind: 'own' }>; words: (typeof texts)['de'] }>()
const given = computed(() => props.row.carried)
const any = computed(() => !!given.value && !!(given.value.from || given.value.files.length || given.value.ticket || given.value.notes?.length))
</script>

<template>
  <div class="eigene">
    <p v-if="row.text">{{ row.label ?? row.text }}</p>
    <ul v-if="any && given">
      <li v-if="given.from"><CornerDownRight :size="13" aria-hidden="true" /> {{ words.from }} {{ given.from.title }}</li>
      <li v-for="file in given.files" :key="file"><FileText :size="13" aria-hidden="true" /> <span class="truncate" :title="file">{{ file }}</span></li>
      <li v-for="note in given.notes" :key="note"><MousePointerClick :size="13" aria-hidden="true" /> <span>{{ note }}</span></li>
      <li v-if="given.ticket"><Ticket :size="13" aria-hidden="true" /> {{ words.ticket }} #{{ given.ticket }}</li>
    </ul>
    <details v-if="given?.extra">
      <summary>{{ words.brief.open }}</summary>
      <p>{{ given.extra }}</p>
    </details>
    <slot />
  </div>
</template>

<style scoped>
p {
  margin: 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.eigene {
  width: fit-content;
  min-width: 0;
  max-width: 85%;
  box-sizing: border-box;
  justify-self: end;
  padding: 9px 14px;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: var(--surface);
}
ul {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}
p + :is(ul, details),
ul + details {
  margin-top: 5px;
}
ul,
details {
  color: var(--muted);
  font-size: var(--text-s);
}
li {
  display: inline-flex;
  min-width: 0;
  max-width: 100%;
  align-items: center;
  gap: 5px;
  overflow-wrap: anywhere;
}
li svg {
  flex: none;
}
summary {
  min-height: 24px;
  line-height: 24px;
  cursor: pointer;
}
.touch summary {
  min-height: 44px;
  margin-block: -10px;
  line-height: 44px;
}
.touch .eigene {
  font-size: 16px;
  line-height: 1.5;
}
.wartet {
  border-style: dashed;
}
</style>
