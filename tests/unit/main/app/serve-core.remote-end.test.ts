/**
 * Scheitert `serve --remote` (remote-control/85), endet der Kern, auch wenn im Projekt schon eine fremde Session läuft
 * oder `claude` nicht antwortet. Was in ihm selbst begonnen hat, hält ihn wie immer.
 */
import { expect, it, vi } from 'vitest'
import type { AppParts } from '@src/main/app/app-parts'
import { serveCore } from '@src/main/app/serve-core'
import type { ServeRun } from '@src/main/app/serve-run'
import type { AppIpcEvent } from '@src/main/ipc/sender'
import type { AppShell } from '@src/main/ports/app-shell'
import type { CoreHeldReason } from '@src/shared/agent-api/own-commands'

const compose = vi.hoisted(() => vi.fn((_parts: unknown, _shell: unknown, _run: unknown) => ({ dispose() {} })))
vi.mock('@src/main/app/compose', () => ({ compose }))

/** `begun`: was im Kern selbst läuft; der Status der Sessions nennt immer eine. */
function failed(begun?: CoreHeldReason) {
  const said: string[] = []
  const shell = { whenReady: async () => {} } as Partial<AppShell<AppIpcEvent>> as AppShell<AppIpcEvent>
  const channel = { onLine: () => {}, onEnd: () => {}, onSignal: () => {}, say: (line: string) => void said.push(line) }
  const app = serveCore({} as AppParts, shell, channel, ['/a'], undefined, { pair: false })
  const run = compose.mock.lastCall?.[2] as ServeRun
  const end = vi.fn()
  run.ready({
    sessionEnd: vi.fn(),
    held: { now: () => begun, by: async () => 'session-running' },
    end,
    serverOn: true,
    notShared: 'remote-failed',
    requests: { watch: vi.fn(), answer: () => 'gone' }
  })
  run.doorChanged({ state: 'open' })
  return { app, end, said }
}

it('endet trotz einer fremden Session sofort und nennt nur den Grund', () => {
  const { app, end, said } = failed()
  expect(end).toHaveBeenCalledOnce()
  expect(said).toEqual([JSON.stringify({ event: 'remote-closed', reason: 'remote-failed' })])
  app.dispose()
})

it('endet nicht, solange in ihm selbst etwas läuft', async () => {
  const { app, end } = failed('work-running')
  await Promise.resolve()
  expect(end).not.toHaveBeenCalled()
  app.dispose()
})
