/**
 * Pull Requests lesen, vom Datensatz über den echten Anbieter bis `az` (git/14): welcher Grund kommt, wenn der Dienst nicht
 * antwortet oder nicht gefragt werden darf, was dabei hinausgeht und was ein Abbruch beendet.
 */
import { describe, expect, it } from 'vitest'
import { codex, owner, ownAgent, U } from '@tests/support/agent-api-example'
import { recorded } from '@tests/support/pull-request-records'
import { azureDevOps, PATCH, recordFiles } from '@tests/support/pull-request-world'
import { azureWorld } from './reading.testutil'

it('Einzelheiten liest jeder Agent mit einem Aufruf', async () => {
  for (const caller of [codex, ownAgent]) {
    const { inspect, provider, azure } = azureWorld()
    expect(await inspect(caller, 'azure')).toMatchObject({
      value: { checks: [{ name: 'Bau', state: 'passed', required: true }], login: 'Kim' }
    })
    expect(provider.inspect).toHaveBeenCalledOnce()
    expect(azure.pullRequest).toHaveBeenCalledOnce()
  }
})

it('ohne Netz zeigt die Liste den letzten Stand mit seiner Zeit und fragt nicht noch einmal', async () => {
  const { service, azure, sent } = azureWorld()
  azure.pullRequests.mockResolvedValue({ value: [] })
  expect(await service.sync(U, new AbortController().signal)).toHaveProperty('value')
  azure.pullRequests.mockResolvedValue({ reason: 'timeout' })
  expect(await service.sync(U, new AbortController().signal)).toEqual({ reason: 'timeout' })
  const before = sent()
  expect(before).toBeGreaterThan(0)
  expect(await service.readingFor(U, codex).list()).toMatchObject({
    value: { syncedAt: expect.any(Number), items: [{}, {}, {}] }
  })
  expect(sent()).toBe(before)
})

it.each([
  ...(['timeout', 'unavailable'] as const),
  ...(['program-missing', 'extension-missing', 'signed-out', 'not-found-or-denied'] as const)
])('%s von az steht neben dem lokalen Vergleich', async (reason) => {
  const { inspect, azure } = azureWorld()
  azure.pullRequest.mockResolvedValue({ reason })
  expect(await inspect(codex, 'azure')).toMatchObject({ value: { remoteProblem: reason, diff: PATCH } })
})

describe('nur über die bestätigte Verbindung (E288)', () => {
  it.each([
    ['switched-off', { extension: false }, 0],
    ['not-connected', { confirmed: false }, 1],
    ['other-project', { project: 'Fremd' }, 1]
  ] as const)('%s: der Grund steht da, und kein Aufruf geht an den Dienst', async (reason, given, calls) => {
    const { service, inspect, provider, sent } = azureWorld(given)
    expect(await service.readingFor(U, codex).list()).toMatchObject({ value: { items: [{ id: 'azure' }, {}, {}] } })
    const inspected = await inspect(codex, 'azure')
    expect(inspected).toMatchObject({ value: { remoteProblem: reason, diff: PATCH, checks: [] } })
    expect(await inspect(owner, 'azure')).toEqual(inspected)
    // Ohne Kopplung zählt nur Git; der Grund betrifft ihn nicht.
    expect(await inspect(codex, 'lokal')).toMatchObject({ value: { diff: PATCH } })
    expect(sent()).toBe(0)
    // Die Verbindung prüft der Anbieter selbst, bevor er `az` startet; ist er aus, fragt ihn niemand.
    expect(provider.inspect).toHaveBeenCalledTimes(2 * calls)
  })
})

it('local vergleicht nur Commits und fragt niemanden', async () => {
  const { inspect, asked, sent } = azureWorld()
  expect(await inspect(codex, 'azure', { local: true })).toMatchObject({ value: { onlyLocal: true, diff: PATCH } })
  expect([asked(), sent()]).toEqual([0, 0])
})

it('CI-Läufe gibt es nur bei GitHub: ein Grund, und nichts geht hinaus', async () => {
  const { service, asked, sent } = azureWorld()
  const { signal } = new AbortController()
  const reading = service.readingFor(U, codex)
  for (const id of ['azure', 'lokal']) {
    expect(await reading.runs({ id }, signal)).toEqual({ reason: 'unsupported' })
    expect(await reading.logs({ id, run: 71, attempt: 2 }, signal)).toEqual({ reason: 'unsupported' })
  }
  expect([asked(), sent()]).toEqual([0, 0])
})

it('wer abbricht, beendet sein az und kein anderes', async () => {
  const platform = { ...azureDevOps, number: 13 }
  const { inspect, azure, row } = azureWorld({
    files: { ...recordFiles(), ...recorded('zweiter', { platform }).file }
  })
  const running: { signal: AbortSignal; go: () => void }[] = []
  azure.pullRequest.mockImplementation(async (_connection, number, signal) => {
    await new Promise<void>((go) => {
      running.push({ signal, go })
      signal.addEventListener('abort', () => go())
    })
    return { value: { ...row, number } }
  })
  const gone = new AbortController()
  const [first, second] = [inspect(codex, 'azure', { signal: gone.signal }), inspect(codex, 'zweiter')]
  await expect.poll(() => running.length).toBe(2)
  gone.abort()
  expect(await first).toEqual({ reason: 'cancelled' })
  expect(running.map(({ signal }) => signal.aborted)).toEqual([true, false])
  running[1]!.go()
  expect(await second).toMatchObject({ value: { login: 'Kim' } })
})
