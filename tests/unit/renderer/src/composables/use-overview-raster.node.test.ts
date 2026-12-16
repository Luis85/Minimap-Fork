import { describe, expect, it } from 'vitest'
import { reactive, ref } from 'vue'
import { session } from '@tests/unit/builders'
import type { Session } from '@src/shared/session'
import { useOverviewRaster } from '@src/renderer/src/composables/use-overview-raster'
import {
  matchesSession,
  matchesShell,
  type Grouping,
  type Selection
} from '@src/renderer/src/sessions/session-identity'
import type { ShellEntry } from '@src/renderer/src/stores/shells'

const shell = (id: string, folder: string): ShellEntry => ({ id, state: 'open', connected: true, folder })

const shells = [shell('t1', '/umgebung/wt'), shell('t2', '/umgebung')]

function setup(inRaster: Session[], shellsShown: ShellEntry[] = shells) {
  const worktree = ref<{ path: string | null }>()
  const table = ref(false)
  const selection = ref<Selection>({})
  const filters = reactive({
    group: 'default' as Grouping,
    selection,
    active: false,
    acceptsIdentity: (one: Parameters<typeof matchesSession>[0]) =>
      matchesSession(one, { ...selection.value, status: [] }),
    acceptsShell: (one: Parameters<typeof matchesShell>[0]) => matchesShell(one, selection.value)
  })
  const raster = useOverviewRaster({
    inRaster: () => inRaster,
    sessions: () => inRaster,
    ended: () => [],
    failed: () => false,
    newSession: () => undefined,
    builds: () => new Map(),
    shells: () => shellsShown,
    worktree: () => worktree.value,
    roots: () => ['/umgebung/wt'],
    platform: 'posix',
    table: () => table.value,
    filters
  })
  return { raster, worktree, table, filters }
}

describe('useOverviewRaster: was das Raster der Übersicht zeigt (technik/248)', () => {
  const sessions = [
    session({ id: 'a', status: 'running' }),
    session({ id: 'b', status: 'needs-you', worktree: '/umgebung/wt' })
  ]

  it('der Statusfilter macht Kacheln nur unsichtbar und blendet die Hinweise auf Wartende aus, wenn sie nicht gemeint sind', () => {
    const { raster, filters } = setup(sessions)
    expect(raster.tiles.value).toHaveLength(2)
    filters.selection.status = ['running']
    expect(raster.visibleTiles.value.map(({ session }) => session.id)).toEqual([sessions[0]!.id])
    expect(raster.tiles.value).toHaveLength(2)
    expect(raster.showAttention.value).toBe(false)
  })

  it('in der Ansicht eines Worktrees nur seine Sessions und Terminals, keine Tabelle und keine Hinweise', () => {
    const { raster, worktree, table } = setup(sessions)
    table.value = true
    expect(raster.tableMode.value).toBe(true)
    worktree.value = { path: '/umgebung/wt' }
    expect(raster.tableMode.value).toBe(false)
    expect(raster.visibleTiles.value.map(({ session }) => session.id)).toEqual([sessions[1]!.id])
    expect([...raster.visibleShellIds.value]).toEqual(['t1'])
    expect(raster.showAttention.value).toBe(false)
  })

  it('ein Filter ohne Treffer meldet sich; das Raster gilt erst ohne Sessions und Terminals als leer', () => {
    const { raster, filters } = setup(sessions)
    expect(raster.onlyCard.value).toBe(false)
    expect(raster.showFilterRow.value).toBe(true)
    filters.selection.provider = 'niemand'
    expect(raster.visibleTiles.value).toEqual([])
    expect(raster.emptyFilter.value).toBe(false)
    filters.active = true
    expect(raster.emptyFilter.value).toBe(true)
  })

  it('ohne Sessions steht ein Terminal im Raster; erst ohne beide nur die Karte, ohne Zeile der Filter', () => {
    const withShell = setup([]).raster
    expect(withShell.onlyCard.value).toBe(false)
    expect(withShell.showFilterRow.value).toBe(true)
    const empty = setup([], []).raster
    expect(empty.onlyCard.value).toBe(true)
    expect(empty.showFilterRow.value).toBe(false)
    expect(empty.noticeEmpty.value).toBe(true)
  })

  it('in der Ansicht eines Worktrees steht „Neue Session“ hinter denen, die dich brauchen, im ganzen Raster vorn (worktree-management/29)', () => {
    const { raster, worktree } = setup(sessions)
    expect(raster.places.value[0]).toEqual({ key: 'new-session' })
    worktree.value = { path: '/umgebung/wt' }
    expect(raster.places.value.map(({ tile }) => tile?.session.status ?? 'karte')).toEqual([
      'needs-you',
      'karte',
      'running'
    ])
  })

  it('in der Ansicht eines Worktrees gilt die Gruppierung nicht: „braucht dich“ bleibt vorn (worktree-management/29)', () => {
    const byKind = [
      session({ id: 'n', status: 'needs-you', kind: 'terminal', worktree: '/umgebung/wt' }),
      session({ id: 'r', status: 'running', kind: 'native', worktree: '/umgebung/wt' })
    ]
    const { raster, worktree, filters } = setup(byKind)
    filters.group = 'kind'
    const order = () => raster.tiles.value.map(({ session }) => session.status)
    expect(order()).toEqual(['running', 'needs-you'])
    worktree.value = { path: '/umgebung/wt' }
    expect(order()).toEqual(['needs-you', 'running'])
  })

  it('die Zeile der Filter steht in der Ansicht eines Worktrees nur mit gesetztem Filter, die Zähler gelten dem ganzen Raster', () => {
    const { raster, worktree, filters } = setup(sessions)
    expect(raster.showFilterRow.value).toBe(true)
    worktree.value = { path: '/umgebung/wt' }
    expect(raster.showFilterRow.value).toBe(false)
    filters.active = true
    expect(raster.showFilterRow.value).toBe(true)
    const countOf = (status: string) => raster.counts.value.find((one) => one.status === status)?.count
    expect([countOf('running'), countOf('needs-you')]).toEqual([1, 1])
  })

  it('nur die Karte steht da, wenn die Ansicht eines Worktrees nichts Sichtbares hat', () => {
    const { raster, worktree } = setup(sessions)
    expect(raster.onlyCard.value).toBe(false)
    worktree.value = { path: '/umgebung/anderer' }
    expect(raster.onlyCard.value).toBe(true)
  })
})
