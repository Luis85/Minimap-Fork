<script setup lang="ts">
/**
 * Die Übersicht der Umgebung (aus EnvironmentView.vue, app-rahmen/51): Zähler mit
 * Filter, das Raster mit „Neue Session“ und den Kacheln und der Fokus darin. Hinter
 * Vollbild und Seiten bleibt sie stehen, nur unsichtbar: So behält das Raster seinen
 * Stand, und die Kacheln samt Terminals behalten Platz und Größe. In der Ansicht eines
 * Worktrees oder des Hauptordners zeigt dasselbe Raster nur deren Sessions
 * (worktree-management/09, Q28, Q29), gleich unter dem Kopf, „braucht dich“ zuerst,
 * darunter seine Abschnitte zum Zuklappen (29).
 */
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { useItemDetail } from '../../composables/use-item-detail'
import { newSessionWorktreeOf } from '../../composables/use-quick-start-here'
import InboxAttentionLinks from '../agent-inbox/InboxAttentionLinks.vue'
import { gridKeyOf, nextTile } from '../../sessions/grid-navigation'
import {
  hasId,
  rasterPlaces,
  rasterTiles,
  tileAction,
  type RasterTile,
  type TileSession
} from '../../sessions/raster-tiles'
import { clearsFilterOn, countsShown, isFilteredOut, statusCounts } from '../../sessions/status-filter'
import { sessionsIn, shellsIn } from '../../sessions/worktree-list'
import { pathPlatformFor } from '../../../../shared/path-containment'
import { api } from '../../app/api'
import { useNewSessionStore } from '../../stores/new-session'
import { useSessionsStore } from '../../stores/sessions'
import { useSettingsStore } from '../../stores/settings'
import { useShellsStore } from '../../stores/shells'
import { useTerminalsStore } from '../../stores/terminals'
import { useViewStore } from '../../stores/view'
import { useWorktreesStore } from '../../stores/worktrees'
import NewSessionCard from './NewSessionCard.vue'
import RasterTop from './RasterTop.vue'
import RasterNotice from '../frame/RasterNotice.vue'
import SessionTile from './SessionTile.vue'
import SessionOverviewTable from './SessionOverviewTable.vue'
import TerminalOverviewTable from './TerminalOverviewTable.vue'
import ShellTile from '../terminal/ShellTile.vue'
import WorktreeDetails from './WorktreeDetails.vue'
import WorktreeEnded from './WorktreeEnded.vue'
import OverviewFilterRow from './OverviewFilterRow.vue'
import SessionFilterNoMatch from './SessionFilterNoMatch.vue'
import { useSessionFilters } from '../../stores/session-filters'
import { sortedSessions } from '../../sessions/session-identity'
import type { SessionId } from '../../../../shared/brands'

const props = defineProps<{ hidden: boolean; environmentPath: string }>()
const emit = defineEmits<{
  /** Aus der Ansicht eines Worktrees ins ganze Raster („◀“ in WorktreeTop.vue). */
  /** „Workspace öffnen“ (app-rahmen/43): Die Umgebung setzt den Fokus in ihr Feld. */
  openLayout: []
  /** Die Stelle einer Kachel für das Terminal ihrer Session (`SessionTile.vue`). */
  slot: [sessionId: SessionId, element: HTMLElement | undefined]
  /** Die Stelle einer Shell-Kachel für ihr Terminal (`ShellTile.vue`, terminal/42). */
  shellSlot: [shellId: string, element: HTMLElement | undefined]
}>()

const store = useSessionsStore()
const settings = useSettingsStore()
const terminals = useTerminalsStore()
const shells = useShellsStore()
const newSessions = useNewSessionStore()
const mainView = useViewStore()
const worktrees = useWorktreesStore()
const { openSession } = useItemDetail()
const overview = ref<HTMLElement>()
const rasterTop = useTemplateRef('rasterTop')
let overviewFocus: HTMLElement | undefined

// Terminals hängen in der Reihenfolge des Rasters an (`attach-queue.ts`).
watch(
  () => (store.inRaster ?? []).map(({ id }) => id),
  (ids) => terminals.setTileOrder(ids),
  { immediate: true }
)

/** Die Kacheln des Rasters, mit der startenden Session an ihrem späteren Platz. */
const filters = useSessionFilters()
const arranged = computed(() =>
  store.inRaster === undefined
    ? []
    : rasterTiles({
        sessions: store.inRaster,
        all: store.sessions ?? [],
        newSession: terminals.newSession,
        builds: terminals.builds
      })
)

/** Der gezeigte Worktree oder Hauptordner; ohne ihn das ganze Raster (worktree-management/09). */
const worktreeShown = computed(() => mainView.overviewWorktree)
/** Die Kacheln aller Worktrees, gruppiert; in der Ansicht eines Worktrees immer nach Status: „braucht dich“ zuerst (worktree-management/29). */
const tiles = computed(() =>
  sortedSessions(arranged.value, worktreeShown.value ? 'default' : filters.group, (tile) => tile.session)
)
/** Die Kacheln mit der Karte „Neue Session“ an ihrem Platz. */
const places = computed(() => rasterPlaces(tiles.value, !!worktreeShown.value))
const tableMode = computed(() => !worktreeShown.value && settings.values.sessionsLayout === 'table')

// Eine Wahl im anderen Fenster darf den Fokus nicht in einer ausgeblendeten Zeile lassen.
watch(tableMode, async () => {
  const previous = document.activeElement
  if (!previous?.closest('.raster > article, .overview-table') || !overview.value?.contains(previous)) return
  await nextTick()
  if (document.activeElement === document.body || document.activeElement === previous) {
    focusLayout()
  }
})

function focusLayout(): void {
  overview.value?.querySelector<HTMLElement>('.view-switch [aria-pressed="true"]')?.focus()
}

/** In der Ansicht eines Worktrees bleiben die Kacheln der anderen nur unsichtbar, samt Terminal. */
function outsideWorktree(session: TileSession): boolean {
  const shown = worktreeShown.value
  return !!shown && (session.worktree ?? null) !== shown.path
}

/** Der Status aus Zählern und Menü „Filtern“, ein Filter für beide (app-rahmen/74, Entscheidung 18). */
const statusFilter = computed(() => filters.selection.status ?? [])
/** Verborgen, samt Terminal: vom Filter oder, in der Ansicht eines Worktrees, aus einem anderen. */
const tileHidden = (session: TileSession): boolean =>
  isFilteredOut(statusFilter.value, session) || outsideWorktree(session) || !filters.acceptsIdentity(session)
/** In der Ansicht eines Worktrees die Terminals, die dort starten; die anderen bleiben nur unsichtbar, samt Terminal. */
const shellsShown = computed(() => {
  const shown = worktreeShown.value
  if (!shown) return undefined
  const roots = worktrees.worktrees.map((one) => one.path)
  return new Set(shellsIn(shells.shells, shown.path, roots, pathPlatformFor(api.host.id)).map((shell) => shell.id))
})
/** Wo „Neue Session“ startet: im gezeigten Worktree, `NO_WORKTREE` im Hauptordner (Q29), leer im ganzen Raster. */
const newSessionWorktree = computed(() => newSessionWorktreeOf(worktreeShown.value))
/** Die Sessions sind gelesen, und keine steht im Raster. */
const rasterEmpty = computed(() => !!store.sessions && !tiles.value.length && !shells.shells.length)
/** Nur die Karte steht da, auch wenn die Sessions anderer Worktrees nur verborgen sind: Sie braucht keine hohe Zeile. */
const onlyCard = computed(
  () =>
    rasterEmpty.value ||
    (!!worktreeShown.value && !!store.sessions && !visibleTiles.value.length && !visibleShells.value.length)
)
/** Die Zeile der Filter: in der Ansicht eines Worktrees nur, solange einer gesetzt ist. */
const showFilterRow = computed(() => filters.active || (!worktreeShown.value && !rasterEmpty.value))
/** Der Hinweis zum leeren Raster, nicht in der Ansicht eines Worktrees. */
const noticeEmpty = computed(() => !worktreeShown.value && !tiles.value.length && !shells.shells.length)
/** Die beendeten Sessions des gezeigten Worktrees, unter seinem Raster. */
const endedInWorktree = computed(() => (worktreeShown.value ? sessionsIn(store.ended, worktreeShown.value.path) : []))

// Wird der gezeigte Worktree aufgeräumt oder taugt Git nicht mehr, bleibt das ganze Raster.
// Hinter einem Overlay wartet das, bis die Ansicht wieder zu sehen ist.
watch([() => worktrees.worktrees, () => worktreeShown.value?.path, () => props.hidden], ([now, path, hidden]) => {
  if (!hidden && path && worktrees.support !== undefined && !now.some((one) => one.path === path)) {
    void mainView.navigate({ type: 'grid' })
  }
})

/** Was im Raster den Fokus trägt: „Neue Session“ und je sichtbare Kachel ihr Titel. */
const tileTargets = '.new-session, .raster > article:not(.filtered-out) .open-session'

/** Pfeiltasten, Pos1 und Ende führen von Kachel zu Kachel, in der Lage des Rasters. */
function moveInRaster(event: KeyboardEvent): void {
  const key = gridKeyOf(event)
  if (!key) return
  const targets = [...(overview.value?.querySelectorAll<HTMLElement>(tileTargets) ?? [])]
  const from = targets.findIndex((target) => target === event.target)
  if (from < 0) return
  // Die Lage der Karte, nicht die des Knopfs darin: So liegen Kacheln einer Zeile gleich hoch.
  const boxes = targets.map((target) => (target.closest('article, .new-card') ?? target).getBoundingClientRect())
  const to = nextTile(boxes, from, key)
  event.preventDefault()
  if (to !== undefined) targets[to]?.focus()
}

function openTile(tile: RasterTile): void {
  if (!hasId(tile.session)) newSessions.showStarting()
  else void openSession(tile.session, tileAction(tile) === 'show')
}

function rememberOverviewFocus(event: FocusEvent): void {
  if (event.target instanceof HTMLElement) overviewFocus = event.target
}

/** Zurück im Raster: der Fokus dorthin, wo er zuletzt war, sonst auf die Überschrift. */
function restoreFocus(): void {
  if (overviewFocus && overview.value?.contains(overviewFocus) && !overviewFocus.closest('.filtered-out, :disabled')) {
    overviewFocus.focus()
  } else rasterTop.value?.focusHeading()
}

// Rückt eine Kachel oder ein Session-Schalter an eine neue Stelle, nimmt ihm der
// Umzug im Dokument den Fokus. Dieser Watcher läuft vor dem Zeichnen.
watch(
  () => store.inRaster,
  async () => {
    const focused = document.activeElement
    if (!(focused instanceof HTMLElement) || focused === document.body) return
    await nextTick()
    // Ohne Scrollen: Das Raster bleibt, wo es ist.
    if (document.activeElement === document.body) focused.focus({ preventScroll: true })
  }
)

/** Was das Raster zeigt: alle laufenden Sessions oder die des gezeigten Worktrees. */
const rasterShown = computed(() =>
  worktreeShown.value && store.inRaster ? sessionsIn(store.inRaster, worktreeShown.value.path) : store.inRaster
)
/** Je Status die Zahl der Sessions, die zu Anbieter, Art und Konto passen; ohne bekannten Stand fehlt sie (`status-filter.ts`). */
const counts = computed(() => statusCounts(store.sessions, rasterShown.value, filters.acceptsIdentity))
const showCounts = computed(() => countsShown(rasterShown.value, counts.value))
const visibleTiles = computed(() => tiles.value.filter(({ session }) => !tileHidden(session)))
const visibleShells = computed(() =>
  shells.shells.filter(
    (shell) => filters.acceptsShell(shell) && (!shellsShown.value || shellsShown.value.has(shell.id))
  )
)
const visibleShellIds = computed(() => new Set(visibleShells.value.map((shell) => shell.id)))
const emptyFilter = computed(
  () => filters.active && !visibleTiles.value.length && !visibleShells.value.length && !store.failure
)
const showAttention = computed(
  () => !worktreeShown.value && (!statusFilter.value.length || statusFilter.value.includes('needs-you'))
)
/** „Alle zeigen“ hebt den Status auf; der Fokus geht an den Zähler, der ihn gesetzt hatte (F14), sonst an die Überschrift. */
async function showAll(): Promise<void> {
  const before = filters.clearStatus()
  await nextTick()
  const counter = before
    .map((status) => overview.value?.querySelector<HTMLElement>(`.counts .status-${status} .count-filter`))
    .find(Boolean)
  if (counter) counter.focus()
  else rasterTop.value?.focusHeading()
}
/** Esc im Raster hebt einen Filter auf (F14). Ohne Filter geht Esc weiter. */
function clearFilterOnEscape(event: KeyboardEvent): void {
  if (!clearsFilterOn(event, statusFilter.value)) return
  event.preventDefault()
  void showAll()
}

defineExpose({
  restoreFocus,
  /** Die Sessions der Kacheln in der Reihenfolge des Rasters, für „Gehe zu“. */
  tileSessions: () => tiles.value.flatMap(({ session }) => (hasId(session) ? [session] : []))
})
</script>

<template>
  <div
    ref="overview"
    class="overview"
    :class="{ hidden }"
    @focusin="rememberOverviewFocus"
    @keydown="clearFilterOnEscape"
  >
    <RasterTop
      ref="rasterTop"
      :worktree="worktreeShown"
      :environment-path="environmentPath"
      :table-mode="tableMode"
      :counts="counts"
      :show-counts="showCounts"
      :status-filter="statusFilter"
      @list="(kind) => mainView.navigate({ type: 'page', kind })"
      @open-layout="emit('openLayout')"
      @toggle="filters.pickStatus"
      @show-all="showAll"
    />
    <OverviewFilterRow v-if="showFilterRow" :without-grouping="!!worktreeShown" @cleared="rasterTop?.focusHeading()" />
    <InboxAttentionLinks v-if="showAttention" />
    <div class="raster" :class="{ empty: onlyCard, 'table-mode': tableMode }" @keydown="moveInRaster">
      <!-- Die neue Session steht sofort im Raster, dort, wo sie nach dem Start steht (T16). -->
      <template v-for="{ key, tile } in places" :key="key">
        <SessionTile
          v-if="tile"
          :class="{ 'filtered-out': tableMode || tileHidden(tile.session) }"
          :session="tile.session"
          :without-worktree="!!worktreeShown"
          :provisional="tile.provisional"
          @open="openTile(tile)"
          @slot="(id, slot) => emit('slot', id, slot)"
        />
        <template v-else>
          <NewSessionCard :worktree="newSessionWorktree" :compact="tableMode" />
          <RasterNotice :empty="noticeEmpty" />
          <SessionFilterNoMatch v-if="emptyFilter" class="filter-empty" @cleared="rasterTop?.focusHeading()" />
        </template>
      </template>
      <!-- Die Shells als eigener Block hinter allen Sessions, nach Erstellung; kein Status, also kein Filter (terminal/42). -->
      <ShellTile
        v-for="shell in shells.shells"
        :key="`shell:${shell.id}`"
        :class="{ 'filtered-out': tableMode || !visibleShellIds.has(shell.id) }"
        :shell="shell"
        @slot="(id, slot) => emit('shellSlot', id, slot)"
      />
    </div>
    <SessionOverviewTable v-if="tableMode && visibleTiles.length" :tiles="visibleTiles" @open="openTile" />
    <TerminalOverviewTable
      v-if="tableMode && visibleShells.length"
      :terminals="visibleShells"
      @focus-layout="focusLayout"
    />
    <WorktreeDetails
      v-if="worktreeShown"
      :path="worktreeShown.path"
      :environment-path="environmentPath"
      :hidden="hidden"
    />
    <WorktreeEnded :sessions="endedInWorktree" @open="openSession" />
  </div>
</template>

<style scoped>
.overview {
  --overview-padding: var(--page-inline);
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: auto;
  /* Kommt oder geht die Scrollleiste, etwa mit einem Filter, bleibt das Raster stehen (F27). */
  scrollbar-gutter: stable;
}

.overview.hidden {
  --status-motion: paused;
  visibility: hidden;
}

/* Breite und Abstände teilt das Raster mit dem Kopf (OverviewTop.vue). */
.raster {
  box-sizing: border-box;
  width: 100%;
  padding-inline: var(--overview-padding);
}

/* Nur unsichtbar: Die Kachel bleibt im Raster, ihr Terminal angehängt. */
.raster > .filtered-out {
  display: none;
}

/*
 * So viele Spalten, wie Platz ist (U6). 428 px: Mit dem Maßstab 0,64 der
 * Vorschau (TerminalPane.vue) zeigt eine Kachel 80 Spalten des Terminals
 * (80 × 7,62 px × 0,64 + Ränder), und bei 1244 × 800 bleiben es mit Ribbon und
 * offener Seitenleiste zwei Spalten (bis app-rahmen/65 bei 1200 × 800).
 */
.raster {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(428px, 100%), 1fr));
  /* Alle Zeilen so hoch wie die höchste Kachel: Die Karte „Neue Session“ gibt die erste vor, die anderen folgen. */
  grid-auto-rows: minmax(240px, 1fr);
  align-content: start;
  gap: 14px;
  padding-bottom: 36px;
}

/* Noch keine Sessions: eine Spalte, die Karte so breit wie eine Kachel und nur so hoch wie nötig, der Hinweis darunter. */
.raster.empty {
  grid-template-columns: minmax(0, 428px);
  grid-auto-rows: auto;
}

.raster.table-mode {
  grid-template-columns: minmax(0, 1fr);
  grid-auto-rows: auto;
  gap: 8px;
  padding-bottom: 12px;
}

.filter-empty {
  grid-column: 1 / -1;
  align-self: start;
}

@container (max-width: 560px) {
  .overview {
    --overview-padding: 14px;
  }
  .raster {
    grid-template-columns: minmax(0, 1fr);
    grid-auto-rows: auto;
  }
}
</style>
