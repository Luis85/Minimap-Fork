<script setup lang="ts">
/**
 * Der Clickdummy selbst, an der Stelle des Verlaufs (composer/13). „Markieren“ macht aus einem Tipp eine nummerierte Rückmeldung; sie
 * steht sofort im Composer darunter und geht mit der nächsten Nachricht hinaus. Die Seite darin ist erfunden.
 */
import { ArrowLeft, MousePointerClick } from '@lucide/vue'
import { nextTick, ref, useTemplateRef } from 'vue'
import type { Prototype } from './teile'
import type { texts } from './texte'

const props = defineProps<{ row: Prototype; words: (typeof texts)['de']; touch: boolean; /** So viele Rückmeldungen warten schon im Composer. */ count: number }>()
const emit = defineEmits<{ note: [target: string, text: string]; accept: []; close: [] }>()
const marking = ref(false)
/** Die markierte Stelle, zu der gerade geschrieben wird. */
const target = ref<string>()
const text = ref('')
const field = useTemplateRef('field')
const parts = ['title', 'mail', 'code', 'submit', 'help'] as const
function press(part: (typeof parts)[number]): void {
  if (!marking.value) return
  target.value = props.words.screen[part]
  text.value = ''
  void nextTick(() => field.value?.focus())
}
function add(): void {
  if (!target.value || !text.value.trim()) return
  emit('note', target.value, text.value.trim())
  target.value = undefined
}
</script>

<template>
  <section class="vorschau" :class="{ touch, marking }" :aria-label="`${words.card.prototype.name}: ${row.title}`" @keydown.esc.stop="target ? (target = undefined) : emit('close')">
    <header>
      <button type="button" class="icon-button" :aria-label="words.toChat" :title="words.toChat" @click="emit('close')"><ArrowLeft aria-hidden="true" /></button>
      <strong class="truncate">{{ row.title }}</strong> <span>{{ words.card.version(row.version) }}</span>
      <button type="button" class="button" :aria-pressed="marking" @click="((marking = !marking), (target = undefined))"><MousePointerClick :size="15" aria-hidden="true" /> {{ words.card.mark }}</button>
      <button v-if="row.state === 'new' && !count" type="button" class="button quiet" @click="emit('accept')">{{ words.card.accept }}</button>
    </header>
    <div class="seite">
      <button v-for="part in parts" :key="part" type="button" :class="[part, { ziel: target === words.screen[part] }]" @click="press(part)">{{ words.screen[part] }}</button>
    </div>
    <form v-if="target" class="notiz" @submit.prevent="add">
      <label>{{ count + 1 }} · {{ target }} <input ref="field" v-model="text" maxlength="500" /></label>
      <button type="submit" class="button" :disabled="!text.trim()">{{ words.card.add }}</button>
    </form>
  </section>
</template>

<style scoped>
.vorschau {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  grid-template-columns: minmax(0, 1fr);
  height: 100%;
  box-sizing: border-box;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-l);
  overflow: hidden;
}
header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 6px;
  border-bottom: 1px solid var(--line);
  background: var(--surface);
}
header span {
  flex: 1 0 auto;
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
.marking .seite button:hover,
.seite .ziel {
  outline: 2px solid var(--accent);
}
.notiz {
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
.touch .icon-button {
  width: 44px;
  height: 44px;
}
</style>
