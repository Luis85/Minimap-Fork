/** Das Menü an `minimap serve` (remote-control/482): wann es aufgeht, was es mitliest und dass es mit dem Kern endet. */
import { EventEmitter } from 'node:events'
import { expect, it, vi } from 'vitest'
import { runMinimapCli } from '@src/main/app/minimap-cli'
import type { AgentDoorClient } from '@src/main/ports/agent-api-door'
import type { CoreEnd, CoreLauncher } from '@src/main/ports/core-launcher'
import type { LogTail } from '@src/main/ports/log-tail'
import { coreEventLine } from '@src/shared/agent-api/core-events'
import { fakeTerminalInput } from '@tests/fakes/terminal-input'
import { fakeTerminalScreen } from '@tests/fakes/terminal-screen'
import { deferred } from '@tests/support/deferred'

it('öffnet mit „bereit“, liest die genannte Datei mit, bittet mit Strg+C um das Ende und räumt danach auf', async () => {
  const door: AgentDoorClient = { ask: async () => ({ reason: 'app-not-running' }) }
  const end = deferred<CoreEnd>()
  const said: string[] = []
  const sent: string[] = []
  const unfollowed = vi.fn()
  const logTail = vi.fn<LogTail>(() => ({ dispose: unfollowed }))
  const eventTail = vi.fn<LogTail>(() => ({ dispose: unfollowed }))
  let line: (text: string) => void = () => {}
  const launch = vi.fn<CoreLauncher['launch']>(async (onLine) => {
    line = onLine
    return { send: (text) => void sent.push(text), kill: () => {}, ended: end.promise }
  })
  const files = { log: '/profil/logs/main.log', performance: '/profil/logs/performance.log', events: '/profil/events' }
  const { screen, text, press, isOpen } = fakeTerminalScreen()
  const say = (what: string) => void said.push(what)
  const done = runMinimapCli({
    ...{ argv: ['serve'], env: { MINIMAP_LANGUAGE: 'de' }, cwd: '/', locale: 'de-DE', door, interactive: true },
    serve: {
      ...{ linuxRoot: false, launcher: { launch }, door, signals: new EventEmitter(), screen, logTail, eventTail },
      ...{ say: { out: say, error: say }, input: fakeTerminalInput().input }
    }
  })
  await vi.waitFor(() => expect(launch).toHaveBeenCalled())
  expect(isOpen()).toBe(false)
  line(coreEventLine({ event: 'ready', server: 'on', files }))
  expect(isOpen()).toBe(true)
  expect(said).toEqual(['Kern bereit\n'])
  expect(logTail).toHaveBeenCalledWith('/profil/logs/main.log', expect.any(Function))
  const at = new Date(Date.now() + 1_000).toISOString()
  logTail.mock.calls[0]?.[1](JSON.stringify({ at, level: 'warn', operation: 'main-thread.blocked', ms: 5_116 }))
  press('1')
  expect(text()).toContain('main-thread.blocked  ms=5116')
  press('back', '2')
  expect(eventTail).toHaveBeenCalledWith('/profil/events', expect.any(Function))
  eventTail.mock.lastCall?.[1](JSON.stringify({ name: 'app.updated', id: 'a:1', at: Date.now() + 1_000, payload: {} }))
  expect(text()).toContain('App · Aktualisiert')
  press('back', '3', 's')
  expect(sent.splice(0)).toEqual(['{"performance":"on"}'])
  line(coreEventLine({ event: 'performance-log', on: true }))
  expect(text()).toContain('Leistungsprotokoll: /profil/logs/performance.log')
  const values = { load: 97, memoryMb: 890, freeMb: 4_700, chats: 1, pauseMs: 40 }
  logTail.mock.calls[1]?.[1](JSON.stringify({ at, ...values }))
  expect(text()).toContain('97 %')
  press('back')
  expect(text()).toContain('Leistungsprotokoll: schreibt mit')
  press('3', 'S')
  expect(sent.splice(0)).toEqual(['{"performance":"off"}'])
  press('back', 'interrupt')
  expect(sent).toEqual(['stop'])
  line(coreEventLine({ event: 'busy', reason: 'session-running' }))
  expect(text()).toContain('Kern läuft weiter: eine Session läuft. Noch einmal Strg+C beendet ihn trotzdem')
  end.resolve({ code: 0, errors: '' })
  expect(await done).toMatchObject({ exitCode: 0 })
  expect(isOpen()).toBe(false)
  expect(unfollowed).toHaveBeenCalledTimes(3)
})
