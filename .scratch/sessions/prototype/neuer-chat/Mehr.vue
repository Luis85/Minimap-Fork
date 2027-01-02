<script setup lang="ts">
/**
 * Das Kontextmenü am Plus: oben die Suche über das ganze Projekt, darunter Schnellaktionen für die Lage, dann was mitgeht und wie
 * der Agent vorgeht. Höchstens zwei Ebenen, jede Zeile nennt ihren Stand, und am Ende steht, was wirklich hinausgeht. Dasselbe Menü am Rechner und am Handy, dort mit größeren Zeilen.
 */
import { ArrowLeft, Bug, Check, ChevronRight, CircleHelp, Eye, Files, FileText, GitFork, Hammer, ListChecks, MessageCircleQuestion, PenLine, Route, Layers, Search, SearchCheck, Sparkles, SquarePlus, Target } from '@lucide/vue'
import { computed, nextTick, onMounted, ref, useTemplateRef, watch, type Component } from 'vue'
import NativePopover from '@src/renderer/src/components/sessions/NativePopover.vue'
import { menuKey } from '@src/renderer/src/menus/menu-keyboard'
import { fieldIds, kinds, results, withKind, type Brief, type FieldId, type KindId } from './auftrag'
import type { Ort, QuickId } from './einsatz'
import { search, type Hit, type HitKind } from './projekt'
import type { texts } from './texte'

const props = defineProps<{ anchor: HTMLElement; brief: Brief; place: Ort; seen: string | undefined; words: (typeof texts)['de']; outgoing: string; touch: boolean; quick: readonly QuickId[]; files: string[]; ticket: string; inside: string[]; filled: number; first?: 'inside' | undefined; typed?: string | undefined }>()
const emit = defineEmits<{ change: [brief: Brief]; files: []; file: [path: string]; ticket: [number: string]; quick: [id: QuickId]; compact: []; fork: []; skills: []; field: [id: FieldId]; dismiss: [] }>()
type Level = 'main' | 'inside' | 'kind' | 'result' | 'fields' | 'outgoing'
const level = ref<Level>(props.first ?? 'main')
const query = ref(props.typed ?? '')
/** Die Art, deren Treffer alle dastehen. */
const full = ref<HitKind>()
watch(query, () => (full.value = undefined))
const found = computed(() => search(query.value, full.value))
const total = computed(() => found.value.reduce((sum, one) => sum + one.total, 0))
const numberOf = ({ name }: Hit) => /^#(\d+)/.exec(name)?.[1] ?? ''
const nameOf = ({ kind, name }: Hit) => `${props.words.find.one[kind]} ${name}`
/** Ein Ticket steht nur an einer Stelle: Das erste im neuen Chat ist seine Zuordnung, weitere gehen mit. */
const assigned = (hit: Hit) => hit.kind === 'tickets' && !!props.ticket && numberOf(hit) === props.ticket
const taken = (hit: Hit) => (hit.kind === 'files' ? props.files.includes(hit.name) : assigned(hit) || props.brief.items.includes(nameOf(hit)))
function take(hit: Hit): void {
  if (hit.kind === 'files') return emit('file', hit.name)
  const given = props.brief.items.includes(nameOf(hit))
  if (props.place.place && hit.kind === 'tickets' && !given && (assigned(hit) || !props.ticket)) return emit('ticket', assigned(hit) ? '' : numberOf(hit))
  if (!assigned(hit)) set({ items: toggle(props.brief.items, nameOf(hit)) })
}
const field = useTemplateRef('field')
const list = useTemplateRef('list')
const b = computed(() => props.words.brief)
const kindIcons: Record<KindId, Component> = { build: Hammer, fix: Bug, understand: CircleHelp, review: SearchCheck, write: PenLine }

interface Row {
  key: string
  label: string
  icon?: Component
  /** Der Stand rechts in der Zeile. */
  value?: string
  /** Eine Wahl zum An- und Abhaken. */
  on?: boolean
  one?: boolean
  into?: Level
  run?: () => void
}
const set = (part: Partial<Brief>) => emit('change', { ...props.brief, ...part })
const toggle = (all: string[], one: string) => (all.includes(one) ? all.filter((other) => other !== one) : [...all, one])
const groups = computed((): { title: string; rows: Row[] }[] => {
  const { brief, words: w } = props
  if (query.value.trim() && level.value === 'main')
    return found.value.map(({ kind, hits, total: many }) => ({
      title: w.find.kinds[kind],
      rows: [
        ...hits.map((hit) => ({ key: nameOf(hit), label: hit.name, on: taken(hit), run: () => take(hit) })),
        ...(many > hits.length ? [{ key: `alle-${kind}`, label: w.find.all(many), run: () => showAll(kind, hits.length) }] : [])
      ]
    }))
  const main = {
    give: {
      title: b.value.give,
      rows: [
        { key: 'files', label: props.touch ? b.value.filesTouch : b.value.files, icon: Files, run: () => emit('files') },
        ...(props.seen ? [{ key: 'seen', label: b.value.seen, icon: Eye, value: props.seen, on: !!brief.seen, run: () => set({ seen: brief.seen ? undefined : props.seen }) }] : [])
      ]
    },
    brief: {
      title: b.value.task,
      rows: [
        { key: 'kind', label: b.value.kind, icon: Target, value: brief.kind ? b.value.kinds[brief.kind] : b.value.free, into: 'kind' as const },
        { key: 'result', label: b.value.result, icon: ListChecks, value: brief.result ? b.value.results[brief.result] : b.value.free, into: 'result' as const },
        { key: 'fields', label: b.value.more, icon: SquarePlus, into: 'fields' as const }
      ]
    },
    way: {
      title: b.value.way,
      rows: [
        { key: 'ask', label: b.value.ask, icon: MessageCircleQuestion, on: brief.ask, run: () => set({ ask: !brief.ask }) },
        { key: 'plan', label: b.value.plan, icon: Route, on: brief.plan, run: () => set({ plan: !brief.plan, own: [...new Set([...brief.own, 'plan' as const])] }) },
        { key: 'skills', label: b.value.skills, icon: Sparkles, run: () => emit('skills') }
      ]
    }
  }
  switch (level.value) {
    case 'inside':
      return [{ title: `${w.find.recent} · ${w.find.filled(props.filled)}`, rows: [
        { key: 'compact', label: w.find.compact, icon: Layers, run: () => emit('compact') },
        { key: 'fork', label: w.fork, icon: GitFork, run: () => emit('fork') }
      ] }]
    case 'kind':
      return [{ title: b.value.kind, rows: [
        { key: 'free', label: b.value.free, one: true, on: !brief.kind, run: () => pick(withKind(brief, undefined)) },
        ...kinds.map((id) => ({ key: id, label: b.value.kinds[id], icon: kindIcons[id], one: true, on: brief.kind === id, run: () => pick(withKind(brief, id)) }))
      ] }]
    case 'result':
      return [{ title: b.value.result, rows: [
        { key: 'free', label: b.value.free, one: true, on: !brief.result, run: () => pick({ ...brief, result: undefined, own: brief.own.filter((one) => one !== 'result') }) },
        ...results.map((id) => ({ key: id, label: b.value.results[id], one: true, on: brief.result === id, run: () => pick({ ...brief, result: id, own: [...new Set([...brief.own, 'result' as const])] }) }))
      ] }]
    case 'fields':
      return [{ title: b.value.more, rows: fieldIds.map((id) => ({ key: id, label: b.value.fields[id], on: id in brief.fields, run: () => emit('field', id) })) }]
    case 'outgoing':
      return []
    default:
      return [...props.place.menu.map((part) => main[part]), { title: '', rows: [...(props.place.inside ? [{ key: 'inside', label: w.find.recent, icon: Layers, value: w.find.filled(props.filled), into: 'inside' as const }] : []), { key: 'outgoing', label: w.outgoing, icon: FileText, into: 'outgoing' as const }] }]
  }
})
const roleOf = ({ on, one }: Row) => (one ? 'menuitemradio' : on === undefined ? 'menuitem' : 'menuitemcheckbox')

const rows = () => [...(list.value?.querySelectorAll<HTMLElement>('[role^="menuitem"]') ?? [])]
const focusRow = (key?: string) => void nextTick(() => (rows().find((row) => row.dataset['key'] === key) ?? rows()[0])?.focus())
function showAll(kind: HitKind, shown: number): void {
  full.value = kind
  const first = search(query.value, kind).find((one) => one.kind === kind)?.hits[shown]
  if (first) focusRow(nameOf(first))
}
/** Nach einer Wahl geht es eine Ebene zurück, auf die Zeile, die den neuen Stand nennt. */
function back(): void {
  const from = level.value
  level.value = 'main'
  focusRow(from)
}
function pick(brief: Brief): void {
  emit('change', brief)
  back()
}
function press(row: Row): void {
  if (row.into) {
    level.value = row.into
    void nextTick(() => (list.value?.querySelector<HTMLElement>('[aria-checked="true"]') ?? rows()[1] ?? rows()[0])?.focus())
  } else row.run?.()
}
function keys(event: KeyboardEvent): void {
  const all = rows()
  const at = all.indexOf(document.activeElement as HTMLElement)
  if (level.value !== 'main' && (event.key === 'ArrowLeft' || event.key === 'Escape')) {
    event.preventDefault()
    event.stopPropagation()
    // Über die Zähler geöffnet, war das Hauptmenü nie da: Esc schließt gleich.
    if (level.value === props.first && event.key === 'Escape') {
      props.anchor.focus()
      return emit('dismiss')
    }
    return back()
  }
  if (event.key === 'ArrowRight') return all[at]?.ariaHasPopup === 'menu' ? all[at].click() : undefined
  // Im Suchfeld schreiben die Tasten; Enter nimmt den ersten Treffer, die Pfeile führen in die Liste.
  const typing = event.target === field.value
  if (typing && event.key === 'Enter') {
    event.preventDefault()
    const hit = found.value[0]?.hits[0]
    // Enter nimmt nur dazu; zweimal gedrückt bleibt es gewählt.
    return hit && !taken(hit) ? take(hit) : undefined
  }
  if (typing && !['Tab', 'ArrowDown', 'ArrowUp'].includes(event.key)) return
  if (!typing && event.key === 'ArrowUp' && at === 0 && field.value) {
    event.preventDefault()
    return field.value.focus()
  }
  const action = menuKey(event, at, all.length, typing ? undefined : all.map((row) => row.textContent?.trim() ?? ''))
  if (action?.kind === 'leave') {
    event.preventDefault()
    props.anchor.focus()
    emit('dismiss')
  } else if (action?.kind === 'focus') {
    event.preventDefault()
    all[action.index]?.focus()
  }
}
// Am Handy öffnete der Fokus im Suchfeld die Bildschirmtastatur über dem Menü.
onMounted(() => (props.touch || props.first ? focusRow() : void nextTick(() => field.value?.focus())))
</script>

<template>
  <NativePopover :anchor="anchor" :width="touch ? 560 : 330" @dismiss="emit('dismiss')">
    <div class="mehr" :class="{ touch }" role="dialog" :aria-label="b.open" @keydown="keys">
      <label v-if="level === 'main'" class="suche">
        <Search aria-hidden="true" />
        <input ref="field" v-model="query" type="search" autocomplete="off" :aria-label="words.find.field" :placeholder="words.find.field" />
      </label>
      <p v-if="level === 'main' && query.trim() && !found.length" aria-hidden="true">{{ words.find.none(query.trim()) }}</p>
      <p class="visually-hidden" role="status">{{ !query.trim() ? '' : found.length ? words.find.hits(total) : words.find.none(query.trim()) }}</p>
      <ul v-if="level === 'inside'" class="schon" :aria-label="words.find.recent"><li v-for="one in inside" :key="one" class="truncate" :title="one">{{ one }}</li></ul>
      <div ref="list" role="menu" :aria-label="(level !== 'main' && groups[0]?.title) || b.open">
      <div v-if="level === 'main' && !query.trim()" class="schnell" role="group" :aria-label="words.quick.title">
        <button v-for="id in quick" :key="id" type="button" class="button" role="menuitem" tabindex="-1" @click="emit('quick', id)">{{ words.quick[id].name }}</button>
      </div>
      <button v-if="level !== 'main'" type="button" role="menuitem" tabindex="-1" class="button quiet zurueck" @click="back"><ArrowLeft aria-hidden="true" /> {{ b.back }}</button>
      <pre v-if="level === 'outgoing'">{{ outgoing }}</pre>
      <div v-for="group in groups" :key="group.title" role="group" :class="{ unten: !group.title && level === 'main' }" :aria-label="group.title || words.outgoing">
        <strong v-if="group.title" role="presentation">{{ group.title }}</strong>
        <button
          v-for="row in group.rows"
          :key="row.key"
          type="button"
          class="button quiet"
          tabindex="-1"
          :role="roleOf(row)"
          :data-key="row.key"
          :aria-checked="row.on"
          :aria-haspopup="row.into ? 'menu' : undefined"
          @click="press(row)"
        >
          <component :is="row.icon" v-if="row.icon" aria-hidden="true" />
          <span class="wort">{{ row.label }}</span>
          <span v-if="row.value" class="stand truncate" :title="row.value">{{ row.value }}</span>
          <ChevronRight v-if="row.into" class="leise" aria-hidden="true" />
          <Check v-else-if="row.on" aria-hidden="true" />
        </button>
      </div>
      </div>
    </div>
  </NativePopover>
</template>

<style scoped>
/* Was hinausgeht, bleibt sichtbar, auch wenn das Menü rollt. */
@media (min-height: 560px) {
  .unten {
    position: sticky;
    bottom: -6px;
    margin-inline: -6px;
    padding: 4px 6px 6px;
    background: var(--composer-background);
  }
}
.suche {
  position: sticky;
  z-index: 1;
  top: -6px;
  display: flex;
  align-items: center;
  gap: 9px;
  margin: -6px -6px 6px;
  padding: 4px 14px;
  color: var(--composer-label);
  background: var(--composer-background);
  border-bottom: 1px solid var(--composer-edge);
}
.suche svg {
  flex: none;
  width: 16px;
  height: 16px;
}
.suche input {
  flex: 1;
  min-width: 0;
  height: 32px;
  min-height: 0;
  padding: 0;
  color: var(--text);
  font: inherit;
  background: none;
  border: 0;
  box-shadow: none;
  outline: none;
}
.touch .suche input {
  height: 44px;
  font-size: 16px;
}
.suche:focus-within {
  border-bottom-color: var(--accent);
}
[role='group'].schnell + [role='group'] {
  margin-top: 0;
  padding-top: 0;
  border-top: 0;
}
.schnell {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 4px 2px 8px;
}
.schnell .button {
  height: 28px;
  min-height: 0;
  padding: 0 11px;
  font-size: var(--text-s);
  border-radius: 14px;
  outline-offset: -2px;
}
.touch .schnell {
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
}
.touch .schnell .button {
  flex: none;
  height: 44px;
  border-radius: 22px;
}
.mehr p {
  margin: 0;
  padding: 8px;
  color: var(--composer-label);
}
.schon {
  margin: 0 0 4px;
  padding: 4px 8px 8px;
  list-style: none;
  border-bottom: 1px solid var(--composer-edge);
}
.schon li {
  line-height: 1.8;
}
[role='group'] + [role='group'] {
  margin-top: 4px;
  padding-top: 4px;
  border-top: 1px solid var(--composer-edge);
}
strong {
  display: block;
  padding: 4px 8px;
  color: var(--composer-label);
  font-size: var(--text-s);
  font-weight: 400;
}
.button.quiet {
  display: flex;
  width: 100%;
  min-height: 32px;
  justify-content: flex-start;
  gap: 9px;
  padding: 4px 8px;
  color: var(--text);
  font-size: var(--text-m);
  text-align: left;
  outline-offset: -2px;
}
.touch .button.quiet {
  min-height: 44px;
}
.button svg {
  flex: none;
  width: 16px;
  height: 16px;
}
.button > svg:first-child,
.leise,
.stand {
  color: var(--composer-label);
}
.wort {
  flex: 1 1 auto;
  min-width: 0;
  overflow-wrap: anywhere;
  white-space: normal;
}
.stand {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 50%;
  font-size: var(--text-s);
}
pre {
  margin: 0;
  padding: 8px;
  font: inherit;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
