/** Die private Fläche kann auch im Composer oder ohne eingerichteten Datenordner ins Bild geraten (release/08). */
import { describe, expect, it } from 'vitest'
import { captureHandler } from '@src/main/agent-api/view/capture'
import type { ViewState } from '@src/main/view'
import type { CallerInEnvironment } from '@src/shared/agent-api/caller'
import type { ShownFilesAnswer } from '@src/shared/agent-api/view'
import { absolutePath } from '@src/shared/brands'
import { fakeWindowCapture } from '@tests/fakes/window-capture'
import { codex, ownAgent, owner, U } from '@tests/support/agent-api-example'
import { deferred } from '@tests/support/deferred'
import { sid } from '@tests/fakes/session-id'

const failed = { reason: 'capture-failed' }
const clear: ShownFilesAnswer = { environment: U, entries: [], other: false }
const blocked: ShownFilesAnswer = { environment: null, entries: [], other: true }
const state: ViewState = {
  window: { kind: 'window', windowId: 'window-1' },
  environment: U,
  observedAt: '2026-12-29T10:00:00.000Z',
  subject: { kind: 'page', page: 'archive' },
  visibility: 'shown',
  included: true
}
type Step = 'access' | 'before' | 'shoot' | 'encode' | 'snapshot' | 'after'

/** Kein Datenordner und kein hiddenFor. Jede Phase kann den laufenden Aufruf entwerten. */
function setup(watched = true) {
  const size = { width: 20, height: 10, scale: 1 }
  const { capture, shots } = fakeWindowCapture({ 1: size, 2: size })
  const steps: Step[] = []
  const stop = new AbortController()
  const window: { state: ViewState; page: number; active: boolean; reply: ShownFilesAnswer | undefined } = {
    state,
    page: 1,
    active: true,
    reply: clear
  }
  const actions: Partial<Record<Step, () => void | Promise<void>>> = {}
  async function step(phase: Step) {
    steps.push(phase)
    await actions[phase]?.()
  }
  const shownFiles = {
    watchShown: () => ({
      current: () => window.active,
      async next(last: boolean) {
        await step(last ? 'after' : 'before')
        return window.reply
      }
    })
  }
  const handler = captureHandler({
    stateFor: () => window.state,
    views: { pageOf: () => window.page },
    shownFiles: watched ? shownFiles : undefined,
    capture: {
      async shoot(page) {
        await step('shoot')
        return capture.shoot(page)
      },
      async encodePng(bitmap, size) {
        await step('encode')
        return capture.encodePng(bitmap, size)
      }
    },
    async snapshotOf({ included: _included, ...snapshot }) {
      await step('snapshot')
      return { ...snapshot, text: 'Ansicht' }
    },
    now: () => new Date()
  })
  async function run(caller: CallerInEnvironment = ownAgent) {
    const request = { input: {}, caller, signal: stop.signal }
    const scope = await handler.scope(request)
    if ('reason' in scope) return scope
    await step('access')
    return handler.run({ ...request, scope })
  }
  return { window, actions, steps, shots, run, stop }
}

describe('Private Fensteraufnahme', () => {
  it('umfasst Aufnahme, Kodieren und Ansicht auch ohne Dateiprüfung für alle Aufrufer', async () => {
    for (const caller of [owner, codex, ownAgent]) {
      const { steps, run } = setup()
      expect(await run(caller)).toMatchObject({ ok: true, images: [{}] })
      expect(steps).toEqual(['access', 'before', 'shoot', 'encode', 'snapshot', 'after'])
    }
  })

  it('gibt ohne Wächter oder ohne eine der Antworten kein Bild', async () => {
    for (const caller of [owner, codex]) {
      const missing = setup(false)
      expect(await missing.run(caller)).toEqual(failed)
      expect(missing.shots).toEqual([])
      for (const phase of ['before', 'after'] as const) {
        const { run, window, actions, shots } = setup()
        actions[phase] = () => {
          window.reply = undefined
        }
        expect(await run(caller)).toEqual(failed)
        expect(shots).toEqual(phase === 'before' ? [] : [1])
      }
    }
  })

  it('verwirft ein Bild auch beim Öffnen des Feedbackdialogs während der Ansichtsermittlung', async () => {
    for (const phase of ['before', 'shoot', 'encode', 'snapshot', 'after'] as const) {
      const { run, window, actions, shots } = setup()
      actions[phase] = () => {
        window.reply = blocked
      }
      expect(await run(), phase).toEqual(failed)
      expect(shots).toEqual(phase === 'before' ? [] : [1])
    }
  })

  it('wechselt nach der Zugriffsprüfung nicht zum inzwischen fokussierten Fenster', async () => {
    const { run, window, actions, shots } = setup()
    actions.access = () => {
      window.state = { ...state, window: { kind: 'window', windowId: 'window-2' } }
      window.page = 2
    }
    expect(await run()).toEqual(failed)
    expect(shots).toEqual([])
  })

  it('behält das Bild, wenn beim Fokus nur der Zeitpunkt derselben Meldung wechselt', async () => {
    const { run, window, actions, steps } = setup()
    actions.encode = () => {
      window.state = { ...state, observedAt: '2026-12-29T10:00:00.001Z' }
    }
    expect(await run()).toMatchObject({ ok: true, images: [{}] })
    expect(steps).toEqual(['access', 'before', 'shoot', 'encode', 'snapshot', 'after'])
  })

  it('behält das Bild, wenn sich auf derselben Fläche nur Cursor, Status, Titel oder Zähler ändern', async () => {
    const entry = 'src/a.ts'
    const session = { kind: 'session', sessionId: sid('a'), title: 'Alt', status: 'needs-you' } as const
    const changes: [ViewState['subject'], ViewState['subject']][] = [
      [
        { kind: 'file', entry, line: 3 },
        { kind: 'file', entry, line: 4, selection: { from: 4, to: 6 } }
      ],
      [session, { ...session, title: 'Neu', status: 'running' }],
      [
        { kind: 'grid', counts: { running: 1 } },
        { kind: 'grid', counts: { running: 2 } }
      ]
    ]
    for (const [before, after] of changes) {
      for (const inPane of [false, true]) {
        const { run, window, actions } = setup()
        const shown = (subject: ViewState['subject']) =>
          inPane ? { ...state, panes: [subject] } : { ...state, subject }
        window.state = shown(before)
        actions.shoot = () => {
          window.state = shown(after)
        }
        expect(await run(), before.kind).toMatchObject({ ok: true, images: [{}] })
      }
    }
  })

  it('verwirft das Bild, wenn eine andere Datei, Session oder Fläche daneben erscheint', async () => {
    const file = (entry: string) => ({ kind: 'file', entry, line: 1 }) as const
    const session = (id: string) => ({ kind: 'session', sessionId: sid(id), title: 'A', status: 'running' }) as const
    const changes: [Partial<ViewState>, Partial<ViewState>][] = [
      [{ subject: file('a.ts') }, { subject: file('b.ts') }],
      [{ subject: session('a') }, { subject: session('b') }],
      [{ panes: [file('a.ts')] }, { panes: [file('a.ts'), file('b.ts')] }]
    ]
    for (const [before, after] of changes) {
      const { run, window, actions } = setup()
      window.state = { ...state, ...before }
      actions.shoot = () => {
        window.state = { ...state, ...after }
      }
      expect(await run()).toEqual(failed)
    }
  })

  it('prüft Seitenkennung, Verbindung und Stand vor der Aufnahme und vor der Ausgabe erneut', async () => {
    for (const phase of ['before', 'after'] as const) {
      for (const change of [
        { page: 2 },
        { active: false },
        { state: { ...state, environment: absolutePath('/neu') } },
        { state: { ...state, visibility: 'minimized' } },
        { state: { ...state, included: false } },
        { state: { ...state, subject: { kind: 'page', page: 'board' } } }
      ]) {
        const { run, window, actions, shots } = setup()
        actions[phase] = () => {
          Object.assign(window, change)
        }
        expect(await run(), phase).toEqual(failed)
        expect(shots).toEqual(phase === 'before' ? [] : [1])
      }
    }
  })

  it('beendet bei Abbruch eine wartende Kodierung und lässt die späte Antwort liegen', async () => {
    const { actions, run, stop, steps } = setup()
    const started = deferred<void>()
    const late = deferred<void>()
    actions.encode = () => {
      started.resolve()
      return late.promise
    }
    const result = run()
    await started.promise
    stop.abort()
    expect(await result).toEqual(failed)
    late.resolve()
    // Die verspätete Kodierung läuft aus. Die Aufnahme darf nicht in der nächsten Phase fortfahren.
    await new Promise<void>((resolve) => setImmediate(resolve))
    expect(steps).toEqual(['access', 'before', 'shoot', 'encode'])
  })
})
