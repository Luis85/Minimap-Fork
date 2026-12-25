/**
 * Der Kern ohne Fenster (agenten-zugriff/32): der Zusammenbau der App mit Ersatzteilen, gestartet wie von `minimap
 * serve`. Geprüft wird, was er ohne Fenster anders macht, und was er der CLI wann meldet.
 */
import { describe, expect, it, vi } from 'vitest'
import type { AppParts } from '@src/main/app/app-parts'
import { serveCore } from '@src/main/app/serve-core'
import { readCoreEvent } from '@src/shared/agent-api/core-events'
import type { AgentDoorListener } from '@src/main/ports/agent-api-door'
import { memoryAgentDoor } from '@tests/fakes/agent-door'
import { fakeAppTray } from '@tests/fakes/app-tray'
import { deferred } from '@tests/support/deferred'
import { fakeShell, parts, run, settle, started, useComposeFolder } from './compose-fakes'
import { join } from 'node:path'
import { writeFileSync } from 'node:fs'

useComposeFolder()

function channel() {
  const events: unknown[] = []
  const on = { line: (_line: string): void => {}, end: (): void => {}, signal: (): void => {} }
  return {
    events,
    on,
    port: {
      onLine: (listener: (line: string) => void) => void (on.line = listener),
      onEnd: (listener: () => void) => void (on.end = listener),
      onSignal: (listener: () => void) => void (on.signal = listener),
      say: (line: string) => void events.push(readCoreEvent(line))
    }
  }
}

function serve(over: Partial<AppParts> = {}, shell = fakeShell()) {
  const cli = channel()
  const app = serveCore({ ...parts(), ...over }, shell.shell, cli.port)
  /** Wie Electron nach `app.quit()`: erst fragen, dann abbauen. */
  shell.spy.quit.mockImplementation(() => {
    const event = { preventDefault: vi.fn() }
    shell.emit('before-quit', event)
    if (!event.preventDefault.mock.calls.length) shell.emit('will-quit', event)
  })
  return { ...cli, ...shell, app }
}

describe('Kern ohne Fenster', () => {
  it('nimmt die Einzelinstanz, meldet die Routen an, öffnet aber weder Fenster noch Tray', async () => {
    const tray = fakeAppTray()
    const { app, events, registered } = serve({ appTray: tray.port })
    await settle()
    expect(events).toEqual([{ event: 'ready', server: 'on' }])
    expect(started.order).toContain('hülle.einzigeInstanz')
    expect(started.order).not.toContain('fenster.start')
    expect(tray.created).toBe(0)
    expect(registered().ipc).toBeGreaterThan(0)
    app.dispose()
  })

  it('schreibt kein Protokoll auf stdout: Das gehört den Ereignissen', async () => {
    const stdout = vi.spyOn(process.stdout, 'write').mockReturnValue(true)
    const { app } = serve()
    await settle()
    const lines = stdout.mock.calls.length
    stdout.mockRestore()
    expect(lines).toBe(0)
    app.dispose()
  })

  it('ist erst bereit, wenn die Tür offen ist, und beendet sich nicht vorher', async () => {
    const opening = deferred<AgentDoorListener>()
    const close = vi.fn()
    const host = { address: 'spät', open: () => opening.promise }
    const { events, on, spy } = serve({ agentDoorHost: () => host })
    await settle()
    expect(events).toEqual([])
    on.line('stop')
    expect(spy.quit).not.toHaveBeenCalled()
    opening.resolve({ address: 'spät', dispose: close })
    await settle()
    expect(events).toEqual([{ event: 'ready', server: 'on' }])
    expect(spy.quit).toHaveBeenCalledOnce()
    expect(close).toHaveBeenCalledOnce()
  })

  it.each(['line', 'signal', 'end'] as const)('endet geordnet und schließt die Tür (%s)', async (way) => {
    const door = memoryAgentDoor()
    const { on, spy, registered } = serve({ agentDoorHost: () => door.host })
    await settle()
    expect(door.isOpen()).toBe(true)
    on.line('etwas anderes')
    expect(spy.quit).not.toHaveBeenCalled()
    on[way]('stop')
    expect(spy.quit).toHaveBeenCalledOnce()
    expect(spy.exit).not.toHaveBeenCalled()
    expect(door.isOpen()).toBe(false)
    expect(registered().ipc).toBe(0)
  })

  it('bleibt die Tür zu, nennt er den Grund und endet', async () => {
    const door = memoryAgentDoor()
    door.failOpen = 'file-failed'
    const { events, spy } = serve({ agentDoorHost: () => door.host })
    await settle()
    expect(events).toEqual([{ event: 'closed', reason: 'file-failed' }])
    expect(spy.quit).toHaveBeenCalledOnce()
  })

  it('sagt, wenn der Server minimap in den Einstellungen aus ist, und ändert das nicht', async () => {
    writeFileSync(join(run.folder, 'settings.json'), JSON.stringify({ mcpServerMinimap: false }))
    const { app, events } = serve()
    await settle()
    expect(events).toEqual([{ event: 'ready', server: 'off' }])
    app.dispose()
  })

  it('scheitert der Start, endet er mit 1, ohne einen Dialog zu zeigen', async () => {
    const { shell, spy } = fakeShell()
    const given = parts()
    const cli = channel()
    const broken = {
      ...given,
      menu: () => {
        throw new Error('Menü kaputt')
      }
    }
    serveCore(broken, shell, cli.port)
    await settle()
    expect(spy.exit).toHaveBeenCalledWith(1)
    expect(given.system.dialog.fatal).not.toHaveBeenCalled()
    expect(cli.events).toEqual([])
  })

  it('hält schon jemand die Einzelinstanz, endet er still; die CLI fragt dann die Tür', () => {
    const { events, spy } = serve({}, fakeShell({ single: false }))
    expect(spy.exit).toHaveBeenCalledWith(0)
    expect(events).toEqual([])
  })
})
