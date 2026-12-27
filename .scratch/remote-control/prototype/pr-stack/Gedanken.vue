<script setup lang="ts">
/** Ein Baum für beide Ansichten. Der Dialog ist die einzige Stelle mit Gesprächsinhalten. */
import { computed, ref, watch, nextTick, onMounted, useTemplateRef } from 'vue'
import { useClickdummy } from '@clickdummy/kit'
import {
  ListTree,
  Network,
  MessageSquare,
  GitPullRequest,
  ChevronRight,
  ChevronDown,
  CornerDownRight,
  Link2,
  Plus,
  X,
  ArrowLeft,
  GitBranch,
  Check
} from '@lucide/vue'
import ScreenHeader from '@src/renderer/src/phone/components/frame/ScreenHeader.vue'
import '@src/renderer/src/phone/phone.css'
import { sample, tree, type Note } from './baum'
import Karte from './Karte.vue'
import Pfad from './Pfad.vue'

const { state, isOn, load } = useClickdummy()
const data = sample()
if (isOn('lang')) data[3]!.title = 'Ein sparsamer Server für den Zugriff auf mehrere ausgewählte Projektordner'
if (isOn('ziel')) data.find((n) => n.id === '385')!.base = '384'
if (load)
  for (let i = 1; i <= 12; i++)
    data.push({
      id: 'extra' + i,
      parent: '384',
      title: 'Variante ' + i,
      thought: 'Wie funktioniert die Gerätefreigabe in diesem Entwurf?'
    })
const notes = ref(isOn('anfang') ? data.slice(0, 1) : data)
const selected = ref(isOn('anfang') ? 'start' : isOn('pfad') ? 'chat4' : '384')
const index = computed(() => tree(notes.value))
const here = computed(() => index.value.byId.get(selected.value)!)
const route = computed(() => index.value.path(selected.value))
const prs = computed(() => notes.value.filter((n) => n.branch).length)
const links = ref<string[][]>(
  isOn('anfang')
    ? []
    : [
        ['chat2', '383'],
        ['chat4', '386']
      ]
)
const related = computed(() =>
  notes.value.filter(
    (n) => n !== here.value && links.value.some((pair) => pair.includes(selected.value) && pair.includes(n.id))
  )
)
const linked = computed(() => links.value.flat())
const collapsed = ref(new Set<string>())
const rows = computed(() => {
  const result: { note: Note; depth: number; count: number; trail: boolean[] }[] = []
  function append(n: Note, trail: boolean[]) {
    const kids = index.value.children(n.id)
    result.push({ note: n, depth: trail.length, count: kids.length, trail })
    if (!collapsed.value.has(n.id)) kids.forEach((kid, i) => append(kid, [...trail, i < kids.length - 1]))
  }
  append(notes.value[0]!, [])
  return result
})
const list = useTemplateRef('list')
const focused = ref(isOn('pfad') && !isOn('anfang'))
const map = useTemplateRef('map')
const dialog = useTemplateRef('dialog')
const mode = ref<'read' | 'chat' | 'pr' | 'link'>('read')
const history = ref<string[]>([])
const title = ref(''),
  thought = ref('')
const base = computed(() => route.value.findLast((n) => n.branch))
const stack = computed(() => {
  const chain: Note[] = []
  let current = base.value
  while (current && !chain.includes(current)) {
    chain.unshift(current)
    current = current.base ? index.value.byId.get(current.base) : undefined
  }
  return chain
})
const slug = computed(
  () =>
    'feature/' +
    title.value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
)
const label = (n: Note) => (n.branch ? '#' + n.id : n.parent ? n.title : 'Erster Chat')
function reveal() {
  for (const n of route.value) collapsed.value.delete(n.id)
  nextTick(() => {
    list.value?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
    map.value?.center()
  })
}
function choose(n: Note) {
  selected.value = n.id
  reveal()
}
function open(n: Note) {
  if (dialog.value?.open) history.value.push(selected.value)
  else history.value = []
  choose(n)
  mode.value = 'read'
  nextTick(() => {
    if (!dialog.value?.open) dialog.value?.showModal()
    dialog.value?.scrollTo(0, 0)
  })
}
function visit(n: Note) {
  if (dialog.value?.open && n.id === selected.value) return
  const previous = selected.value
  const fromTree = !dialog.value?.open
  open(n)
  if (fromTree && previous !== n.id) history.value.push(previous)
}
const previousNote = computed(() => index.value.byId.get(history.value.at(-1) ?? ''))
function back() {
  if (mode.value !== 'read') {
    mode.value = 'read'
    return
  }
  const previous = history.value.pop()
  if (previous) {
    choose(index.value.byId.get(previous)!)
    dialog.value?.scrollTo(0, 0)
  } else dialog.value?.close()
}
function compose(kind: 'chat' | 'pr') {
  title.value = ''
  thought.value = ''
  mode.value = kind
}
const nextPR = computed(() => String(1 + Math.max(388, ...notes.value.map((n) => Number(n.id) || 0))))
const branchName = computed(() =>
  notes.value.some((n) => n.branch === slug.value) || slug.value === 'feature/'
    ? 'feature/entwurf-' + nextPR.value
    : slug.value
)
function create() {
  if (!title.value.trim() || !thought.value.trim()) return
  const isPR = mode.value === 'pr'
  const id = isPR ? nextPR.value : 'chat-' + notes.value.length
  const branch = branchName.value
  notes.value.push({
    id,
    parent: selected.value,
    title: title.value.trim(),
    thought: thought.value.trim(),
    ...(isPR ? { branch, base: base.value?.id ?? 'main' } : {})
  })
  dialog.value?.close()
  choose(notes.value.at(-1)!)
}
function toggle(id: string) {
  if (collapsed.value.has(id)) collapsed.value.delete(id)
  else {
    if (route.value.some((n) => n.id === id)) selected.value = id
    collapsed.value.add(id)
  }
}
function toggleLink(n: Note) {
  const pair = links.value.find((p) => p.includes(n.id) && p.includes(selected.value))
  if (pair) links.value.splice(links.value.indexOf(pair), 1)
  else links.value.push([selected.value, n.id])
}
onMounted(reveal)
watch(state, reveal)
</script>
<template>
  <main class="remote">
    <ScreenHeader title="Gedankenbaum" root>
      {{ notes.length - prs }} {{ notes.length - prs === 1 ? 'Chat' : 'Chats' }} · {{ prs }} PRs
      <template #end>
        <button class="switch" :aria-pressed="state === 'liste'" @click="state = 'liste'"><ListTree />Liste</button>
        <button class="switch" :aria-pressed="state === 'karte'" @click="state = 'karte'"><Network />Karte</button>
      </template>
    </ScreenHeader>
    <nav aria-label="Herkunft">
      <Pfad :nodes="route" @visit="visit" />
      <button
        v-if="state === 'karte' && notes.length > 1"
        class="isolate"
        :aria-pressed="focused"
        @click="focused = !focused"
      >
        {{ focused ? 'Alle Zweige' : 'Nur Pfad' }}
      </button>
    </nav>
    <div v-if="state === 'liste'" ref="list" class="entries">
      <div class="column">
        <div
          v-for="{ note, depth, count, trail } in rows"
          :key="note.id"
          class="entry"
          :class="{ active: selected === note.id, lit: route.includes(note) }"
        >
          <div class="lines" aria-hidden="true" :class="{ deep: depth > 5 }">
            <i
              v-for="(continues, i) in trail.slice(-5)"
              :key="i"
              :class="{ continues, elbow: i === Math.min(depth, 5) - 1 }"
            ></i>
          </div>
          <div class="track">
            <span v-if="count && !collapsed.has(note.id)" class="below" />
            <button
              v-if="count"
              :aria-expanded="!collapsed.has(note.id)"
              :aria-label="note.title + ' – Zweig'"
              @click="toggle(note.id)"
            >
              <ChevronRight v-if="collapsed.has(note.id)" /><ChevronDown v-else />
            </button>
            <span v-else class="end"></span>
          </div>
          <button :aria-current="selected === note.id ? 'location' : undefined" class="note" @click="open(note)">
            <span class="kind">
              <GitPullRequest v-if="note.branch" /><MessageSquare v-else />
              {{ note.branch ? '#' + note.id + ' · Entwurf' : note.parent ? 'Chat' : 'Erster Chat' }}
              <span v-if="collapsed.has(note.id)" class="folded"
                >+{{ notes.filter((n) => n !== note && index.path(n.id).includes(note)).length }}</span
              >
              <Link2 v-if="linked.includes(note.id)" aria-label="Mit Querverweis" />
            </span>
            <strong>{{ note.title }}</strong>
            <span class="gist">{{ note.thought }}</span>
          </button>
        </div>
      </div>
    </div>
    <Karte
      v-else
      ref="map"
      :notes="focused ? route : notes"
      :focused="focused"
      :selected="selected"
      :route="route.map((n) => n.id)"
      :links="linked"
      @open="open"
    />
    <dialog ref="dialog" aria-labelledby="heading" @click.self="dialog?.close()" @close="reveal">
      <article>
        <div class="bar">
          <button v-if="mode !== 'read'" aria-label="Zurück" @click="back"><ArrowLeft /></button>
          <span class="context">{{
            here.branch ? 'PR #' + here.id + ' · Entwurf' : here.parent ? 'Chat' : 'Erster Chat'
          }}</span>
          <Pfad compact :nodes="route" :read-only="mode !== 'read'" @visit="visit" />
          <button aria-label="Schließen" @click="dialog?.close()"><X /></button>
        </div>
        <template v-if="mode === 'read'">
          <button v-if="previousNote" class="return-link" @click="back">
            <ArrowLeft />Zurück zu {{ previousNote.branch ? '#' + previousNote.id : previousNote.title }}
          </button>
          <h2 id="heading">{{ here.title }}</h2>
          <p
            class="lead"
            v-if="
              here.branch &&
              here.base !==
                index
                  .path(here.id)
                  .slice(0, -1)
                  .findLast((n) => n.branch)?.id &&
              here.id !== '372' &&
              here.base !== 'main'
            "
          >
            Git-Basis geändert
          </p>
          <button v-if="here.parent" class="source" @click="open(index.byId.get(here.parent)!)">
            <CornerDownRight />Aus {{ label(index.byId.get(here.parent)!) }}<ChevronRight />
          </button>
          <div v-if="here.branch" class="basis">
            <GitBranch />
            <div>Branch · {{ here.branch }}<br />Git-Basis · {{ here.base === 'main' ? 'main' : '#' + here.base }}</div>
          </div>
          <div v-if="stack.length > 1" class="stack" aria-label="PR-Stack">
            <span>PR-Stack</span>
            <template v-for="(node, i) of stack" :key="node.id">
              <ChevronRight v-if="i" />
              <button :disabled="node.id === selected" @click="open(node)">#{{ node.id }}</button>
            </template>
          </div>
          <section>
            <h3>Unterhaltung</h3>
            <p class="question">{{ here.thought }}</p>
            <p v-if="here.reply" class="talk">{{ here.reply }}</p>
          </section>
          <section v-if="index.children(selected).length">
            <h3>Abzweigungen</h3>
            <button v-for="n in index.children(selected)" :key="n.id" class="jump" @click="open(n)">
              <GitPullRequest v-if="n.branch" /><MessageSquare v-else />{{ n.branch ? '#' + n.id + ' · ' : ''
              }}{{ n.title }}<ChevronRight />
            </button>
          </section>
          <section v-if="notes.length > 1">
            <button class="jump add" @click="mode = 'link'"><Link2 />Querverweise <Plus /></button>
            <button v-for="n in related" :key="n.id" class="jump" @click="open(n)">
              {{ n.title }}<ChevronRight />
            </button>
          </section>
          <footer>
            <button class="button" @click="compose('chat')">Chat abzweigen</button>
            <button class="button primary" @click="compose('pr')">
              {{ here.branch ? 'PR abzweigen' : 'PR erstellen' }}
            </button>
          </footer>
        </template>
        <template v-else-if="mode === 'link'">
          <h2 id="heading">Querverweise</h2>
          <p>{{ here.title }}</p>
          <button
            v-for="n in notes.filter((n) => n !== here)"
            :key="n.id"
            class="jump"
            :aria-pressed="related.includes(n)"
            @click="toggleLink(n)"
          >
            {{ n.branch ? '#' + n.id + ' · ' : '' }}{{ n.title }}<Check v-if="related.includes(n)" /><Plus v-else />
          </button>
          <footer><button class="button primary" @click="back">Fertig</button></footer>
        </template>
        <form v-else @submit.prevent="create">
          <h2 id="heading">{{ mode === 'pr' ? 'Neuer Draft-PR' : 'Neuer Chat' }}</h2>
          <p>Aus „{{ here.title }}“</p>
          <label>Titel<input v-model="title" maxlength="80" required /></label>
          <label>Kerngedanke<textarea v-model="thought" maxlength="160" rows="3" required /></label>
          <div v-if="mode === 'pr'" class="preview">
            Minimap · Öffentlich<br />Basis {{ base ? '#' + base.id + ' · ' + base.branch : 'main' }} <br />Branch
            {{ branchName }}
          </div>
          <footer>
            <button class="button" type="button" @click="back">Abbrechen</button
            ><button class="button primary" :disabled="!title.trim() || !thought.trim()">
              {{ mode === 'pr' ? 'Draft-PR anlegen' : 'Abzweigen' }}
            </button>
          </footer>
        </form>
      </article>
    </dialog>
  </main>
</template>
<style scoped>
.remote {
  display: flex;
  flex-direction: column;
  height: 100dvh;
  background: var(--base);
  color: var(--text);
  font-size: var(--text-reader);
}
.remote :deep(.top) {
  padding-block: 10px;
}
button {
  color: inherit;
  background: transparent;
  cursor: pointer;
  border: none;
  font: inherit;
  text-align: left;
}
button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -3px;
}
svg {
  width: 18px;
  height: 18px;
  flex: none;
}
.switch,
.return-link,
.bar button,
.jump,
.source,
.basis {
  display: flex;
  align-items: center;
  gap: 7px;
  min-height: 44px;
}
.switch {
  padding: 0 15px;
  font-size: var(--text-base);
}
.remote :deep(.capsule) .switch[aria-pressed='true'] {
  background: var(--selected);
  color: var(--accent);
}
nav,
.kind,
.bar,
footer {
  display: flex;
  align-items: center;
}
nav {
  border-block: 1px solid var(--line);
  background: var(--sidebar);
  padding: 0 6px;
  min-width: 0;
  flex: none;
}
.isolate {
  min-height: 44px;
  font-size: var(--text-m);
  padding: 0 10px;
  border-left: 1px solid var(--line-strong);
  color: var(--accent);
  white-space: nowrap;
  flex: none;
}
.isolate[aria-pressed='true'] {
  background: var(--selected);
  border-radius: var(--radius-l);
  border-color: transparent;
}
.return-link,
.source,
.add,
.jump:hover {
  color: var(--accent);
}
.return-link {
  font-size: var(--text-base);
  padding: 0;
  margin-bottom: 6px;
  max-width: 100%;
}
.context {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}
.entries {
  min-height: 0;
  flex: 1;
  overflow: auto;
  scroll-padding-block: 12px 64px;
}
.column {
  max-width: 660px;
  margin: 0 auto;
  padding: 10px 12px 80px;
}
.entry {
  display: flex;
  position: relative;
}
.track {
  width: 44px;
  flex: none;
  position: relative;
}
.track button {
  display: grid;
  place-items: center;
  position: absolute;
  inset: 5px 0 auto;
  height: 44px;
  width: 44px;
  color: var(--muted);
  padding: 0;
  z-index: 1;
}
.track button svg {
  background: var(--base);
  border: 1px solid var(--line-strong);
  border-radius: 50%;
  width: 22px;
  height: 22px;
  padding: 2px;
}
.end {
  position: absolute;
  top: 23px;
  left: 18px;
  background: var(--line-hover);
  height: 8px;
  width: 8px;
  border-radius: 50%;
}
.lines {
  display: flex;
  flex: none;
}
.lines i {
  width: 18px;
  position: relative;
}
.lines.deep i:last-child {
  width: 0;
}
.lines.deep i.elbow:after {
  display: none;
}
.lines i:before,
.below {
  content: '';
  position: absolute;
  left: 21px;
  width: 2px;
  top: 0;
  bottom: 0;
  background: var(--line-strong);
}
.lines i:not(.continues):not(.elbow):before {
  display: none;
}
.lines i.elbow:after {
  content: '';
  position: absolute;
  top: 10px;
  left: 21px;
  width: 18px;
  height: 18px;
  border-left: 2px solid var(--line-strong);
  border-bottom: 2px solid var(--line-strong);
  border-bottom-left-radius: 12px;
}
.lines i.elbow:not(.continues):before {
  bottom: auto;
  height: 14px;
}
.lines.deep i.elbow:not(.continues):before {
  height: 27px;
}
.lines.deep i:nth-last-child(2) {
  width: calc(2 * var(--indent));
}
.lines {
  --indent: 18px;
}
.below {
  top: 29px;
}
.lit .below,
.lit .lines i.elbow:before,
.lit .end {
  background: var(--line-accent);
}
.lit .track button svg,
.lit .lines i.elbow:after {
  border-color: var(--line-accent);
  color: var(--accent);
}
.note {
  flex: 1;
  min-width: 0;
  display: grid;
  gap: 4px;
  padding: 9px 12px 12px;
  margin: 0 0 2px;
  border-radius: var(--radius-l);
}
.kind {
  font-size: var(--text-m);
  gap: 6px;
  min-height: 18px;
  color: var(--muted);
}
.kind svg {
  width: 15px;
  height: 15px;
}
.kind svg:last-child:not(:first-child) {
  margin-left: auto;
}
.note strong {
  font-size: var(--text-l);
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.gist {
  font-size: var(--text-base);
  line-height: 1.4;
  color: var(--muted);
  overflow-wrap: anywhere;
}
.note:hover,
.jump:hover {
  background: var(--hover);
}
.active .note {
  background: var(--selected);
}
.active .kind,
.folded {
  color: var(--accent);
}
dialog {
  background: var(--surface);
  color: var(--text);
  margin: auto;
  width: min(460px, 100%);
  max-width: 100%;
  padding: 0;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-xl);
  max-height: 90dvh;
  overflow: auto;
}
dialog::backdrop {
  background: var(--backdrop);
}
article {
  padding: 0 20px;
  overflow-wrap: anywhere;
}
.bar,
footer {
  position: sticky;
  z-index: 2;
  background: var(--surface);
  gap: 8px;
}
.bar {
  top: 0;
  min-height: 56px;
  color: var(--muted);
  font-size: var(--text-base);
}
.bar button {
  justify-content: center;
  width: 44px;
}
.bar button:last-child {
  flex: none;
  margin-right: -10px;
}
h2,
h3,
p {
  margin: 0;
  line-height: 1.45;
}
h2 {
  font-size: var(--text-page);
}
h3,
.add {
  font-size: var(--text-base);
  font-weight: 600;
  color: var(--muted);
}
h3 {
  margin-bottom: 8px;
}
p {
  margin-top: 5px;
}
.lead {
  color: var(--muted);
}
section {
  border-top: 1px solid var(--line);
  padding-block: 14px;
  margin-top: 8px;
}
.question {
  padding: 10px 12px;
  border-radius: var(--radius-l);
  background: var(--selected);
  margin: 8px 0 12px 24px;
}
.stack > span {
  color: var(--muted);
  font-size: var(--text-m);
  margin-right: 4px;
}
.stack {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  font-size: var(--text-base);
}
.stack button {
  padding: 0 6px;
  min-height: 44px;
  color: var(--accent);
}
.stack button:disabled {
  color: var(--text);
  font-weight: 600;
  cursor: default;
}
.stack svg {
  color: var(--muted);
  width: 12px;
}
.talk,
.preview {
  font-size: var(--text-reader);
  line-height: 1.55;
}
.preview,
.basis,
.source {
  font-size: var(--text-base);
  color: var(--muted);
}
.basis {
  overflow-wrap: anywhere;
}
.preview {
  margin-top: 12px;
}
.jump {
  width: 100%;
  padding: 6px 0;
  line-height: 1.4;
}
.jump svg:last-child {
  margin-left: auto;
}
footer {
  bottom: 0;
  padding: 14px 0 max(env(safe-area-inset-bottom), 16px);
}
footer button {
  flex: 1;
  padding-inline: 8px;
}
label {
  display: grid;
  margin-top: 16px;
  gap: 6px;
  color: var(--muted);
  font-size: var(--text-base);
}
input,
textarea {
  width: 100%;
  padding: 12px;
  box-sizing: border-box;
  font: inherit;
  font-size: var(--text-l);
  color: var(--text);
  background: var(--base);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-l);
}
@media (max-width: 540px) {
  dialog {
    margin: auto 0 0;
    border-radius: var(--radius-xl) var(--radius-xl) 0 0;
  }
  .column {
    padding-inline: 3px 10px;
  }
  .switch {
    padding: 0 11px;
  }
  .lines {
    --indent: 12px;
  }
  .lines i {
    width: 12px;
  }
  .lines i.elbow:after {
    width: 12px;
  }
  article {
    padding: 0 14px;
  }
  footer {
    padding-bottom: max(58px, env(safe-area-inset-bottom));
  }
  footer .button {
    font-size: var(--text-base);
    white-space: normal;
    text-align: center;
  }
}
@media (max-width: 350px) {
  .switch {
    padding-inline: 8px;
    gap: 4px;
  }
  .switch svg {
    display: none;
  }
}
</style>
