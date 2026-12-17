import { computed } from 'vue'
import type { SessionId } from '../../../shared/brands'
import type { PathPlatform } from '../../../shared/path-containment'
import type { Session } from '../../../shared/session'
import { rasterPlaces, rasterTiles, type TileSession } from '../sessions/raster-tiles'
import { sortedSessions } from '../sessions/session-identity'
import type { Build } from '../sessions/start-steps'
import { countsShown, isFilteredOut, statusCounts } from '../sessions/status-filter'
import { sessionsIn, shellsIn } from '../sessions/worktree-list'
import type { useSessionFilters } from '../stores/session-filters'
import type { ShellEntry } from '../stores/shells'

type Filters = Pick<
  ReturnType<typeof useSessionFilters>,
  'group' | 'selection' | 'active' | 'acceptsIdentity' | 'acceptsShell'
>

/** Woraus das Raster seine Kacheln nimmt; die Komponente reicht die Stores herein. */
interface RasterSources {
  inRaster: () => Session[] | undefined
  sessions: () => Session[] | undefined
  ended: () => Session[] | undefined
  /** Die Sessions ließen sich nicht lesen. */
  failed: () => boolean
  newSession: () => { build: Build } | undefined
  builds: () => ReadonlyMap<SessionId, Build>
  shells: () => readonly ShellEntry[]
  /** Der gezeigte Worktree, `path: null` der Hauptordner, auch hinter einem Overlay; ohne: das ganze Raster. */
  worktree: () => { path: string | null } | undefined
  /** Die Ordner aller Worktrees, um Terminals ihrem Worktree zuzuordnen. */
  roots: () => string[]
  platform: PathPlatform
  /** Gewählt ist die Tabelle statt der Kacheln. */
  table: () => boolean
  filters: Filters
}

/**
 * Was das Raster der Übersicht zeigt (infrastructure/24): die Kacheln samt startender Session und
 * dem Platz der Karte „Neue Session“, welche davon Filter oder Worktree-Ansicht nur unsichtbar
 * machen (samt Terminal), die Zähler und wann die Zeile der Filter, der leere Hinweis, die
 * Filtermeldung und die Hinweise auf wartende Sessions stehen.
 */
export function useOverviewRaster(sources: RasterSources) {
  const { filters } = sources
  /** Die Kacheln des Rasters, mit der startenden Session an ihrem späteren Platz. */
  const arranged = computed(() => {
    const inRaster = sources.inRaster()
    if (inRaster === undefined) return []
    const all = sources.sessions() ?? []
    return rasterTiles({ sessions: inRaster, all, newSession: sources.newSession(), builds: sources.builds() })
  })
  const worktreeShown = computed(() => sources.worktree())
  /** Die Kacheln aller Worktrees, gruppiert; in der Ansicht eines Worktrees immer nach Status: „braucht dich“ zuerst (worktree-management/29). */
  const tiles = computed(() =>
    sortedSessions(arranged.value, worktreeShown.value ? 'default' : filters.group, (tile) => tile.session)
  )
  /** Die Kacheln mit der Karte „Neue Session“ an ihrem Platz. */
  const places = computed(() => rasterPlaces(tiles.value, !!worktreeShown.value))
  const tableMode = computed(() => !worktreeShown.value && sources.table())
  /** Der Status aus Zählern und Menü „Filtern“, ein Filter für beide (app-rahmen/74, Entscheidung 18). */
  const statusFilter = computed(() => filters.selection.status ?? [])

  /** In der Ansicht eines Worktrees bleiben die Kacheln der anderen nur unsichtbar, samt Terminal. */
  function outsideWorktree(session: TileSession): boolean {
    const shown = worktreeShown.value
    return !!shown && (session.worktree ?? null) !== shown.path
  }
  /** Verborgen, samt Terminal: vom Filter oder, in der Ansicht eines Worktrees, aus einem anderen. */
  const tileHidden = (session: TileSession): boolean =>
    isFilteredOut(statusFilter.value, session) || outsideWorktree(session) || !filters.acceptsIdentity(session)
  /** In der Ansicht eines Worktrees die Terminals, die dort starten. */
  const shellsShown = computed(() => {
    const shown = worktreeShown.value
    if (!shown) return undefined
    return new Set(shellsIn(sources.shells(), shown.path, sources.roots(), sources.platform).map((shell) => shell.id))
  })
  const noShells = () => !sources.shells().length
  /** Die Sessions sind gelesen, und keine steht im Raster. */
  const rasterEmpty = computed(() => !!sources.sessions() && !tiles.value.length && noShells())
  /** Die Zeile der Filter: in der Ansicht eines Worktrees nur, solange einer gesetzt ist. */
  const showFilterRow = computed(() => filters.active || (!worktreeShown.value && !rasterEmpty.value))
  /** Der Hinweis zum leeren Raster, nicht in der Ansicht eines Worktrees. */
  const noticeEmpty = computed(() => !worktreeShown.value && !tiles.value.length && noShells())
  /** Die beendeten Sessions des gezeigten Worktrees, unter seinem Raster. */
  const endedInWorktree = computed(() =>
    worktreeShown.value ? sessionsIn(sources.ended(), worktreeShown.value.path) : []
  )
  /** Über dem ganzen Raster je Status die Zahl der Sessions, die zu Anbieter, Art und Konto passen (`status-filter.ts`). */
  const counts = computed(() => statusCounts(sources.sessions(), sources.inRaster(), filters.acceptsIdentity))
  const showCounts = computed(() => countsShown(sources.inRaster(), counts.value))
  const visibleTiles = computed(() => tiles.value.filter(({ session }) => !tileHidden(session)))
  const visibleShells = computed(() =>
    sources
      .shells()
      .filter((shell) => filters.acceptsShell(shell) && (!shellsShown.value || shellsShown.value.has(shell.id)))
  )
  const visibleShellIds = computed(() => new Set(visibleShells.value.map((shell) => shell.id)))
  /** Nur die Karte steht da, auch wenn die Sessions anderer Worktrees nur verborgen sind: Sie braucht keine hohe Zeile. */
  const onlyCard = computed(
    () =>
      rasterEmpty.value ||
      (!!worktreeShown.value && !!sources.sessions() && !visibleTiles.value.length && !visibleShells.value.length)
  )
  const emptyFilter = computed(
    () => filters.active && !visibleTiles.value.length && !visibleShells.value.length && !sources.failed()
  )
  const showAttention = computed(
    () => !worktreeShown.value && (!statusFilter.value.length || statusFilter.value.includes('needs-you'))
  )

  return {
    tiles,
    places,
    worktreeShown,
    tableMode,
    statusFilter,
    tileHidden,
    rasterEmpty,
    onlyCard,
    showFilterRow,
    noticeEmpty,
    endedInWorktree,
    counts,
    showCounts,
    visibleTiles,
    visibleShells,
    visibleShellIds,
    emptyFilter,
    showAttention
  }
}
