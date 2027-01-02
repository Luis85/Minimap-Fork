<script setup lang="ts">
/**
 * Der eine Verlauf für Rechner und Handy (composer/06): deine Nachrichten rechts, Antworten links, die Arbeit dazwischen in einer
 * Zeile. Form und Worte sind überall gleich; das Gerät ändert nur Zielgrößen und ob Aktionen immer oder erst unter der Maus da sind.
 */
import { ArrowUpToLine, Check, CircleQuestionMark, Copy, GitFork, Quote, TextCursorInput, ThumbsDown, ThumbsUp } from '@lucide/vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, toRaw, useTemplateRef, watch } from 'vue'
import { remoteText } from '@src/shared/i18n/remote'
import { currentLanguage } from '@src/renderer/src/composables/use-i18n'
import type { Brief } from './auftrag'
import Eigene from './Eigene.vue'
import type { DraftEntry } from './entwuerfe'
import Entscheidung from './Entscheidung.vue'
import Prototyp from './Prototyp.vue'
import type { Decision, Prototype } from './teile'
import type { texts } from './texte'

export type Carried = Pick<DraftEntry, 'from' | 'files' | 'ticket'> & { items?: string[]; notes?: string[]; extra?: string }
export type Row =
  | {
      kind: 'own'
      text: string
      /** Was statt des Wortlauts zu lesen ist: Der Agent bekommt „accepted“, der Nutzer liest „Passt“. */
      label?: string | undefined
      carried?: Carried | undefined
      /** Kam aus einem Knopf; zurückgenommen gehört es nicht ins Feld. */
      auto?: boolean
      /** Der Clickdummy, den sie betrifft, und die Entscheidung, nach der sie fragt. */
      card?: string | undefined
      about?: string
      /** Was beim Zurücknehmen wieder an den Composer kommt. */
      back?: { files: string[]; brief: Brief }
    }
  | { kind: 'answer'; text: string }
  | { kind: 'work'; steps: { text: string; state: 'done' | 'running' | 'failed' | 'stopped' }[] }
  | { kind: 'wake'; text?: string }
  | Decision
  | Prototype
const props = defineProps<{ rows: Row[]; words: (typeof texts)['de']; touch: boolean; /** Der Agent arbeitet noch. */ running: boolean; /** Was auf das Ende des Laufs wartet. */ waits?: readonly Extract<Row, { kind: 'own' }>[]; /** Ab welcher Zeile die nächste Nachricht abzweigt. */ spot?: number | undefined; /** Der Agent wartet auf eine Entscheidung; dann steht die an, kein Urteil. */ asks?: boolean; /** Die Nachricht ist noch unterwegs. */ pending?: boolean; /** Zu diesem Clickdummy steht noch eine Rückmeldung im Feld. */ noted?: (id: string) => boolean }>()
const emit = defineEmits<{ quote: [text: string]; branch: [index: number]; judge: [text: string, label?: string]; steer: [index: number]; withdraw: [index: number]; reuse: [text: string]; choose: [id: string, option: string]; answer: [id: string]; intent: [id: string, kind: 'own' | 'ask']; decline: [id: string]; view: [id: string]; accept: [id: string] }>()
const last = computed(() => props.rows.findLastIndex(({ kind }) => kind === 'answer'))
function summary({ steps }: Extract<Row, { kind: 'work' }>): string {
  const count = (state: string) => steps.filter((one) => one.state === state).length
  const { work } = props.words
  return [count('done') && work.done(count('done')), count('failed') && work.failed(count('failed')), count('running') && work.running(count('running')), count('stopped') && work.stoppedSteps(count('stopped'))].filter(Boolean).join(' · ')
}
/** Bewerten lässt sich die neueste Antwort, solange nichts auf sie folgt (remote-control/206). */
const judged = computed(() => !props.running && !props.asks && !props.waits?.length && last.value >= 0 && last.value === props.rows.length - 1)
/** Was die Daumen senden, gilt dem Agenten und heißt in jeder Sprache gleich. */
const verdicts = computed(() => [
  { name: props.words.verdict.yes, label: props.words.verdict.yes, text: 'accepted', icon: ThumbsUp },
  { name: props.words.verdict.no, label: props.words.verdict.no, text: 'denied', icon: ThumbsDown },
  { name: props.words.verdict.help, label: undefined, text: remoteText(currentLanguage()).verdict.help, icon: CircleQuestionMark }
])
/** Antworten, die nicht ganz ins Bild passen: Nur sie brauchen einen Weg an ihren Anfang. */
const long = ref<number[]>([])
const list = useTemplateRef<HTMLElement>('list')
const view = () => {
  for (let box = list.value?.parentElement; box; box = box.parentElement) if (/auto|scroll/.test(getComputedStyle(box).overflowY)) return box
  return undefined
}
function measure(): void {
  const height = view()?.clientHeight ?? Infinity
  long.value = [...(list.value?.querySelectorAll<HTMLElement>('[data-row]') ?? [])].flatMap((one) => (one.offsetHeight > height - 40 ? [Number(one.dataset['row'])] : []))
}
const sizes = new ResizeObserver(measure)
/** Auch das Bild selbst ändert seine Höhe: Fenster, offenes Feld, Tastatur. */
onMounted(() => [list.value, view()].forEach((box) => box && sizes.observe(box)))
watch(() => props.rows.length, () => void nextTick(measure))
onBeforeUnmount(() => sizes.disconnect())
function toStart(index: number): void {
  const row = list.value?.querySelector<HTMLElement>(`[data-row="${index}"]`)
  row?.scrollIntoView({ block: 'start' })
  row?.focus({ preventScroll: true })
}
const said = ref('')
/** Wo gerade kopiert wurde und ob es ging: kurz zu sehen, statt nur zu hören. */
const copied = ref<{ index: number; done: boolean }>()
let fading = 0
async function copy(text: string, index: number): Promise<void> {
  said.value = ''
  window.clearTimeout(fading)
  const done = await Promise.resolve(navigator.clipboard?.writeText(text) ?? Promise.reject(new Error())).then(
    () => true,
    () => false
  )
  copied.value = { index, done }
  said.value = done ? props.words.copied : props.words.copyFailed
  fading = window.setTimeout(() => (copied.value = undefined), 2000)
}
onBeforeUnmount(() => window.clearTimeout(fading))
/** Im Ruhezustand wartet nichts mehr von selbst: Dann steht da, dass die Nachricht noch nicht hinausging. */
const idle = computed(() => !props.running && !props.asks)
/** Rückt eine nach, behält sie ihre Knöpfe; sonst läge der Fokus plötzlich auf der nächsten. */
const keys = new WeakMap<object, number>()
let lastKey = 0
function keyOf(row: object): string {
  const raw = toRaw(row)
  if (!keys.has(raw)) keys.set(raw, ++lastKey)
  return `wartet-${keys.get(raw)}`
}
const empty = ({ text, carried }: Extract<Row, { kind: 'own' }>) => !text && !carried?.extra && !carried?.from && !carried?.files.length && !carried?.ticket && !carried?.notes?.length
</script>

<template>
  <p class="visually-hidden" role="status">{{ said }}</p>
  <div ref="list" class="verlauf-zeilen" :class="{ touch }" role="log">
    <template v-for="(row, index) in rows" :key="index">
      <template v-if="row.kind === 'own' && empty(row)"></template>
      <div v-else-if="row.kind === 'own'" class="beitrag">
        <Eigene :row="row" :words="words" />
      <div v-if="row.text && !row.auto && !pending" class="taten">
        <button type="button" class="icon-button" :aria-label="words.copy" :title="words.copy" @click="copy(row.text, index)"><component :is="copied?.index === index && copied.done ? Check : Copy" aria-hidden="true" /></button>
          <span v-if="copied?.index === index && !copied.done" class="fehlt" aria-hidden="true">{{ words.copyFailed }}</span>
        <button type="button" class="icon-button" :aria-label="words.reuse" :title="words.reuse" @click="emit('reuse', row.text)"><TextCursorInput aria-hidden="true" /></button>
        <button v-if="!asks" type="button" class="icon-button" :aria-label="words.branch" :title="words.branch" :aria-pressed="spot === index" @click="emit('branch', index)"><GitFork aria-hidden="true" /></button>
      </div>
      </div>
      <Entscheidung v-else-if="row.kind === 'decision'" :row="row" :words="words" @choose="emit('choose', row.id, $event)" @send="emit('answer', row.id)" @own="emit('intent', row.id, 'own')" @ask="emit('intent', row.id, 'ask')" @decline="emit('decline', row.id)" />
      <Prototyp v-else-if="row.kind === 'prototype'" :row="row" :words="words" :noted="!!noted?.(row.id)" @view="emit('view', row.id)" @accept="emit('accept', row.id)" />
      <p v-else-if="row.kind === 'wake'" class="leise">{{ row.text ?? words.work.woken }}</p>
      <details v-else-if="row.kind === 'work'" class="arbeit">
        <summary>{{ summary(row) }}</summary>
        <ul>
          <li v-for="step in row.steps" :key="step.text"><code>{{ step.text }}</code> {{ words.work.state[step.state] }}</li>
        </ul>
      </details>
      <article v-else class="antwort" tabindex="-1" :data-row="index" :class="{ letzte: index === last }">
        <p>{{ row.text }}</p>
        <div class="taten">
          <button type="button" class="icon-button" :aria-label="words.copy" :title="words.copy" @click="copy(row.text, index)"><component :is="copied?.index === index && copied.done ? Check : Copy" aria-hidden="true" /></button>
          <span v-if="copied?.index === index && !copied.done" class="fehlt" aria-hidden="true">{{ words.copyFailed }}</span>
          <button type="button" class="icon-button" :aria-label="words.quote" :title="words.quote" @click="emit('quote', row.text)"><Quote aria-hidden="true" /></button>
          <button v-if="!asks" type="button" class="icon-button" :aria-label="words.branch" :title="words.branch" :aria-pressed="spot === index" @click="emit('branch', index)"><GitFork aria-hidden="true" /></button>
          <button v-if="long.includes(index)" type="button" class="icon-button" :aria-label="words.toStart" :title="words.toStart" @click="toStart(index)"><ArrowUpToLine aria-hidden="true" /></button>
          <span v-if="judged && index === last" class="urteil" role="group" :aria-label="words.verdict.title">
            <button v-for="one in verdicts" :key="one.text" type="button" class="icon-button" :aria-label="one.name" :title="one.name" @click="emit('judge', one.text, one.label)"><component :is="one.icon" aria-hidden="true" /></button>
          </span>
        </div>
      </article>
    </template>
    <p v-if="running" class="leise laeuft"><span class="status-dot status-running" aria-hidden="true"></span> {{ words.work.now }}</p>
    <Eigene v-for="(row, index) in waits" :key="keyOf(row)" class="wartet" :row="row" :words="words">
      <div class="warte">
        <span>{{ idle ? words.notSent : words.waits }}</span>
        <button v-if="!asks" type="button" class="button quiet" @click="emit('steer', index)">{{ idle ? words.sendIt : words.now }}</button>
        <button type="button" class="button quiet" @click="emit('withdraw', index)">{{ words.withdraw }}</button>
      </div>
    </Eigene>
  </div>
</template>

<style scoped>
.verlauf-zeilen {
  container-type: inline-size;
  display: grid;
  gap: 12px;
}
.antwort {
  outline: none;
  scroll-margin-top: 12px;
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
.touch .antwort {
  font-size: 16px;
  line-height: 1.5;
}
ul {
  margin: 0;
  padding: 0;
  list-style: none;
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
  flex-wrap: wrap;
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
/* Passt die Gruppe nicht mehr daneben, steht sie allein in ihrer Zeile und braucht keinen Strich. */
@container (max-width: 345px) {
  .urteil {
    margin-left: 0;
    padding-left: 0;
    border-left: 0;
  }
}
.fehlt {
  align-self: center;
  color: var(--muted);
  font-size: var(--text-s);
}
.taten [aria-pressed='true'] {
  color: var(--text);
  background: var(--selected);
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
