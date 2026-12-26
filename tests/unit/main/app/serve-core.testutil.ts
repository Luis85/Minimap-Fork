/* Kanal und Hülle für die Tests des Kerns ohne Fenster. */
import { vi } from 'vitest'
import type { AppParts } from '@src/main/app/app-parts'
import { serveCore } from '@src/main/app/serve-core'
import { readCoreEvent } from '@src/shared/agent-api/core-events'
import { fakeShell, parts, started } from './compose-fakes'
export function channel() {
  const events: unknown[] = []
  const on = {
    line: (_line: string): void => {},
    end: (): void => {},
    signal: (_signal: 'stop' | 'hangup'): void => {}
  }
  return {
    events,
    on,
    port: {
      onLine: (listener: (line: string) => void) => void (on.line = listener),
      onEnd: (listener: () => void) => void (on.end = listener),
      onSignal: (listener: (signal: 'stop' | 'hangup') => void) => void (on.signal = listener),
      say: (line: string) => void events.push(readCoreEvent(line))
    }
  }
}

export function serve(over: Partial<AppParts> = {}, shell = fakeShell()) {
  const cli = channel()
  // Ohne Fenster ist keins offen; ein Test macht eins auf.
  started.visible = false
  const app = serveCore({ ...parts(), ...over }, shell.shell, cli.port)
  /** Wie Electron nach `app.quit()`: erst fragen, dann abbauen. */
  shell.spy.quit.mockImplementation(() => {
    const event = { preventDefault: vi.fn() }
    shell.emit('before-quit', event)
    if (!event.preventDefault.mock.calls.length) shell.emit('will-quit', event)
  })
  return { ...cli, ...shell, app }
}
