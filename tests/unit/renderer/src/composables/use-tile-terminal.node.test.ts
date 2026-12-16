import { describe, expect, it, vi } from 'vitest'
import { reactive, ref } from 'vue'
import { useTileTerminal } from '@src/renderer/src/composables/use-tile-terminal'
import type { TileSession } from '@src/renderer/src/sessions/raster-tiles'
import type { Build } from '@src/renderer/src/sessions/start-steps'

const fresh = {
  fresh: true,
  steps: [{ key: 'connecting', state: 'running' }],
  startedAt: 0,
  waking: false
} as unknown as Build

function setup(id: string, options: { open?: boolean; provisional?: boolean; startFailed?: boolean } = {}) {
  const session = ref({ id, status: 'idle' } as unknown as TileSession)
  const terminals = reactive({
    openIds: options.open ? [id] : [],
    builds: new Map<string, Build>(),
    newSession: { build: fresh, failure: options.startFailed ? 'kaputt' : undefined },
    waitsForTurn: vi.fn(() => false),
    retryAttach: vi.fn()
  })
  const retryNewSession = vi.fn()
  const tile = useTileTerminal(
    () => session.value,
    () => options.provisional ?? false,
    { terminals: terminals as never, retryNewSession }
  )
  return { tile, terminals, retryNewSession }
}

describe('useTileTerminal: das Terminal auf der Kachel (technik/249)', () => {
  it('die startende Kachel hat den Aufbau des Starts und eine Fläche, die ihn zeigt', () => {
    const { tile } = setup('', { provisional: true })
    expect(tile.build.value).toEqual(fresh)
    expect(tile.hasSurface.value).toBe(true)
    expect(tile.starting.value).toBe(true)
    expect(tile.failed.value).toBe(false)
    expect(tile.surface.value).toBeDefined()
  })

  it('ein gescheiterter Start heißt gescheitert, und Wiederholen startet neu', () => {
    const { tile, retryNewSession } = setup('', { provisional: true, startFailed: true })
    expect(tile.failed.value).toBe(true)
    tile.retry()
    expect(retryNewSession).toHaveBeenCalledOnce()
  })

  it('eine Session mit Terminal hängt beim Wiederholen neu an; ohne Terminal keine Fläche', () => {
    const open = setup('s1', { open: true })
    expect(open.tile.hasTerminal.value).toBe(true)
    expect(open.tile.build.value).toBeUndefined()
    open.tile.retry()
    expect(open.terminals.retryAttach).toHaveBeenCalledWith('s1')
    expect(setup('s2').tile.hasSurface.value).toBe(false)
  })
})
