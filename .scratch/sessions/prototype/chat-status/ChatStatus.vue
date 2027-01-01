<script setup lang="ts">
/**
 * Entwurf (sessions/129): Seitenleiste, Übersicht und geöffneter Chat mit denselben fünf Wörtern. Kachel, Tabelle,
 * Zähler, Zeilen des Baums und Kopf des Chats sind die Komponenten der App; neu sind Wörter, Farben und Reihenfolge.
 */
import { computed, ref, shallowRef, watch } from 'vue'
import { useClickdummy } from '@clickdummy/kit'
import { currentLanguage, useMessages } from '@src/renderer/src/composables/use-i18n'
import AppIcon from '@src/renderer/src/components/ui/AppIcon.vue'
import NativeChatIdentity from '@src/renderer/src/components/sessions/NativeChatIdentity.vue'
import SessionOverviewTable from '@src/renderer/src/components/sessions/SessionOverviewTable.vue'
import SessionTile from '@src/renderer/src/components/sessions/SessionTile.vue'
import SessionTreeRow from '@src/renderer/src/components/sessions/SessionTreeRow.vue'
import StatusCounts from '@src/renderer/src/components/sessions/StatusCounts.vue'
import type { TreeNode, TreeRow } from '@src/renderer/src/sessions/session-tree'
import type { RasterTile } from '@src/renderer/src/sessions/raster-tiles'
import type { Session, SessionStatus } from '@src/shared/session'
import { asSession, chats, manyChats, OLDER_MS, type DraftChat } from './daten'
import { shown, useDraftWords, type DraftStatus } from './woerter'

const workbench = useClickdummy()
const { state } = workbench
const today = state.value === 'heute'
// „Heute“ und der Entwurf teilen sich einen Katalog: Der Wechsel zwischen beiden lädt neu.
watch(state, (next) => (next === 'heute') !== today && location.reload())
const words = useDraftWords(currentLanguage(), today)
const t = useMessages()
const now = Date.now()

const all = ref<DraftChat[]>(workbench.load ? manyChats() : chats())
if (workbench.isOn('terminal-wartet'))
  for (const one of all.value) if (one.terminal && one.state === 'free') one.state = 'waiting'
if (today)
  for (const one of all.value) {
    if (one.state === 'waiting') one.state = one.gone ? ('ended' as DraftStatus) : 'free'
    if (one.state === 'unclear') one.state = 'free'
  }

/** Die Reihenfolge der Übersicht: was dich braucht, neue Antworten, laufende, gelesene. */
const rank: Record<DraftStatus, number> = { 'needs-you': 0, unclear: 0, free: 1, running: 2, waiting: 3 }
const order = shallowRef<string[]>([])
/** Nur beim Betreten: Wird etwas gelesen, während die Übersicht offen ist, bleibt jede Karte an ihrem Platz. */
function arrange(): void {
  order.value = [...all.value]
    .sort((a, b) => rank[a.state] - rank[b.state] || (a.state === 'unclear' ? 1 : 0) - (b.state === 'unclear' ? 1 : 0) || a.ago - b.ago)
    .map(({ id }) => id)
}
arrange()

const open = ref<string>()
const current = computed(() => all.value.find(({ id }) => id === open.value))
const filter = ref<DraftStatus[]>([])
const olderShown = ref(false)
const table = ref(false)

function read(id: string): void {
  const one = all.value.find((chat) => chat.id === id)
  if (!today && one?.state === 'free') one.state = 'waiting'
}
let timers: number[] = []
const later = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms))
function show(id: string): void {
  open.value = id
  later(900, () => open.value === id && read(id))
}
function back(): void {
  open.value = undefined
  arrange()
}
watch(
  state,
  (name) => {
    timers.forEach(clearTimeout)
    timers = []
    open.value = undefined
    table.value = name === 'tabelle'
    if (name === 'chat-bereit') open.value = 'c3'
    if (name === 'chat-unklar') open.value = 'c2'
    if (name === 'gelesen') ['c3', 'c4'].forEach((id, n) => later(1500 + n * 900, () => read(id)))
  },
  { immediate: true }
)

const isOlder = (one: DraftChat) => one.state === 'waiting' && one.ago > OLDER_MS
const isEnded = (one: DraftChat) => (one.state as string) === 'ended'
const ordered = computed(() => order.value.map((id) => all.value.find((one) => one.id === id)!))
const ownUnclear = workbench.isOn('unklar-eigen')
/** Unter welchem Zähler ein Chat steht: ein unklarer bei „braucht dich“. */
const countedAs = (one: DraftChat): DraftStatus => (one.state === 'unclear' && !ownUnclear ? 'needs-you' : one.state)
const counts = computed(() => {
  const kinds: DraftStatus[] = ['needs-you', ...(ownUnclear ? (['unclear'] as const) : []), 'free', 'running', ...(today ? [] : (['waiting'] as const))]
  return kinds.map((status) => ({
    status: shown(status),
    count: all.value.filter((one) => countedAs(one) === status).length
  }))
})
const matching = computed(() =>
  ordered.value.filter((one) => !isEnded(one) && (!filter.value.length || filter.value.includes(countedAs(one))))
)
const older = computed(() => matching.value.filter(isOlder))
const visible = computed(() => matching.value.filter((one) => !isOlder(one) || olderShown.value))
const tiles = computed((): RasterTile[] =>
  visible.value.map((one) => ({ key: one.id, session: asSession(one, now), provisional: false }))
)
const endedCount = computed(() => all.value.filter(isEnded).length)
function toggle(status: SessionStatus): void {
  const key = status as DraftStatus
  filter.value = filter.value.includes(key) ? [] : [key]
}

/** Der Baum: Gruppen, darunter ihre Chats in fester Folge, ältere zusammengefasst; unten die Terminals. */
const treeRows = computed((): TreeRow<Session>[] => {
  const rows: TreeRow<Session>[] = []
  // Ohne Art: Sonst stünde hinter jedem Chat noch „Agenten-Session“ und verdrängte den Titel.
  const inTree = (one: DraftChat): Session => ({ ...asSession(one, now), ...(today ? {} : { kind: undefined }) })
  const add = (node: TreeNode<Session>, depth: number, expanded?: boolean) =>
    rows.push({ node, depth, expanded, siblings: 1, position: 1 } as TreeRow<Session>)
  for (const group of ['Anmeldung', 'Export', 'Ohne Ticket']) {
    const members = all.value.filter(({ feature }) => feature === group)
    const fold = members.filter((one) => isOlder(one) || isEnded(one))
    add({ kind: 'feature', key: group, feature: group, title: group, activity: undefined, children: [] }, 0, true)
    for (const one of members.filter((chat) => !fold.includes(chat)))
      add({ kind: 'session', key: one.id, session: inTree(one), title: one.title, children: [] }, 1)
    const children = fold.map((one) => ({
      kind: 'session' as const, key: one.id, session: inTree(one), title: one.title, children: []
    }))
    if (fold.length) add({ kind: 'fold', key: `${group}-fold`, children }, 1, false)
  }
  const shell = (id: string, title: string, ended: boolean) =>
    add({ kind: 'shell', key: id, shell: { id, title, ended, agent: 'claude' }, title, children: [] }, 1)
  add({ kind: 'terminals', key: 'terminals', title: t.value.sidebar.shells.group, activity: undefined, children: [] }, 0, true)
  shell('s1', 'npm run dev', false)
  shell('s2', 'npm test', true)
  return rows
})
function pick(row: TreeRow<Session>): void {
  if (row.node.kind === 'session') show(row.node.key)
}
</script>

<template>
  <div class="fenster" :class="{ graustufen: workbench.isOn('graustufen') }">
    <nav class="leiste side-panel" :aria-label="words.chats">
      <h2>{{ today ? t.environment.view.sessions : words.chats }}</h2>
      <ul role="tree" :aria-label="words.chats">
        <SessionTreeRow
          v-for="row in treeRows"
          :key="row.node.key"
          :row="row"
          :active="false"
          :current="row.node.key === open"
          @click="pick(row)"
        />
      </ul>
    </nav>
    <main v-if="!current" class="uebersicht">
      <div class="overview-title">
        <h1 class="page-title">{{ today ? t.environment.view.sessions : words.chats }}</h1>
        <div class="list-buttons">
          <button v-if="today" type="button" class="button">
            <AppIcon name="history" /> {{ t.environment.view.ended(endedCount) }}
          </button>
          <button type="button" class="button"><AppIcon name="archive" /> {{ t.environment.view.archive(4) }}</button>
        </div>
      </div>
      <div class="steuerung">
        <StatusCounts
          :counts="counts"
          :status-filter="filter.map(shown)"
          @toggle="toggle"
          @show-all="filter = []"
        />
        <div class="segmented" role="group" :aria-label="t.environment.view.sessionsLayout.label">
          <button type="button" :aria-pressed="!table" @click="table = false">
            <AppIcon name="cards" class="small" /> {{ t.environment.view.sessionsLayout.cards }}
          </button>
          <button type="button" :aria-pressed="table" @click="table = true">
            <AppIcon name="table" class="small" /> {{ t.environment.view.sessionsLayout.table }}
          </button>
        </div>
      </div>
      <SessionOverviewTable v-if="table" :tiles="tiles" @open="(tile) => show(tile.key)" />
      <div v-else class="raster">
        <SessionTile v-for="tile in tiles" :key="tile.key" :session="tile.session" @open="show(tile.key)" />
      </div>
      <button v-if="older.length" type="button" class="button quiet aeltere" :aria-expanded="olderShown" @click="olderShown = !olderShown">
        <AppIcon name="history" /> {{ words.older(older.length) }}
      </button>
    </main>
    <main v-else class="chat">
      <header>
        <button type="button" class="icon-button" :aria-label="t.inbox.back" :title="t.inbox.back" @click="back">←</button>
        <NativeChatIdentity
          :session-id="asSession(current, now).id"
          :title="current.title"
          :status="shown(current.state)"
          :provider-id="current.provider"
        />
      </header>
      <p class="nachricht">{{ current.last }}</p>
    </main>
  </div>
</template>

<style>
/* Neu neben status.css: Gelesen ist grau wie Text, unklar gelb wie alles, was dich braucht. */
.status-waiting {
  --status-color: var(--muted);
}
.status-unclear {
  --status-color: var(--amber);
}
.session.status-unclear {
  --frame: var(--amber-line-strong);
}
/* Gelesen tritt zurück, im Baum wie heute eine beendete Session. */
.row.status-waiting .title {
  color: var(--muted);
}
</style>
<style scoped>
.fenster {
  display: grid;
  grid-template-columns: 252px minmax(0, 1fr);
  height: 100vh;
  background: var(--base);
}
.graustufen {
  filter: grayscale(1);
}
.leiste {
  padding: 12px 8px;
  overflow: auto;
  border-right: 1px solid var(--line);
  background: var(--sidebar);
}
.leiste h2 {
  margin: 0 8px 8px;
  font-size: var(--text-s);
}
/* Der Kopf der Übersicht steht in der App in einer Zeile (OverviewTop.vue). */
.overview-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
}
.list-buttons {
  display: flex;
  gap: 8px;
}
.leiste ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
main {
  min-width: 0;
  overflow: auto;
  container-type: inline-size;
}
.uebersicht {
  padding: 28px clamp(14px, 3.2vw, 34px) 36px;
}
.steuerung {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  margin: 14px 0 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line);
}
.steuerung :deep(.counts) {
  margin: 0;
  padding: 0;
  border: 0;
}
.segmented button {
  font-size: var(--text-s);
  font-weight: 600;
}
.raster {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(360px, 100%), 1fr));
  grid-auto-rows: minmax(200px, auto);
  gap: 14px;
}
.aeltere {
  margin-top: 14px;
}
.chat header {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 12px;
  border-bottom: 1px solid var(--line);
}
.nachricht {
  max-width: 720px;
  margin: 32px auto;
  padding: 0 20px;
}
@media (max-width: 760px) {
  .fenster {
    grid-template-columns: minmax(0, 1fr);
  }
  .leiste {
    display: none;
  }
}
</style>
