<script setup lang="ts">
/**
 * Der Clickdummy selbst, an der Stelle des Verlaufs (composer/13). „Markieren“ macht aus einem Tipp eine nummerierte Rückmeldung; sie
 * steht sofort im Composer darunter und geht mit der nächsten Nachricht hinaus. Halb Geschriebenes bleibt an seiner Stelle. Die Seite
 * darin ist erfunden.
 */
import { ArrowLeft, MousePointerClick } from '@lucide/vue'
import { computed, nextTick, onMounted, ref, useTemplateRef } from 'vue'
import type { Note } from './auftrag'
import type { Prototype } from './teile'
import type { texts } from './texte'

const props = defineProps<{ row: Prototype; words: (typeof texts)['de']; touch: boolean; /** Was schon im Composer wartet. */ notes: readonly Note[]; /** Je Stelle, was halb geschrieben ist. */ marks: Readonly<Record<string, string>>; noted: boolean }>()
const emit = defineEmits<{ note: [target: string, text: string]; write: [target: string, text: string]; accept: []; close: [] }>()
const marking = ref(false)
/** Die markierte Stelle, zu der gerade geschrieben wird. */
const target = ref<string>()
const text = computed(() => (target.value ? (props.marks[target.value] ?? '') : ''))
const field = useTemplateRef('field')
const page = useTemplateRef('page')
const whole = useTemplateRef('whole')
onMounted(() => whole.value?.focus({ preventScroll: true }))
const spot = (name: string | undefined) => [...(page.value?.querySelectorAll('button') ?? [])].find((one) => one.dataset['target'] === name)
const parts = ['title', 'mail', 'code', 'submit', 'help'] as const
/** Die Nummern der Rückmeldungen an dieser Stelle, wie im Composer. */
const numbers = (name: string) => props.notes.flatMap((one, at) => (one.card === props.row.id && one.target === name ? [at + 1] : []))
function press(part: (typeof parts)[number]): void {
  if (!marking.value) return
  target.value = props.words.screen[part]
  void nextTick(() => {
    field.value?.focus({ preventScroll: true })
    spot(target.value)?.scrollIntoView({ block: 'center' })
  })
}
/** Zurück an die Stelle, nicht ins Leere. */
function leave(): void {
  const name = target.value
  target.value = undefined
  void nextTick(() => spot(name)?.focus())
}
function add(): void {
  if (!target.value || !text.value.trim()) return
  emit('note', target.value, text.value)
  leave()
}
</script>

<template>
  <section ref="whole" tabindex="-1" class="vorschau" :class="{ touch, marking }" :aria-label="`${words.card.prototype.name}: ${row.title}`" @keydown.esc.stop="target ? leave() : emit('close')">
    <header>
      <button type="button" class="icon-button" :aria-label="words.toChat" :title="words.toChat" @click="emit('close')"><ArrowLeft aria-hidden="true" /></button>
      <p><strong class="truncate" :title="row.title">{{ row.title }}</strong> <span>{{ words.card.version(row.version) }}</span></p>
      <button type="button" class="button" :aria-pressed="marking" @click="((marking = !marking), (target = undefined))"><MousePointerClick :size="15" aria-hidden="true" /> {{ words.card.mark }}</button>
      <!-- Am Handy steht „Abnehmen“ nur an der Karte: Der Kopf hat dort keinen Platz dafür. -->
      <button v-if="row.state === 'new' && !noted && !touch" type="button" class="button quiet" @click="emit('accept')">{{ words.card.accept }}</button>
    </header>
    <div ref="page" class="seite">
      <button v-for="part in parts" :key="part" type="button" :data-target="words.screen[part]" :class="[part, { ziel: target === words.screen[part] }]" @click="press(part)">{{ words.screen[part] }}<span v-for="n in numbers(words.screen[part])" :key="n" class="nummer"><span class="visually-hidden">{{ words.card.noteAt }} </span>{{ n }}</span></button>
    </div>
    <form v-if="target" class="notiz" @submit.prevent="add">
      <label>{{ notes.length + 1 }} · {{ target }} <input ref="field" :value="text" maxlength="500" @input="emit('write', target, ($event.target as HTMLInputElement).value)" /></label>
      <button type="submit" class="button" :disabled="!text.trim()">{{ words.card.add }}</button>
    </form>
  </section>
</template>

<style scoped>
.vorschau {
  outline: none;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  grid-template-columns: minmax(0, 1fr);
  height: 100%;
  box-sizing: border-box;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-l);
  overflow: clip;
}
header {
  /* Mit offener Tastatur rollt die Seite; der Weg zurück bleibt stehen. */
  position: sticky;
  z-index: 1;
  top: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 6px;
  border-bottom: 1px solid var(--line);
  background: var(--surface);
}
header p {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  min-width: 0;
  gap: 0 8px;
  align-items: baseline;
  margin: 0;
}
header strong {
  min-width: 0;
  max-width: 100%;
}
header span {
  flex: none;
  color: var(--muted);
  font-size: var(--text-s);
}
header .button,
.notiz .button {
  flex: none;
  height: 28px;
  min-height: 0;
  padding: 0 10px;
  font-size: var(--text-s);
}
header [aria-pressed='true'] {
  border-color: var(--accent);
  background: var(--selected);
}
.seite {
  display: grid;
  min-height: 190px;
  align-content: center;
  justify-items: stretch;
  gap: 10px;
  padding: 20px max(20px, calc(50% - 130px));
  overflow: auto;
  background: var(--inset);
}
.seite button {
  min-height: 36px;
  padding: 6px 10px;
  color: var(--text);
  font: inherit;
  text-align: left;
  background: none;
  border: 1px solid var(--line-strong);
  border-radius: 6px;
}
.seite :is(.title, .help) {
  border-color: transparent;
}
.seite .title {
  font-size: var(--text-l);
  font-weight: 650;
}
.seite .submit {
  text-align: center;
  background: var(--surface);
}
.marking .seite button {
  cursor: crosshair;
}
.marking .seite button:hover {
  border-color: var(--accent);
}
.seite .ziel {
  outline: 2px solid var(--accent);
}
.nummer {
  display: inline-grid;
  min-width: 18px;
  height: 18px;
  box-sizing: border-box;
  place-items: center;
  margin-left: 6px;
  padding: 0 4px;
  font-size: var(--text-s);
  font-weight: 400;
  line-height: 1;
  background: var(--selected);
  border: 1px solid var(--accent);
  border-radius: 9px;
}
.notiz {
  position: sticky;
  bottom: 0;
  display: flex;
  align-items: end;
  gap: 8px;
  padding: 8px;
  border-top: 1px solid var(--line);
  background: var(--surface);
}
.notiz label {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: 4px;
  font-size: var(--text-s);
}
.notiz input {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  outline-offset: -2px;
}
.touch :is(header .button, .notiz .button, .seite button) {
  min-height: 44px;
}
/* Mit offener Tastatur bleibt wenig Höhe: Die Seite rückt zusammen, damit die markierte Stelle zu sehen ist. */
@media (max-height: 520px) {
  .seite {
    min-height: 0;
    align-content: start;
    padding-block: 8px;
  }
}
.touch .icon-button {
  width: 44px;
  height: 44px;
}
</style>
