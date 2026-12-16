import { computed } from 'vue'
import type { SessionId } from '../../../shared/brands'
import type { PathPlatform } from '../../../shared/path-containment'
import type { Session } from '../../../shared/session'
import { rasterTiles, type TileSession } from '../sessions/raster-tiles'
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
  /** Der gezeigte Worktree, `path: null` der Hauptordner; ohne: das ganze Raster. */
  worktree: () => { path: string | null } | undefined
  /** Die Ordner aller Worktrees, um Terminals ihrem Worktree zuzuordnen. */
  roots: () => string[]
  platform: PathPlatform
  /** Gewählt ist die Tabelle statt der Kacheln. */
  table: () => boolean
  filters: Filters
}

/**
 * Was das Raster der Übersicht zeigt (technik/248): die Kacheln samt startender Session,
 * welche davon Filter oder Worktree-Ansicht nur unsichtbar machen (samt Terminal), die
 * Zähler und wann der leere Hinweis, die Filtermeldung und die Hinweise auf wartende
 * Sessions stehen.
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
  const tiles = computed(() => sortedSessions(arranged.value, filters.group, (tile) => tile.session))
  const worktreeShown = computed(() => sources.worktree())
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
  /** Der Hinweis zum leeren Raster, nicht in der Ansicht eines Worktrees. */
  const noticeEmpty = computed(() => !worktreeShown.value && !tiles.value.length && noShells())
  /** Die beendeten Sessions des gezeigten Worktrees, unter seinem Raster. */
  const endedInWorktree = computed(() =>
    worktreeShown.value ? sessionsIn(sources.ended(), worktreeShown.value.path) : []
  )
  /** Was das Raster zeigt: alle laufenden Sessions oder die des gezeigten Worktrees. */
  const rasterShown = computed(() => {
    const inRaster = sources.inRaster()
    return worktreeShown.value && inRaster ? sessionsIn(inRaster, worktreeShown.value.path) : inRaster
  })
  /** Je Status die Zahl der Sessions, die zu Anbieter, Art und Konto passen (`status-filter.ts`). */
  const counts = computed(() => statusCounts(sources.sessions(), rasterShown.value, filters.acceptsIdentity))
  const showCounts = computed(() => countsShown(rasterShown.value, counts.value))
  const visibleTiles = computed(() => tiles.value.filter(({ session }) => !tileHidden(session)))
  const visibleShells = computed(() =>
    sources
      .shells()
      .filter((shell) => filters.acceptsShell(shell) && (!shellsShown.value || shellsShown.value.has(shell.id)))
  )
  const visibleShellIds = computed(() => new Set(visibleShells.value.map((shell) => shell.id)))
  const emptyFilter = computed(
    () => filters.active && !visibleTiles.value.length && !visibleShells.value.length && !sources.failed()
  )
  const showAttention = computed(
    () => !worktreeShown.value && (!statusFilter.value.length || statusFilter.value.includes('needs-you'))
  )

  return {
    tiles,
    worktreeShown,
    tableMode,
    statusFilter,
    tileHidden,
    rasterEmpty,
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
