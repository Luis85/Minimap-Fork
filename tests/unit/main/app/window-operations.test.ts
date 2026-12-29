/**
 * Das Fenster ruft Operationen durch das Tor (agenten-zugriff/43): `view.show` als Anfrage aus einem Fenster und über
 * die Gesichter für Agenten, mit einem Handler; wer kein Fenster einer Umgebung ist, bekommt einen Grund. Echt sind
 * Router, Tor, Register der Zugriffe, Handler und die Ansicht je Fenster (`createViews`). Beim Zusammenbau, weil der
 * Vergleich die CLI und die MCP-Server braucht; die Ströme prüft `../ipc/routes/operation-streams.test.ts`.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { agentApiHandlers, createAccessRegister, createAgentApiGate, createSessionTokens } from '@src/main/agent-api'
import { askGate } from '@src/main/ipc/routes/agent-operations'
import { routeView } from '@src/main/ipc/routes/view'
import { viewShow, viewWindows } from '@src/shared/agent-api/operations/see-what-the-human-sees'
import { AGENT_API_VERSION } from '@src/shared/agent-api/define-operation'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import { absolutePath } from '@src/shared/brands'
import { operationRequest } from '@src/shared/contract/operation-request'
import { view as viewContract } from '@src/shared/contract/view'
import { de } from '@src/shared/i18n/de'
import { noServices } from '@tests/fakes/agent-board'
import { noCatalog } from '@tests/fakes/agent-catalog'
import { noProposals } from '@tests/fakes/autopilot-proposals'
import type { FakePage } from '@tests/fakes/connection'
import { windowlessCore } from '@tests/fakes/core-status'
import { noEcsModel } from '@tests/fakes/ecs-model'
import { recordingEvents } from '@tests/fakes/event-sink'
import { fakeViewWindows, noShow } from '@tests/fakes/views'
import { fakeWindowCapture } from '@tests/fakes/window-capture'
import { allRefuse, FACES, facesOver } from '@tests/support/agent-api-faces'
import { agentId, U } from '@tests/support/agent-api-example'
import { routeHarness } from '@tests/support/route-harness'
import { noChats } from '@tests/fakes/own-chat'

const V = absolutePath('/v')
const ending: (() => unknown)[] = []
afterEach(async () => {
  for (const end of ending.splice(0).reverse()) await end()
})

function setup() {
  const windows = fakeViewWindows()
  const { views, scopes } = windows
  const access = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose: () => {} }),
    events: recordingEvents(),
    platform: 'posix',
    preGranted: () => ({})
  })
  const handlers = agentApiHandlers({
    ...noShow,
    services: noServices,
    autopilots: noProposals,
    chats: noChats,
    catalog: noCatalog,
    views,
    capture: fakeWindowCapture().capture,
    ecsModel: noEcsModel,
    core: windowlessCore(),
    words: () => ({ page: de.sidebar.pageContext, status: de.status })
  })
  const run = vi.spyOn(handlers['view.show'], 'run')
  const check = vi.spyOn(access, 'check')
  const gate = createAgentApiGate({ operations: KERNEL_OPERATIONS, handlers, access })
  const registry = { environmentOf: windows.environmentOf }
  const route = routeHarness((router) =>
    routeView(router, { ...views, steered: vi.fn() }, { gate: gate.forWindow, registry, scopeOf: scopes.scopeOf })
  )
  const show = (page: FakePage, input = {}) => route.call(viewContract.show, input, page)
  /** Jeder Zugang eines Minimap-Agenten mit der Stufe „Ansicht“ in `U`. */
  async function agentFaces() {
    access.grant({ kind: 'agent', agentId }, U, 'view')
    const sessions = createSessionTokens()
    const { token } = sessions.issue({ agentId, environment: U })
    const { facesOf } = await facesOver(gate, { sessions, clients: { recognize: () => undefined } }, U, ending)
    return facesOf({ agentToken: token })
  }
  return { ...windows, access, agentFaces, check, gate, registry, route, run, show }
}

describe('view.show aus dem Fenster (agenten-zugriff/43)', () => {
  it('ein Handler, zwei Wege: das Fenster und jeder Zugang eines Agenten bekommen dieselbe Ansicht', async () => {
    const { access, agentFaces, check, open, run, show, views } = setup()
    const page = open(1, U)
    views.changed(page, { subject: { kind: 'file', entry: 'src/a.ts', line: 3 }, included: true })
    const own = await show(page)
    expect(own).toMatchObject({ ok: true, value: { subject: { kind: 'file', entry: 'src/a.ts' }, environment: U } })
    expect(check).not.toHaveBeenCalled()
    expect(access.overview(U)).toEqual({ grants: [], requests: [] })
    if (!('ok' in own)) throw new Error(own.reason)

    const faces = await agentFaces()
    for (const face of FACES)
      expect(await faces[face]('view.show', {}), face).toEqual({
        apiVersion: AGENT_API_VERSION,
        ok: true,
        result: own.value
      })
    expect(run.mock.calls.map(([{ caller }]) => caller.kind)).toEqual(['owner', ...FACES.map(() => 'minimap-agent')])
  })

  it('ein eigener Grund der Operation kommt auf jedem Weg gleich an: ohne Ansicht no-window', async () => {
    const { agentFaces, open, show } = setup()
    const page = open(1, U)
    await expect(show(page)).resolves.toEqual({ reason: 'no-window' })
    await allRefuse(await agentFaces(), 'view.show', {}, 'no-window')
  })

  it('zum Fenster geht nur, was der Vertrag nennt: Wert oder Grund, sonst operation-failed', async () => {
    const { open, registry, run, scopes, show, views } = setup()
    const page = open(1, U)
    views.changed(page, { subject: { kind: 'page', page: 'archive' }, included: true })
    const own = await show(page)
    const made = await run.mock.results[0]!.value
    // Der Handler gibt auch die Textfassung; sie bleibt im Hauptprozess.
    expect(made).toHaveProperty('text')
    expect(Object.keys(own)).toEqual(['ok', 'value'])

    const answers = (answer: object) =>
      askGate(
        { gate: { answer: async () => answer as never, subscribe: vi.fn() }, registry, scopeOf: scopes.scopeOf },
        viewContract.show
      )({}, page)
    expect(await answers({ ...own, images: [] })).toEqual(own)
    expect(await answers({ reason: 'no-window', detail: { path: 'window' } })).toEqual({ reason: 'no-window' })
    for (const wrong of [{ ok: true, value: { window: 7 } }, { ok: true }, { reason: 'erfunden' }, {}])
      expect(await answers(wrong), JSON.stringify(wrong)).toEqual({ reason: 'operation-failed' })
  })

  it('die Umgebung ist die des Fensters: ein fremdes Fenster ist outside-scope, die Startseite no-environment', async () => {
    const { check, open, run, show, views } = setup()
    const here = open(1, U)
    const elsewhere = open(2, V)
    for (const page of [here, elsewhere])
      views.changed(page, { subject: { kind: 'page', page: 'archive' }, included: false })
    // „Seite mitsenden“ aus gilt für Agenten, nicht für den Nutzer.
    await expect(show(here, { window: 'window-1' })).resolves.toHaveProperty('ok', true)
    await expect(show(here, { window: 'window-2' })).resolves.toEqual({ reason: 'outside-scope' })
    await expect(show(elsewhere, { window: 'window-2' })).resolves.toHaveProperty('ok', true)
    run.mockClear()
    await expect(show(open(3, undefined))).resolves.toEqual({ reason: 'no-environment' })
    expect(run).not.toHaveBeenCalled()
    expect(check).not.toHaveBeenCalled()
  })

  it('was das Fenster über seinen Aufrufer mitsendet, erreicht das Tor nicht', async () => {
    const { open, run, show, views } = setup()
    const page = open(1, U)
    views.changed(page, { subject: { kind: 'page', page: 'archive' }, included: true })
    await show(page, { caller: { kind: 'owner', environment: V }, environment: V })
    expect(run.mock.calls[0]![0]).toMatchObject({ caller: { kind: 'owner', environment: U }, input: {} })
    expect(run.mock.calls[0]![0].input).toEqual({})
  })

  it('schließt das Fenster oder lädt es neu, bricht der Aufruf ab; nach der Antwort hängt nichts mehr am Bereich', async () => {
    for (const how of [undefined, 'reload'] as const) {
      const { open, run, scopes, show, views } = setup()
      const page = open(1, U)
      views.changed(page, { subject: { kind: 'page', page: 'archive' }, included: true })
      let answered = () => {}
      const waiting = new Promise<void>((resolve) => (answered = resolve))
      run.mockImplementationOnce(() => waiting.then(() => ({ reason: 'no-window' })))
      const signal = (call: number) => run.mock.calls[call]?.[0].signal
      const asked = show(page)
      await vi.waitFor(() => expect(run).toHaveBeenCalledOnce())
      expect(signal(0)?.aborted).toBe(false)
      scopes.endScopeOf(page, how)
      expect(signal(0)?.aborted).toBe(true)
      answered()
      await asked
      views.changed(page, { subject: { kind: 'page', page: 'archive' }, included: true })
      await show(page)
      scopes.endScopeOf(page, how)
      expect(signal(1)?.aborted).toBe(false)
    }
  })
})

describe('operationRequest', () => {
  it('nimmt Kennung, Eingabe und Ausgabe aus dem Katalog; nur ein Fenster darf rufen, Lesen trägt reads', () => {
    const entry = operationRequest(viewWindows)
    expect(entry).toMatchObject({ channel: viewWindows.id, operation: viewWindows.id, reads: true })
    expect(entry.input).toBe(viewWindows.input)
    expect(entry.clients).toEqual(['window'])
    const navigating = operationRequest({ ...viewShow, effect: 'navigate' })
    expect(navigating.reads).toBe(false)
  })
})
