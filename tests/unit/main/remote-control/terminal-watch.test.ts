/** Ohne Bildschirm bleibt der Ereignisstrom offen. Sein Ende würde die Handyseite sofort neu verbinden. */
import { expect, it, vi } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { deferred } from '@tests/support/deferred'
import { computer, inTerminal } from './computer'

async function setup() {
  const { chat, rows, windows, other, sources, sessions, stock } = await computer()
  rows.push(inTerminal('cli', { location: 'background', status: 'running' }))
  const changes = new Set<() => void>()
  sources.list.onListed = (listener) => {
    const notify = () => listener(absolutePath('/other'))
    changes.add(notify)
    return {
      dispose: () => {
        changes.delete(notify)
      }
    }
  }
  const screen = vi.fn(async () => ({
    rows: [{ text: 'Test', solid: 'Test' }],
    cursorRow: 0,
    cursorColumn: 0
  }))
  const overview = vi.spyOn(sessions.overview, 'onChanged')
  const changed = vi.fn()
  const ended = vi.fn()
  function attach() {
    sources.terminals.terminalOwner = () => other
    sources.terminals.terminalForInput = () => ({ identity: 'cli', screen, write: () => true })
  }
  /** Etwas, das die Zeile am Handy zeigt: Ohne Unterschied geht nichts hinaus (remote-control/350). */
  const rename = () => rows.splice(-1, 1, { ...rows.at(-1)!, title: 'Umbenannt' })
  const close = () => windows.splice(windows.indexOf(other), 1)
  async function watch() {
    const row = (await chat.list()).find((item) => item.kind === 'terminal')
    if (!row) throw Error('Session fehlt')
    return chat.watch(row.id, changed, ended)
  }
  return { watch, changed, ended, close, attach, overview, changes, screen, stock, rename }
}

it.each(['Hintergrund', 'geschlossenes Projekt', 'kein erster Bildschirm'])(
  'hört ohne verbundenes Terminal weiter auf Liste und Übersicht (%s)',
  async (kind) => {
    const { watch, changed, ended, close, attach, overview, changes, screen, rename } = await setup()
    if (kind !== 'Hintergrund') attach()
    if (kind === 'geschlossenes Projekt') close()
    if (kind === 'kein erster Bildschirm') screen.mockRejectedValueOnce(Error('getrennt'))
    const subscription = await watch()
    try {
      await vi.waitFor(() => expect(overview).toHaveBeenCalled())
      expect(ended).not.toHaveBeenCalled()
      if (kind !== 'kein erster Bildschirm') expect(screen).not.toHaveBeenCalled()
      changed.mockClear()
      rename()
      for (const notify of changes) notify()
      await vi.waitFor(() => expect(changed).toHaveBeenCalled())
      expect(ended).not.toHaveBeenCalled()
    } finally {
      subscription.dispose()
    }
    expect(changes.size).toBe(0)
    expect(ended).not.toHaveBeenCalled()
  }
)

it.each(['Fenster geschlossen', 'Kopplung entfernt'])(
  'beendet einen laufenden Bildschirmstrom genau einmal (%s)',
  async (kind) => {
    const { watch, changed, ended, close, attach, overview, changes, stock } = await setup()
    attach()
    const subscription = await watch()
    try {
      await vi.waitFor(() => expect(changed).toHaveBeenCalled())
      if (kind === 'Fenster geschlossen') {
        close()
        for (const notify of changes) notify()
      } else await stock.devices.revokeAll()
      await vi.waitFor(() => expect(ended).toHaveBeenCalledOnce())
      expect(overview).not.toHaveBeenCalled()
      expect(changes.size).toBe(0)
    } finally {
      subscription.dispose()
    }
    expect(ended).toHaveBeenCalledOnce()
  }
)

it('wechselt bei Entzug vor dem ersten Bildschirm nicht zur Übersicht', async () => {
  const { watch, changed, ended, attach, overview, changes, screen, stock } = await setup()
  attach()
  const pending = deferred<void>()
  const read = screen.getMockImplementation()!
  screen.mockImplementationOnce(async () => {
    await pending.promise
    return read()
  })
  const subscription = await watch()
  try {
    await vi.waitFor(() => expect(screen).toHaveBeenCalledOnce())
    await stock.devices.revokeAll()
    await vi.waitFor(() => expect(ended).toHaveBeenCalledOnce())
    expect(changed).not.toHaveBeenCalled()
    expect(overview).not.toHaveBeenCalled()
    expect(changes.size).toBe(0)
  } finally {
    pending.resolve()
    subscription.dispose()
  }
})
