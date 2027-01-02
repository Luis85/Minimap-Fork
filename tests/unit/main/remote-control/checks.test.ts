/** Checks und Zugriff am Handy (checks/14): was über den lokalen Server geht und welche Fragen ans Tor daraus werden. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkClient } from '@src/main/agent-api'
import { accessRequestDeviceHandlers } from '@src/main/agent-api/devices/access-request-handlers'
import type { DeviceConnection } from '@src/main/ports/device-gate'
import type { RemoteChecks } from '@src/main/ports/remote-control'
import { absolutePath } from '@src/shared/brands'
import { checkContentPath, checkDocumentPath, pullChecksPath } from '@src/shared/remote/checks'
import { fakeRemoteChat } from '@tests/fakes/remote-chat'
import { grantRequest } from '@tests/support/grant-request'
import { pairedDevice } from '../adapters/remote-control/paired-device'

const cleanups: (() => unknown)[] = []
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup()
})
const [first, second] = ['72735b70-acda-4680-820c-de02ba3f46b4', '0b0e7c0e-6a35-4c55-9c0a-5f0f8f5b8a11'] as const
const run = { project: first, name: 'lint', version: '2', order: 'run' } as const
const holder = { kind: 'client', clientId: 'codex-1' } as never
const decision = { project: first, holder, since: 5, decision: 'grant', confirmed: true } as const
const COMMIT = 'c'.repeat(40)
const documentAt = { title: 'Fertig', path: 'FERTIG.md', text: '# Fertig', version: '2' }
const request = { holder, name: 'Codex', level: 'control', since: 5 } as const

describe('am Tor', () => {
  function client(answers: Record<string, (input: never) => object>) {
    const call = vi.fn(async (operation: string, input: object) => answers[operation]?.(input as never))
    return { call, checks: checkClient({ call } as unknown as DeviceConnection) }
  }
  const projects = () => ({ value: [first, second].map((id) => ({ id, name: id === first ? 'laden' : 'blog' })) })

  it('nennt die Checks jedes offenen Projekts, auch eines, dessen Checks sich nicht lesen lassen', async () => {
    const overview = { checks: [], groups: [], broken: ['.minimap/checks/x.yaml'] }
    const { checks, call } = client({
      'remote.projects': projects,
      'remote.checks': ({ project }: { project: string }) =>
        project === first ? { value: overview } : { reason: 'failed' }
    })
    expect(await checks.list()).toEqual([
      { id: first, name: 'laden', overview },
      { id: second, name: 'blog' }
    ])
    expect(call.mock.calls.map(([operation]) => operation)).not.toContain('remote.access-requests')
  })

  it.each([
    ['den Inhalt vor der Freigabe', { value: grantRequest() }, { content: grantRequest() }],
    ['schon freigegeben', { reason: 'granted' }, { reason: 'granted' }],
    ['keinen solchen Check', { reason: 'gone' }, { reason: 'gone' }],
    ['kein Recht mehr', { reason: 'access-revoked' }, { reason: 'failed' }],
    ['eine unlesbare Antwort', { value: { fremd: true } }, { reason: 'failed' }]
  ])('nennt beim Prüfen %s', async (_, answer, expected) => {
    const { checks } = client({ 'remote.check-content': () => answer })
    expect(await checks.content(first, 'lint')).toEqual(expected)
  })

  it.each([
    [{ value: { checks: [], groups: [], broken: [] } }, { overview: { checks: [], groups: [], broken: [] } }],
    [{ reason: 'gone' }, { reason: 'gone' }],
    [{ reason: 'failed' }, { reason: 'failed' }],
    [{ value: { fremd: true } }, { reason: 'failed' }]
  ])('liest die Checks eines Pull Requests: %j', async (answer, expected) => {
    const { checks, call } = client({ 'remote.checks': () => answer })
    expect(await checks.ofPull(first, second)).toEqual(expected)
    expect(call).toHaveBeenCalledExactlyOnceWith('remote.checks', { project: first, pull: second })
  })

  it.each([
    [{ value: documentAt }, { document: documentAt }],
    [{ value: { title: 'Fertig' } }, { reason: 'failed' }],
    [{ reason: 'missing' }, { reason: 'missing' }],
    [{ reason: 'no-access' }, { reason: 'failed' }]
  ])('liest das Dokument eines Checks: %j', async (answer, expected) => {
    const { checks, call } = client({ 'remote.check-document': () => answer })
    const at = { project: first, name: 'fertig', commit: COMMIT }
    expect(await checks.document({ ...at, pull: undefined })).toEqual(expected)
    expect(call).toHaveBeenCalledExactlyOnceWith('remote.check-document', at)
  })

  it('ohne Verbindung zum Tor lässt sich kein Inhalt lesen', async () => {
    const at = { project: first, name: 'fertig', commit: COMMIT }
    expect(await checkClient(undefined).document(at)).toEqual({ reason: 'failed' })
    expect(await checkClient(undefined).content(first, 'lint')).toEqual({ reason: 'failed' })
  })

  it('sammelt die Bitten um Zugriff mit ihrem Projekt', async () => {
    const { checks } = client({
      'remote.projects': projects,
      'remote.access-requests': ({ project }: { project: string }) =>
        project === first ? { value: { requests: [request] } } : { reason: 'no-access' }
    })
    expect(await checks.access()).toEqual([{ projectId: first, project: 'laden', request }])
  })

  it.each([
    ['gone', 'gone'],
    ['changed', 'changed'],
    ['denied', 'denied'],
    ['incomplete', 'incomplete'],
    ['access-revoked', 'right'],
    ['operation-failed', 'failed']
  ])('sagt dem Handy bei „%s“, was es bedeutet', async (reason, expected) => {
    const { checks, call } = client({ 'remote.order-check': () => ({ reason }) })
    const current = () => true
    expect(await checks.order(run, current)).toEqual({ reason: expected })
    expect(call).toHaveBeenCalledExactlyOnceWith('remote.order-check', run, { deviceCurrent: current })
  })
})

describe('offene Gruppen (checks/25)', () => {
  const order = { project: first, title: 'Kriterien', required: true }
  it.each([
    [{ ok: true, value: {} }, { value: true }],
    [{ reason: 'exists' }, { reason: 'exists' }],
    [{ reason: 'access-revoked' }, { reason: 'right' }],
    [{ reason: 'operation-failed' }, { reason: 'failed' }]
  ])('speichert am Tor: %j', async (answer, expected) => {
    const call = vi.fn(async () => answer)
    const checks = checkClient({ call } as unknown as DeviceConnection)
    const current = () => true
    expect(await checks.saveGroup(order, current)).toEqual(expected)
    expect(call).toHaveBeenCalledExactlyOnceWith('remote.save-check-group', order, { deviceCurrent: current })
  })
})

describe('über den Server', () => {
  async function phone(rights?: { control: true }) {
    const checks = {
      list: vi.fn<RemoteChecks['list']>(async () => [{ id: first, name: 'laden' }]),
      ofPull: vi.fn<RemoteChecks['ofPull']>(async () => ({ overview: { checks: [], groups: [], broken: [] } })),
      content: vi.fn<RemoteChecks['content']>(async () => ({ content: grantRequest() })),
      document: vi.fn<RemoteChecks['document']>(async () => ({ document: documentAt })),
      access: vi.fn<RemoteChecks['access']>(async () => [{ projectId: first, project: 'laden', request }]),
      order: vi.fn<RemoteChecks['order']>(async () => ({ value: true })),
      saveGroup: vi.fn<RemoteChecks['saveGroup']>(async () => ({ value: true })),
      decideAccess: vi.fn<RemoteChecks['decideAccess']>(async () => ({ value: true }))
    }
    return { ...(await pairedDevice(fakeRemoteChat({ id: 'profil', checks }), cleanups, rights)), checks }
  }

  it('die Checks sieht jedes gekoppelte Gerät, Inhalt und Bitten nur, wer freigeben darf', async () => {
    const { call, checks } = await phone()
    expect((await call('/checks')).status).toBe(200)
    expect((await call(checkContentPath(first, 'lint'))).status).toBe(403)
    expect((await call('/access')).status).toBe(403)
    expect(checks.content).not.toHaveBeenCalled()
    expect(checks.access).not.toHaveBeenCalled()
  })

  it('die eigenen Checks eines Pull Requests haben eine eigene Adresse, ihr Inhalt nennt ihn mit', async () => {
    const { call, checks } = await phone({ control: true })
    expect((await call(pullChecksPath(first, second))).status).toBe(200)
    expect(checks.ofPull).toHaveBeenCalledExactlyOnceWith(first, second)
    expect((await call(pullChecksPath(first, 'pr-csv'))).status).toBe(400)
    expect((await call(checkContentPath(first, 'lint', second))).status).toBe(200)
    expect(checks.content).toHaveBeenCalledExactlyOnceWith(first, 'lint', second)
  })

  it('ein Dokument liest jedes gekoppelte Gerät; annehmen darf es nur, wer freigeben darf', async () => {
    const path = checkDocumentPath(first, 'fertig', COMMIT, second)
    const { call, checks } = await phone()
    expect((await call(path)).status).toBe(200)
    expect(checks.document).toHaveBeenCalledExactlyOnceWith({
      ...{ project: first, commit: COMMIT, name: 'fertig', pull: second }
    })
    expect((await call(checkDocumentPath(first, 'fertig', 'main'))).status).toBe(400)
    const decide = { ...run, order: 'decide', decision: { commit: COMMIT, passed: true } }
    const control = await phone({ control: true })
    expect((await control.call('/checks', decide)).status).toBe(204)
    // Ohne den Commit, dem sie gilt, ist es keine Entscheidung.
    expect((await control.call('/checks', { ...run, order: 'decide' })).status).toBe(400)
  })

  it('eine Gruppe ändert man nur mit ihrem gezeigten Stand', async () => {
    const { call, checks } = await phone({ control: true })
    const order = { project: first, title: 'Kriterien', required: true }
    expect((await call('/check-groups', order)).status).toBe(204)
    expect(checks.saveGroup).toHaveBeenCalledExactlyOnceWith(order, expect.any(Function))
    expect((await call('/check-groups', { ...order, name: 'kriterien' })).status).toBe(400)
    checks.saveGroup.mockResolvedValueOnce({ reason: 'exists' })
    const refused = await call('/check-groups', { ...order, name: 'kriterien', revision: 'r1' })
    expect(refused.status).toBe(409)
  })

  it('verlangt die zweite Bestätigung, wo etwas erteilt wird, und sonst nicht', async () => {
    const { call, checks } = await phone({ control: true })
    const { confirmed: _, ...unconfirmed } = decision
    for (const [path, order] of [
      ['/checks', { ...run, order: 'switch-on', events: ['pull-requests.opened'] }],
      ['/checks', { ...run, order: 'approve', seen: 'stand-1' }],
      ['/checks', { ...run, order: 'approve', confirmed: true }],
      ['/checks', { ...run, order: 'switch-on', confirmed: true }],
      ['/checks', { ...run, order: 'switch-on', events: [], confirmed: true }],
      ['/checks', { ...run, order: 'narrow' }],
      ['/checks', { ...run, events: ['pull-requests.opened'] }],
      ['/checks', { ...run, order: 'judge', verdict: { run: 'r1', passed: true } }],
      ['/checks', { ...run, order: 'judge', confirmed: true }],
      ['/checks', { ...run, order: 'judge', verdict: { run: 'r1', passed: true, note: ' ' }, confirmed: true }],
      ['/checks', { ...run, verdict: { run: 'r1', passed: true } }],
      ['/checks', { ...run, zusatz: 1 }],
      ['/checks', { ...run, pull: 'pr-csv' }],
      // Ein eigener Check eines Pull Requests startet nicht von selbst.
      ['/checks', { ...run, pull: second, order: 'switch-off' }],
      ['/access', unconfirmed]
    ] as const)
      expect((await call(path, order)).status).toBe(400)
    expect(checks.order).not.toHaveBeenCalled()
    expect(checks.decideAccess).not.toHaveBeenCalled()
    for (const order of ['run', 'switch-off', 'revoke'])
      expect((await call('/checks', { ...run, order })).status).toBe(204)
    expect((await call('/checks', { ...run, order: 'narrow', events: ['pull-requests.opened'] })).status).toBe(204)
    expect(
      (await call('/checks', { ...run, order: 'switch-on', events: ['pull-requests.opened'], confirmed: true })).status
    ).toBe(204)
    const judge = { ...run, order: 'judge', verdict: { run: 'r1', passed: false }, confirmed: true }
    expect((await call('/checks', judge)).status).toBe(204)
    expect((await call('/access', { ...unconfirmed, decision: 'decline' })).status).toBe(204)
    expect((await call('/access', decision)).status).toBe(204)
  })

  it('ein Urteil über eine Sichtprüfung kommt nur von einem Gerät, das freigeben darf', async () => {
    const { call, checks } = await phone()
    checks.order.mockImplementationOnce(async (_, authorized) => (authorized() ? { value: true } : { reason: 'right' }))
    const judge = { ...run, order: 'judge', verdict: { run: 'r1', passed: true }, confirmed: true }
    expect((await call('/checks', judge)).status).toBe(403)
  })

  it('das Recht gilt noch im Augenblick des Auftrags', async () => {
    const { call, grant, checks } = await phone({ control: true })
    checks.order.mockImplementationOnce(async (_, authorized) => {
      expect(authorized()).toBe(true)
      await grant({ control: false })
      return authorized() ? { value: true } : { reason: 'right' }
    })
    expect((await call('/checks', run)).status).toBe(403)
  })
})

describe('die Entscheidung über den Zugriff', () => {
  function world(level: 'see' | 'control' = 'control') {
    const requests = [{ ...request, level }]
    const granting = {
      list: () => ({ grants: [], requests }),
      grant: vi.fn(() => ({ ok: true as const })),
      preGrant: vi.fn(),
      decline: vi.fn()
    }
    const handlers = accessRequestDeviceHandlers({ granting: granting as never })
    const decide = (input: object) =>
      handlers['remote.decide-access'].run({
        ...{ scope: { environment: absolutePath('/laden') }, input: { ...decision, ...input } },
        ...{ signal: new AbortController().signal, device: { recheck: () => undefined, current: () => true } }
      } as never)
    return { granting, decide }
  }

  it('erteilt für eine Stunde genau die erbetene Stufe und schreibt „am Handy“ ins Journal', async () => {
    const { granting, decide } = world('see')
    expect(await decide({})).toEqual({ ok: true, value: {} })
    expect(granting.grant).toHaveBeenCalledExactlyOnceWith('/laden', { holder, level: 'see', duration: '1h' }, 'phone')
  })

  it('gilt nicht für eine neuere Bitte', async () => {
    const { granting, decide } = world()
    expect(await decide({ since: 4 })).toEqual({ reason: 'gone' })
    expect(granting.grant).not.toHaveBeenCalled()
    await decide({ decision: 'decline' })
    expect(granting.decline).toHaveBeenCalledExactlyOnceWith(holder, '/laden', 'phone')
  })
})
