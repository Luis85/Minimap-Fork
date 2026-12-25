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
import { fakeShell, host, parts, run, settle, started, useComposeFolder } from './compose-fakes'
import { join } from 'node:path'
import { writeFileSync } from 'node:fs'

useComposeFolder()

function channel() {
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
    const late = { address: 'spät', open: () => opening.promise }
    const { events, on, spy } = serve({ agentDoorHost: () => late })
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

  it('meldet sich für Signale erst an, wenn die Hülle bereit ist', async () => {
    const opening = deferred<void>()
    const cli = channel()
    const onSignal = vi.spyOn(cli.port, 'onSignal')
    const app = serveCore(parts(), fakeShell({ ready: opening.promise }).shell, cli.port)
    await settle()
    expect(onSignal).not.toHaveBeenCalled()
    opening.resolve()
    await settle()
    expect(onSignal).toHaveBeenCalledOnce()
    app.dispose()
  })

  it('beendet Electron ihn, während die Tür noch öffnet, wartet er auf sie und räumt sie weg', async () => {
    const opening = deferred<AgentDoorListener>()
    const close = vi.fn()
    const { emit, spy } = serve({ agentDoorHost: () => ({ address: 'spät', open: () => opening.promise }) })
    const event = { preventDefault: vi.fn() }
    emit('before-quit', event)
    expect(event.preventDefault).toHaveBeenCalledOnce()
    await settle()
    await settle()
    expect(spy.quit).not.toHaveBeenCalled()
    opening.resolve({ address: 'spät', dispose: close })
    await settle()
    expect(spy.quit).toHaveBeenCalledOnce()
    expect(close).toHaveBeenCalledOnce()
  })

  it('beendet Electron ihn und nichts läuft, lässt er es durch: Sonst bräche unter macOS das Abmelden ab', async () => {
    const { emit, app } = serve()
    await settle()
    const event = { preventDefault: vi.fn() }
    emit('before-quit', event)
    expect(event.preventDefault).not.toHaveBeenCalled()
    app.dispose()
  })

  describe('mit laufender Arbeit', () => {
    /** Eine offene Umgebung hält den Kern; ihr Fenster ist zu sehen oder nicht. */
    async function working(visible: boolean) {
      const given = parts()
      const page = { kind: 'window', id: 'seite', pageId: 1, isClosed: () => true, isCrashed: () => false }
      const environment = { page, environment: { path: run.folder, name: 'Projekt' } }
      const core = serve({
        ...given,
        windows: (windowParts) => {
          const windows = given.windows(windowParts)
          const registry = { ...windows.registry, environmentPages: () => [environment] }
          return { ...windows, registry } as unknown as typeof windows
        }
      })
      started.visible = visible
      await settle()
      core.events.length = 0
      return { ...core, dialog: given.system.dialog }
    }

    it.each(['before-quit', 'query-session-end'] as const)(
      'hält er ein fremdes Beenden an, jedes Mal, und öffnet keinen Dialog (%s)',
      async (name) => {
        const { app, emit, events, spy, dialog } = await working(false)
        for (const times of [1, 2]) {
          const event = { preventDefault: vi.fn() }
          emit(name, event)
          expect(event.preventDefault).toHaveBeenCalledOnce()
          await settle()
          expect(events).toEqual(Array(times).fill({ event: 'busy' }))
        }
        expect(spy.quit).not.toHaveBeenCalled()
        expect(dialog.message).not.toHaveBeenCalled()
        app.dispose()
      }
    )

    it('meldet er auf jedes Signal busy und läuft weiter', async () => {
      const { app, on, events, spy } = await working(false)
      on.signal('stop')
      on.signal('stop')
      expect(events).toEqual([{ event: 'busy' }, { event: 'busy' }])
      expect(spy.quit).not.toHaveBeenCalled()
      app.dispose()
    })

    it('bleibt alles beim Alten, wenn ein Fenster zu sehen ist: Der Ablauf fragt', async () => {
      const { app, emit, events } = await working(true)
      const event = { preventDefault: vi.fn() }
      emit('before-quit', event)
      expect(event.preventDefault).toHaveBeenCalledOnce()
      await settle()
      expect(events).toEqual([])
      app.dispose()
    })
  })

  it('gibt allen Teilen Dialoge, die ohne sichtbares Fenster nicht aufgehen', async () => {
    const given = parts()
    const { app } = serve(given)
    await settle()
    const dialog = host.windowParts[0]?.dialog
    const question = { kind: 'question' as const, message: '?', buttons: ['Ja', 'Nein'], cancelId: 1 }
    started.visible = false
    expect(await dialog?.message(null, question)).toBe(1)
    expect(given.system.dialog.message).not.toHaveBeenCalled()
    started.visible = true
    expect(await dialog?.message(null, question)).toBe(0)
    expect(given.system.dialog.message).toHaveBeenCalledOnce()
    app.dispose()
  })

  describe('ein zweiter Start im selben Profil', () => {
    it.each([
      ['app', true, true],
      [undefined, true, true],
      ['serve', true, false],
      ['app', false, false]
    ] as const)('als %s, mit Anzeige %s: Fenster %s', async (start, display, opens) => {
      const { app, emit } = serve({}, fakeShell({ display }))
      await settle()
      emit('second-instance', start)
      expect(started.order.includes('fenster.nachVorn')).toBe(opens)
      app.dispose()
    })

    it('ohne Anzeige steht das in der Datei der Tür, damit der zweite Start es sagen kann', async () => {
      const agentDoorHost = vi.fn(() => memoryAgentDoor().host)
      const { app } = serve({ agentDoorHost }, fakeShell({ display: false }))
      await settle()
      expect(agentDoorHost).toHaveBeenCalledWith(expect.anything(), 'linux', true)
      app.dispose()
    })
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
