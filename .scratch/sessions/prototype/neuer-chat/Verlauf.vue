<script setup lang="ts">
/**
 * Der eine Verlauf für Rechner und Handy (composer/06): deine Nachrichten rechts, Antworten links, die Arbeit dazwischen in einer
 * Zeile. Form und Worte sind überall gleich; das Gerät ändert nur Zielgrößen und ob Aktionen immer oder erst unter der Maus da sind.
 */
import { Copy, CornerDownRight, FileText, GitFork, Quote, Ticket } from '@lucide/vue'
import { computed, ref } from 'vue'
import type { DraftEntry } from './entwuerfe'
import type { texts } from './texte'

export type Carried = Pick<DraftEntry, 'from' | 'files' | 'ticket'> & { items?: string[]; extra?: string }
export type Row =
  | { kind: 'own'; text: string; carried?: Carried | undefined }
  | { kind: 'answer'; text: string }
  | { kind: 'work'; steps: { text: string; state: 'done' | 'running' | 'failed' }[] }
  | { kind: 'wake'; text?: string }
const props = defineProps<{ rows: Row[]; words: (typeof texts)['de']; touch: boolean; /** Der Agent arbeitet noch. */ running: boolean }>()
const emit = defineEmits<{ quote: [text: string]; fork: [text: string] }>()
const last = computed(() => props.rows.findLastIndex(({ kind }) => kind === 'answer'))
function summary({ steps }: Extract<Row, { kind: 'work' }>): string {
  const count = (state: string) => steps.filter((one) => one.state === state).length
  const { work } = props.words
  return [count('done') && work.done(count('done')), count('failed') && work.failed(count('failed')), count('running') && work.running(count('running'))].filter(Boolean).join(' · ')
}
const said = ref('')
async function copy(text: string): Promise<void> {
  said.value = ''
  await navigator.clipboard?.writeText(text).catch(() => undefined)
  said.value = props.words.copied
}
const keep = ({ carried }: Extract<Row, { kind: 'own' }>) => !!carried && !!(carried.from || carried.files.length || carried.ticket)
</script>

<template>
  <div class="verlauf-zeilen" :class="{ touch }" role="log">
    <p class="visually-hidden" role="status">{{ said }}</p>
    <template v-for="(row, index) in rows" :key="index">
      <div v-if="row.kind === 'own'" class="eigene">
        <p v-if="row.text">{{ row.text }}</p>
        <ul v-if="keep(row)">
          <li v-if="row.carried?.from"><CornerDownRight :size="13" aria-hidden="true" /> {{ words.from }} {{ row.carried.from.title }}</li>
          <li v-for="file in row.carried?.files" :key="file"><FileText :size="13" aria-hidden="true" /> <span class="truncate" :title="file">{{ file }}</span></li>
          <li v-if="row.carried?.ticket"><Ticket :size="13" aria-hidden="true" /> {{ words.ticket }} #{{ row.carried.ticket }}</li>
        </ul>
        <details v-if="row.carried?.extra">
          <summary>{{ words.brief.open }}</summary>
          <p>{{ row.carried.extra }}</p>
        </details>
      </div>
      <p v-else-if="row.kind === 'wake'" class="leise">{{ row.text ?? words.work.woken }}</p>
      <details v-else-if="row.kind === 'work'" class="arbeit">
        <summary>{{ summary(row) }}</summary>
        <ul>
          <li v-for="step in row.steps" :key="step.text"><code>{{ step.text }}</code> {{ words.work.state[step.state] }}</li>
        </ul>
      </details>
      <article v-else class="antwort" :class="{ letzte: index === last }">
        <p>{{ row.text }}</p>
        <div class="taten">
          <button type="button" class="icon-button" :aria-label="words.copy" :title="words.copy" @click="copy(row.text)"><Copy aria-hidden="true" /></button>
          <button type="button" class="icon-button" :aria-label="words.quote" :title="words.quote" @click="emit('quote', row.text)"><Quote aria-hidden="true" /></button>
          <!-- Übergeben wird immer das Ende des Chats; darum steht der Weg nur an der letzten Antwort. -->
          <button v-if="index === last" type="button" class="icon-button" :aria-label="words.fork" :title="words.fork" @click="emit('fork', row.text)"><GitFork aria-hidden="true" /></button>
        </div>
      </article>
    </template>
    <p v-if="running" class="leise laeuft"><span class="status-dot status-running" aria-hidden="true"></span> {{ words.work.now }}</p>
  </div>
</template>

<style scoped>
.verlauf-zeilen {
  display: grid;
  gap: 12px;
}
.verlauf-zeilen > * {
  min-width: 0;
}
p {
  margin: 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.eigene {
  width: fit-content;
  max-width: 85%;
  box-sizing: border-box;
  justify-self: end;
  padding: 9px 14px;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: var(--surface);
}
.touch :is(.eigene, .antwort) {
  font-size: 16px;
  line-height: 1.5;
}
ul {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.eigene :is(ul, details) {
  margin-top: 5px;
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
summary {
  min-height: 24px;
  line-height: 24px;
  cursor: pointer;
}
.touch summary {
  min-height: 44px;
  line-height: 44px;
}
.touch .eigene summary {
  margin-block: -10px;
}
.arbeit,
.leise {
  color: var(--muted);
  font-size: var(--text-m);
}
.arbeit ul {
  display: grid;
  gap: 3px;
  padding: 5px 0 0 16px;
  font-size: var(--text-s);
}
.laeuft {
  display: flex;
  align-items: center;
  gap: 7px;
}
.taten {
  display: flex;
  gap: 2px;
  margin: 2px 0 0 -6px;
}
.taten .icon-button {
  width: 28px;
  height: 28px;
  min-height: 0;
  color: var(--muted);
}
.taten svg {
  width: 15px;
  height: 15px;
}
/* Mit der Maus reicht es, wenn die neueste Antwort ihre Knöpfe zeigt; am Handy gibt es kein Darüberfahren. */
.antwort:not(.letzte) .taten {
  opacity: 0;
}
.antwort:is(:hover, :focus-within) .taten,
.touch .antwort .taten {
  opacity: 1;
}
.touch .taten {
  margin-left: -13px;
}
.touch .taten .icon-button {
  width: 44px;
  height: 44px;
}
.touch .taten svg {
  width: 18px;
  height: 18px;
}
</style>
