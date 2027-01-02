<script setup lang="ts">
/** Erst ein Klick setzt den maskierten Text eines einzelnen Aufrufs ins Dokument. */
import { computed, ref } from 'vue'
import { useMessages } from '../../composables/use-i18n'
import type { visibleDetails } from '../../costs/tool-analysis'

defineProps<{ rows: ReturnType<typeof visibleDetails> }>()
const expanded = ref<string>()

function toggle(key: string) {
  expanded.value = expanded.value === key ? undefined : key
}
const t = useMessages()
const words = computed(() => t.value.costs.details)
</script>

<template>
  <ul class="calls">
    <li v-for="{ call, key, time, session } in rows" :key="key">
      <button type="button" class="call" :aria-expanded="expanded === key" @click="toggle(key)">
        <span aria-hidden="true">{{ expanded === key ? '▾' : '▸' }}</span>
        <strong>{{ call.name }}</strong>
        <span>{{ words.status[call.status] }}</span>
        <span>{{ time }}</span>
        <span class="session">{{ session }}</span>
      </button>
      <dl v-if="expanded === key">
        <dt>{{ words.input }}</dt>
        <dd><pre>{{ call.input ?? words.missing }}</pre></dd>
        <template v-if="call.catalog"
          ><dt>{{ words.hits(call.catalog.total) }}</dt>
          <dd><pre>{{ call.catalog.hits.join(', ') }}</pre></dd></template
        >
        <dt>{{ words.result }}</dt>
        <dd><pre>{{ call.result ?? words.missing }}</pre></dd>
      </dl>
    </li>
  </ul>
</template>

<style scoped>
.calls {
  list-style: none;
  margin: 12px 0 0;
  padding: 0;
  max-height: 26rem;
  overflow: auto;
  border: 1px solid var(--line);
  border-radius: var(--radius-m);
}
.call {
  display: flex;
  width: 100%;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 12px;
  padding: 9px 12px;
  border: 0;
  border-bottom: 1px solid var(--line);
  background: var(--inset);
  color: var(--muted);
  font-size: var(--text-s);
  text-align: left;
  overflow-wrap: anywhere;
  cursor: pointer;
}
.call:hover,
.call[aria-expanded='true'] {
  background: var(--hover);
}
strong {
  color: var(--text);
  margin-right: auto;
}
.session {
  flex-basis: 100%;
}
dl {
  margin: 0;
  padding: 10px 12px;
  font-size: var(--text-s);
  color: var(--muted);
}
dd {
  margin: 4px 0 10px;
}
pre {
  margin: 0;
  color: var(--text);
  font-family: var(--mono);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  user-select: text;
}
</style>
