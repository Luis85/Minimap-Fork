<script setup lang="ts">
/**
 * Der eine Verlauf für Rechner und Handy (composer/06): deine Nachrichten rechts, Antworten links, die Arbeit dazwischen in einer
 * Zeile. Form und Worte sind überall gleich; das Gerät ändert nur Zielgrößen und ob Aktionen immer oder erst unter der Maus da sind.
 */
import { CircleQuestionMark, Copy, CornerDownRight, FileText, GitFork, MousePointerClick, Quote, TextCursorInput, ThumbsDown, ThumbsUp, Ticket } from '@lucide/vue'
import { computed, ref } from 'vue'
import { remoteText } from '@src/shared/i18n/remote'
import { currentLanguage } from '@src/renderer/src/composables/use-i18n'
import type { DraftEntry } from './entwuerfe'
import Entscheidung from './Entscheidung.vue'
import Prototyp from './Prototyp.vue'
import type { Decision, Prototype } from './teile'
import type { texts } from './texte'

export type Carried = Pick<DraftEntry, 'from' | 'files' | 'ticket'> & { items?: string[]; notes?: string[]; extra?: string }
export type Row =
  | { kind: 'own'; text: string; carried?: Carried | undefined }
  | { kind: 'answer'; text: string }
  | { kind: 'work'; steps: { text: string; state: 'done' | 'running' | 'failed' }[] }
  | { kind: 'wake'; text?: string }
  | Decision
  | Prototype
const props = defineProps<{ rows: Row[]; words: (typeof texts)['de']; touch: boolean; /** Der Agent arbeitet noch. */ running: boolean; /** Was auf das Ende des Laufs wartet. */ waits?: readonly Extract<Row, { kind: 'own' }>[]; /** Ab welcher Zeile die nächste Nachricht abzweigt. */ spot?: number | undefined; /** Der Agent wartet auf eine Entscheidung; dann steht die an, kein Urteil. */ asks?: boolean; /** Die Nachricht ist noch unterwegs. */ pending?: boolean }>()
const emit = defineEmits<{ quote: [text: string]; branch: [index: number]; judge: [text: string]; steer: [index: number]; withdraw: [index: number]; reuse: [text: string]; choose: [id: string, option: string]; answer: [id: string]; intent: [id: string, kind: 'own' | 'ask']; decline: [id: string]; view: [id: string]; accept: [id: string] }>()
const last = computed(() => props.rows.findLastIndex(({ kind }) => kind === 'answer'))
function summary({ steps }: Extract<Row, { kind: 'work' }>): string {
  const count = (state: string) => steps.filter((one) => one.state === state).length
  const { work } = props.words
  return [count('done') && work.done(count('done')), count('failed') && work.failed(count('failed')), count('running') && work.running(count('running'))].filter(Boolean).join(' · ')
}
/** Bewerten lässt sich die neueste Antwort, solange nichts auf sie folgt (remote-control/206). */
const judged = computed(() => !props.running && !props.asks && !props.waits?.length && last.value >= 0 && last.value === props.rows.length - 1)
/** Was die Daumen senden, gilt dem Agenten und heißt in jeder Sprache gleich. */
const verdicts = computed(() => [
  { name: props.words.verdict.yes, text: 'accepted', icon: ThumbsUp },
  { name: props.words.verdict.no, text: 'denied', icon: ThumbsDown },
  { name: props.words.verdict.help, text: remoteText(currentLanguage()).verdict.help, icon: CircleQuestionMark }
])
const said = ref('')
async function copy(text: string): Promise<void> {
  said.value = ''
  await navigator.clipboard?.writeText(text).catch(() => undefined)
  said.value = props.words.copied
}
const keep = ({ carried }: Extract<Row, { kind: 'own' }>) => !!carried && !!(carried.from || carried.files.length || carried.ticket || carried.notes?.length)
</script>

<template>
  <div class="verlauf-zeilen" :class="{ touch }" role="log">
    <p class="visually-hidden" role="status">{{ said }}</p>
    <template v-for="(row, index) in rows" :key="index">
      <template v-if="row.kind === 'own' && !row.text && !keep(row) && !row.carried?.extra"></template>
      <div v-else-if="row.kind === 'own'" class="beitrag">
      <div class="eigene">
        <p v-if="row.text">{{ row.text }}</p>
        <ul v-if="keep(row)">
          <li v-if="row.carried?.from"><CornerDownRight :size="13" aria-hidden="true" /> {{ words.from }} {{ row.carried.from.title }}</li>
          <li v-for="file in row.carried?.files" :key="file"><FileText :size="13" aria-hidden="true" /> <span class="truncate" :title="file">{{ file }}</span></li>
          <li v-for="note in row.carried?.notes" :key="note"><MousePointerClick :size="13" aria-hidden="true" /> {{ note }}</li>
          <li v-if="row.carried?.ticket"><Ticket :size="13" aria-hidden="true" /> {{ words.ticket }} #{{ row.carried.ticket }}</li>
        </ul>
        <details v-if="row.carried?.extra">
          <summary>{{ words.brief.open }}</summary>
          <p>{{ row.carried.extra }}</p>
        </details>
      </div>
      <div v-if="row.text && !pending" class="taten">
        <button type="button" class="icon-button" :aria-label="words.copy" :title="words.copy" @click="copy(row.text)"><Copy aria-hidden="true" /></button>
        <button type="button" class="icon-button" :aria-label="words.reuse" :title="words.reuse" @click="emit('reuse', row.text)"><TextCursorInput aria-hidden="true" /></button>
        <button v-if="!asks" type="button" class="icon-button" :aria-label="words.branch" :title="words.branch" :aria-pressed="spot === index" @click="emit('branch', index)"><GitFork aria-hidden="true" /></button>
      </div>
      </div>
      <Entscheidung v-else-if="row.kind === 'decision'" :row="row" :words="words" @choose="emit('choose', row.id, $event)" @send="emit('answer', row.id)" @own="emit('intent', row.id, 'own')" @ask="emit('intent', row.id, 'ask')" @decline="emit('decline', row.id)" />
      <Prototyp v-else-if="row.kind === 'prototype'" :row="row" :words="words" @view="emit('view', row.id)" @accept="emit('accept', row.id)" />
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
          <button v-if="!asks" type="button" class="icon-button" :aria-label="words.branch" :title="words.branch" :aria-pressed="spot === index" @click="emit('branch', index)"><GitFork aria-hidden="true" /></button>
          <span v-if="judged && index === last" class="urteil" role="group" :aria-label="words.verdict.title">
            <button v-for="one in verdicts" :key="one.text" type="button" class="icon-button" :aria-label="one.name" :title="one.name" @click="emit('judge', one.text)"><component :is="one.icon" aria-hidden="true" /></button>
          </span>
        </div>
      </article>
    </template>
    <p v-if="running" class="leise laeuft"><span class="status-dot status-running" aria-hidden="true"></span> {{ words.work.now }}</p>
    <div v-for="(row, index) in waits" :key="`wartet-${index}`" class="eigene wartet">
      <p>{{ row.text }}</p>
      <div class="warte">
        <span>{{ words.waits }}</span>
        <button type="button" class="button quiet" @click="emit('steer', index)">{{ words.now }}</button>
        <button type="button" class="button quiet" @click="emit('withdraw', index)">{{ words.withdraw }}</button>
      </div>
    </div>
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
.beitrag {
  display: grid;
  justify-items: end;
}
.beitrag .taten {
  /* Rückt in den Abstand zur nächsten Zeile, aber nie über sie: Dort stehen Knöpfe. */
  margin: 2px -6px -12px 0;
}
.touch .beitrag .taten {
  margin: 0 -13px -6px 0;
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
/* Abgesetzt: Diese drei senden. */
.urteil {
  display: inline-flex;
  gap: 2px;
  margin-left: 6px;
  padding-left: 8px;
  border-left: 1px solid var(--line);
}
.taten [aria-pressed='true'] {
  color: var(--text);
  background: var(--selected);
}
.wartet {
  border-style: dashed;
}
.warte {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 6px;
  margin-top: 4px;
  color: var(--muted);
  font-size: var(--text-s);
}
.warte .button {
  height: 26px;
  min-height: 0;
  padding: 0 8px;
  font-size: var(--text-s);
}
.touch .warte .button {
  height: 44px;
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
:is(.antwort:not(.letzte), .beitrag) .taten {
  opacity: 0;
}
:is(.antwort, .beitrag):is(:hover, :focus-within) .taten,
.touch :is(.antwort, .beitrag) .taten {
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
