<script setup lang="ts">
/**
 * Was am Chat hängt (composer/10): die Reihe über dem Feld und darüber genau das Feld, dessen Knopf man antippte. Der Knopf bleibt
 * markiert und trägt dasselbe Zeichen wie die Überschrift; ein anderer wechselt, derselbe schließt. Mit dem Plus hat es nichts zu tun.
 */
import { AppWindow, ArrowLeft, BookOpen, ChevronRight, FileDiff, FileText, GitFork, Layers, ListTodo, MessageSquare, Package, Plus, Ticket, X } from '@lucide/vue'
import { computed, nextTick, ref, useTemplateRef, watch, type Component } from 'vue'
import { branchesIn, countsOf, itemsOf, type Inside, type Part } from './mitgegeben'
import Ring from './Ring.vue'
import type { texts } from './texte'

const props = defineProps<{ inside: Inside; filled: number; words: (typeof texts)['de']; touch: boolean }>()
const emit = defineEmits<{ again: [part: Part, name: string]; release: [name: string]; branch: [id: string]; goto: [id: string]; pull: []; compact: []; fork: [] }>()
const open = defineModel<Part | undefined>('open', { required: true })
const l = computed(() => props.words.linked)
const icons: Record<Exclude<Part, 'context'>, Component> = { decisions: ListTodo, prototypes: AppWindow, changes: FileDiff, tickets: Ticket, files: FileText, pages: BookOpen, chats: MessageSquare, pulls: Package, contexts: Layers, branches: GitFork }
/** Der Füllstand steht immer vorn: Er ist immer da, alles andere kommt und geht. */
const parts = computed(() => [
  { part: 'context' as const, count: `${props.filled} %` },
  ...countsOf(props.inside, props.words).map(({ part, count }) => ({ part, count: String(count) }))
])
const current = computed(() => parts.value.find(({ part }) => part === open.value))
const rows = computed(() => (open.value ? itemsOf(props.inside, open.value, props.words) : []))
/** Ein Eintrag, den man sich ansieht. */
const shown = ref<string>()
const box = useTemplateRef('box')
const row = useTemplateRef('row')
const chip = (part: Part | undefined) => row.value?.querySelector<HTMLElement>(`[data-part="${part}"]`)
watch(open, (part) => {
  shown.value = undefined
  void nextTick(() => {
    if (!part) return
    chip(part)?.scrollIntoView({ block: 'nearest', inline: 'center' })
    box.value?.focus({ preventScroll: true })
  })
}, { immediate: true })
// Was gerade das letzte seiner Art war, lässt kein leeres Feld zurück.
watch(current, (now) => !now && (open.value = undefined))
/** Zurück an den Knopf, der das Feld öffnete. */
function close(): void {
  const part = open.value
  open.value = undefined
  void nextTick(() => chip(part)?.focus())
}
/** Zurück zur Liste, an den Eintrag, von dem man kam. */
function back(): void {
  const name = shown.value
  shown.value = undefined
  void nextTick(() => [...(box.value?.querySelectorAll<HTMLElement>('.eintrag') ?? [])].find((one) => one.textContent.trim() === name)?.focus())
}
function release(name: string): void {
  emit('release', name)
  // War es das letzte, gibt es das Feld nicht mehr; der Ring ist immer da.
  void nextTick(() => nextTick(() => (box.value ?? chip('context'))?.focus({ preventScroll: true })))
}
/** Der zweite Klick eines Doppelklicks trifft sonst schon den neuen Eintrag. */
let pulled = -Infinity
function pull(): void {
  pulled = performance.now()
  emit('pull')
}
function pick(name: string): void {
  if (performance.now() - pulled < 500) return
  const branch = open.value === 'branches' && branchesIn(props.inside).find((one) => one.name === name)
  if (branch) return emit('branch', branch.id)
  const card = props.inside.cards.find((one) => one.part === open.value && one.name === name)
  if (card) return emit('goto', card.id)
  shown.value = name
  void nextTick(() => box.value?.focus({ preventScroll: true }))
}
</script>

<template>
  <div class="im-chat" :class="{ touch }" @keydown.esc.stop.prevent="shown ? back() : close()">
    <section v-if="current" ref="box" class="feld" tabindex="-1" :aria-label="l.parts[current.part]">
      <header>
        <button v-if="shown" type="button" class="icon-button" :aria-label="words.brief.back" @click="back"><ArrowLeft aria-hidden="true" /></button>
        <Ring v-else-if="current.part === 'context'" :filled="filled" />
        <component :is="icons[current.part]" v-else :size="16" aria-hidden="true" />
        <h2 class="truncate">{{ shown ?? l.parts[current.part] }}</h2>
        <button type="button" class="icon-button" :aria-label="words.close" :title="words.close" @click="close"><X aria-hidden="true" /></button>
      </header>
      <div v-if="current.part === 'context'" class="stand">
        <progress :value="filled" max="100" :aria-label="l.parts.context"></progress>
        <span>{{ words.find.filled(filled) }}</span>
        <div class="taten">
          <button type="button" class="button" @click="emit('compact')">{{ words.find.compact }}</button>
          <button type="button" class="button quiet" @click="emit('fork')">{{ words.fork }}</button>
        </div>
      </div>
      <div v-else-if="shown" class="stand">
        <p>{{ l.sample }}</p>
        <div class="taten">
          <button type="button" class="button" @click="emit('again', current.part, shown)"><Plus aria-hidden="true" /> {{ l.again }}</button>
        </div>
      </div>
      <template v-else>
        <ul>
          <li v-for="name in rows" :key="name">
            <button type="button" class="button quiet eintrag" @click="pick(name)"><span class="truncate" :title="name">{{ name }}</span> <ChevronRight aria-hidden="true" /></button>
            <button v-if="l.releasable.includes(current.part)" type="button" class="icon-button" :aria-label="l.release(name)" :title="l.release(name)" @click="release(name)"><X aria-hidden="true" /></button>
          </li>
        </ul>
        <div v-if="current.part === 'changes'" class="taten">
          <button type="button" class="button" @click="pull"><Package aria-hidden="true" /> {{ l.pull }}</button>
        </div>
      </template>
    </section>
    <div ref="row" class="reihe" role="group" :aria-label="words.find.recent">
      <button
        v-for="one in parts"
        :key="one.part"
        type="button"
        class="button zaehler"
        :data-part="one.part"
        :aria-expanded="open === one.part"
        :aria-label="`${l.parts[one.part]}, ${one.part === 'context' ? words.find.filled(filled) : one.count}`"
        :title="l.parts[one.part]"
        @mousedown.prevent
        @click="open = open === one.part ? undefined : one.part"
      >
        <Ring v-if="one.part === 'context'" :filled="filled" />
        <template v-else><component :is="icons[one.part]" aria-hidden="true" /> <span>{{ one.count }}</span></template>
      </button>
    </div>
  </div>
</template>

<style scoped>
.im-chat {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
}
.feld {
  overflow: auto;
  max-height: min(300px, 38vh);
  border: 1px solid var(--composer-edge);
  border-radius: var(--composer-radius);
  background: var(--composer-background);
  outline: none;
}
header {
  position: sticky;
  top: 0;
  display: flex;
  min-height: 40px;
  align-items: center;
  gap: 8px;
  padding: 0 6px 0 14px;
  background: var(--composer-background);
  border-bottom: 1px solid var(--composer-edge);
}
header:has(> .icon-button:first-child) {
  padding-left: 4px;
}
header > svg {
  flex: none;
  color: var(--composer-label);
}
h2 {
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: var(--text-m);
}
.icon-button {
  flex: none;
}
ul {
  margin: 0;
  padding: 4px 6px;
  list-style: none;
}
li {
  display: flex;
  align-items: center;
}
.eintrag {
  flex: 1;
  min-width: 0;
  min-height: 32px;
  justify-content: space-between;
  padding: 0 8px;
  color: var(--text);
  text-align: left;
}
.eintrag svg,
li .icon-button {
  flex: none;
  color: var(--composer-label);
}
svg {
  width: 16px;
  height: 16px;
}
.stand {
  display: grid;
  gap: 6px;
  padding: 12px 14px;
}
.stand p {
  margin: 0;
}
progress {
  width: 100%;
  height: 6px;
  accent-color: var(--accent);
}
.taten {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 4px 0 0;
}
ul + .taten {
  padding: 4px 12px 12px;
}
.reihe {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.zaehler {
  min-width: 28px;
  height: 28px;
  min-height: 0;
  gap: 5px;
  padding: 0 9px;
  font-size: var(--text-s);
  border-radius: 14px;
}
.zaehler svg {
  width: 15px;
  height: 15px;
}
.zaehler span {
  color: var(--muted);
}
.zaehler[aria-expanded='true'] {
  background: var(--selected);
  border-color: var(--accent);
}
.zaehler[aria-expanded='true'] span {
  color: inherit;
}
.touch .reihe {
  flex-wrap: nowrap;
  margin-inline: calc(-1 * var(--rand, 20px));
  padding-inline: var(--rand, 20px);
  overflow-x: auto;
  scrollbar-width: none;
}
.touch .zaehler {
  flex: none;
  min-width: 44px;
  height: 44px;
  padding-inline: 12px;
  font-size: var(--text-m);
  border-radius: 22px;
}
.touch .zaehler svg {
  width: 18px;
  height: 18px;
}
.touch :is(.eintrag, .taten .button) {
  min-height: 44px;
}
.touch .icon-button {
  width: 44px;
  height: 44px;
}
</style>
