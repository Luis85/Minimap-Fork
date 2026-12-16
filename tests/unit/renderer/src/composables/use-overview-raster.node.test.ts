import { describe, expect, it } from 'vitest'
import { reactive, ref } from 'vue'
import { session } from '@tests/unit/builders'
import type { Session } from '@src/shared/session'
import { useOverviewRaster } from '@src/renderer/src/composables/use-overview-raster'
import { matchesSession, matchesShell, type Selection } from '@src/renderer/src/sessions/session-identity'
import type { ShellEntry } from '@src/renderer/src/stores/shells'

const shell = (id: string, folder: string): ShellEntry => ({ id, state: 'open', connected: true, folder })

function setup(inRaster: Session[]) {
  const worktree = ref<{ path: string | null }>()
  const table = ref(false)
  const selection = ref<Selection>({})
  const filters = reactive({
    group: 'default' as const,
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
    shells: () => [shell('t1', '/umgebung/wt'), shell('t2', '/umgebung')],
    worktree: () => worktree.value,
    roots: () => ['/umgebung/wt'],
    platform: 'linux',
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
    expect(raster.rasterEmpty.value).toBe(false)
    filters.selection.provider = 'niemand'
    expect(raster.visibleTiles.value).toEqual([])
    expect(raster.emptyFilter.value).toBe(false)
    filters.active = true
    expect(raster.emptyFilter.value).toBe(true)
  })
})
