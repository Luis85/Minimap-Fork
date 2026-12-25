/** Merge bei Azure DevOps (azure-devops/11): Sperren, der bestätigte Commit, und gemergt erst bei `completed`. */
import { describe, expect, it } from 'vitest'
import type { AzurePullRequest } from '@src/main/ports/azure-devops'
import { connection, head, other, row, setup } from './pull-request-writing.testutil'

const merged = { value: null }
const pending = { reason: 'merge-pending' }

describe('Merge', () => {
  it('liest nach den Checks PR, beide Spitzen und Konto noch einmal, schreibt und liest den Abschluss nach', async () => {
    const { writes, order, pause, merge } = setup()
    expect(await merge({ strategy: 'merge' } as never)).toEqual(merged)
    expect(order.slice(0, 2)).toEqual(['pr', 'checks'])
    expect(order.slice(2, 6).toSorted()).toEqual(['account', 'pr', 'tip', 'tip'])
    expect(order.slice(6)).toEqual(['complete', 'pr'])
    expect(pause).toHaveBeenCalledOnce()
    const at = { connection: { ...connection, repository: 'app' }, repository: 'app', number: 12 }
    const how = { head, strategy: 'merge' }
    expect(writes.complete).toHaveBeenCalledExactlyOnceWith(at, how, expect.any(AbortSignal))
  })
  it.each<[string, Partial<AzurePullRequest>, string]>([
    ['ein Entwurf', { draft: true }, 'blocked'],
    ['das Label blocked', { labels: ['blocked'] }, 'blocked'],
    ['ein verworfener PR', { status: 'abandoned' }, 'blocked'],
    ['ein anderer Commit', { head: other }, 'stale'],
    ['ein anderes Ziel', { target: 'refs/heads/release' }, 'stale'],
    ['ein anderer Commit, schon gemergt', { status: 'completed', head: other }, 'stale'],
    ['ein Konflikt', { mergeStatus: 'conflicts' }, 'conflict'],
    ['ein gescheiterter Merge', { mergeStatus: 'failure' }, 'conflict'],
    ['eine nicht erfüllte Policy', { mergeStatus: 'rejectedByPolicy' }, 'blocked'],
    ['ein unbekanntes Wort', { mergeStatus: 'neu' }, 'blocked'],
    ['ein anderes Repository', { repository: 'anderes' }, 'not-found-or-denied']
  ])('sperrt: %s', async (_name, more, reason) => {
    const { writes, merge } = setup(more)
    expect(await merge()).toEqual({ reason })
    expect(writes.complete).not.toHaveBeenCalled()
  })
  it('fragt den Dienst nicht bei fremdem Repository oder ohne Konto', async () => {
    const { order, merge } = setup()
    expect(await merge({ repository: 'nordlicht/Nordlicht App/anderes' })).toEqual({ reason: 'forbidden' })
    expect(await merge({ account: '' })).toEqual({ reason: 'forbidden' })
    expect(order).toEqual([])
  })
  it('liest die Checks neu: Nach dem Entwurf stehen Pflicht-Policies da, und eine leere Liste ist nicht bestanden', async () => {
    const { azure, writes, merge } = setup()
    const run = { id: 1, pipeline: { id: 3, name: 'CI' }, status: 'completed', result: 'succeeded' }
    azure.pullRequestRuns.mockResolvedValue({ value: [{ ...run, commit: row.mergeCommit }] })
    azure.pullRequestPolicies.mockResolvedValue({ value: [{ name: 'Freigabe', status: 'queued', required: true }] })
    expect(await merge()).toEqual({ reason: 'blocked' })
    azure.pullRequestRuns.mockResolvedValue({ value: [] })
    azure.pullRequestPolicies.mockResolvedValue({ value: [] })
    expect(await merge()).toEqual({ reason: 'blocked' })
    azure.pullRequestPolicies.mockResolvedValue({ reason: 'timeout' })
    expect(await merge()).toEqual({ reason: 'blocked' })
    expect(writes.complete).not.toHaveBeenCalled()
  })
  it.each([
    ['der Head beim PR', { row: { head: other } }],
    ['die Spitze des Quell-Branches', { tips: { 'feature/csv': other } }],
    ['die Spitze des Ziels', { tips: { main: other } }],
    ['der probeweise Merge', { row: { mergeCommit: other } }]
  ])('mergt nicht, wenn sich während der Prüfung etwas bewegt: %s', async (_name, move) => {
    const { azure, service, writes, merge } = setup()
    azure.pullRequestStatuses.mockImplementation(async () => {
      service.row = { ...service.row, ...('row' in move && move.row) }
      service.tips = { ...service.tips, ...('tips' in move && move.tips) }
      return { value: [] }
    })
    expect(await merge()).toEqual({ reason: 'stale' })
    expect(writes.complete).not.toHaveBeenCalled()
  })
  it('mergt nicht, wenn der PR während der Prüfung zum Entwurf wird oder das Konto wechselt', async () => {
    const { azure, service, writes, merge } = setup()
    azure.account.mockResolvedValueOnce({ value: { id: 'jemand', name: 'Kim' } })
    expect(await merge()).toEqual({ reason: 'forbidden' })
    azure.pullRequestStatuses.mockImplementation(async () => {
      service.row.draft = true
      return { value: [] }
    })
    expect(await merge()).toEqual({ reason: 'blocked' })
    expect(writes.complete).not.toHaveBeenCalled()
  })
  it('sucht den Quell-Branch eines Forks nicht im eigenen Repository', async () => {
    const { service, writes, merge } = setup({ fork: true })
    service.tips = { 'feature/csv': other, main: service.tips.main }
    expect(await merge()).toEqual(merged)
    expect(writes.complete).toHaveBeenCalledOnce()
  })
  it.each([['stale'], ['blocked'], ['not-found-or-denied']] as const)(
    'gibt die Ablehnung des Dienstes weiter: %s',
    async (reason) => {
      const { writes, merge } = setup()
      writes.complete.mockResolvedValueOnce({ reason })
      expect(await merge()).toEqual({ reason })
    }
  )
})

describe('Der Abschluss', () => {
  const accepted = { ...row, mergeStatus: 'queued' }
  it('dauert länger: Das steht da, und der zweite Klick liest nur nach', async () => {
    const { writes, service, pause, merge } = setup()
    writes.complete.mockImplementation(async () => {
      service.row = accepted
      return { value: accepted }
    })
    expect(await merge()).toEqual(pending)
    expect(pause.mock.calls.length).toBeLessThanOrEqual(10)
    expect(await merge()).toEqual(pending)
    service.row = { ...accepted, status: 'completed', mergeStatus: 'succeeded' }
    expect(await merge()).toEqual(merged)
    expect(writes.complete).toHaveBeenCalledOnce()
  })
  it('kommt während des Wartens', async () => {
    const { writes, service, pause, merge } = setup()
    writes.complete.mockResolvedValue({ value: accepted })
    service.row = { ...row }
    pause.mockImplementation(async () => {
      if (pause.mock.calls.length === 3) service.row = { ...row, status: 'completed' }
    })
    expect(await merge()).toEqual(merged)
    expect(pause).toHaveBeenCalledTimes(3)
  })
  it.each([
    [{ mergeStatus: 'conflicts' }, 'conflict'],
    [{ mergeStatus: 'failure' }, 'conflict'],
    [{ mergeStatus: 'rejectedByPolicy' }, 'blocked'],
    [{ status: 'abandoned' }, 'blocked']
  ] as const)('scheitert beim Dienst: %o heißt %s, nie gemergt', async (more, reason) => {
    const { writes, service, merge } = setup()
    writes.complete.mockImplementation(async () => {
      service.row = { ...accepted, ...more }
      return { value: accepted }
    })
    expect(await merge()).toEqual({ reason })
  })
  it('bleibt nach der Annahme offen, wenn das Nachlesen scheitert oder die Erweiterung endet', async () => {
    const { azure, writes, source, merge } = setup()
    writes.complete.mockImplementation(async () => {
      azure.pullRequest.mockRejectedValueOnce(new Error('weg')).mockResolvedValue({ reason: 'timeout' })
      return { value: accepted }
    })
    expect(await merge()).toEqual(pending)
    const ending = setup()
    ending.writes.complete.mockImplementation(async () => {
      ending.source.dispose()
      return { value: accepted }
    })
    expect(await ending.merge()).toEqual(pending)
    source.dispose()
  })
  it('hört beim ersten gescheiterten Nachlesen auf: Ein Abruf kann bis zur Zeitgrenze dauern und hält die Sperre', async () => {
    const { azure, writes, pause, merge } = setup()
    writes.complete.mockImplementation(async () => {
      azure.pullRequest.mockResolvedValue({ reason: 'timeout' })
      return { value: accepted }
    })
    expect(await merge()).toEqual(pending)
    expect(pause).toHaveBeenCalledOnce()
  })
  it('ist nach einer verlorenen Antwort unbekannt; der nächste Versuch liest zuerst nach, auch mit neuem Dienst', async () => {
    const { writes, merge } = setup()
    writes.complete.mockResolvedValueOnce({ reason: 'maybe-written' })
    expect(await merge()).toEqual({ reason: 'maybe-written' })
    writes.complete.mockRejectedValueOnce(new Error('weg'))
    expect(await merge()).toEqual({ reason: 'maybe-written' })
    const done = setup({ status: 'completed' })
    expect(await done.merge()).toEqual(merged)
    const running = setup({ mergeStatus: 'queued' })
    expect(await running.merge()).toEqual(pending)
    expect(done.order).toEqual(['pr'])
    expect(running.writes.complete).not.toHaveBeenCalled()
    // Kam er nie an, geht er nach denselben Prüfungen noch einmal hinaus.
    expect(await merge()).toEqual(merged)
  })
  it('gilt auch, wenn der wartende Merge ohne Abschluss endet: kein zweiter im selben Klick', async () => {
    const { service, writes, pause, merge } = setup({ mergeStatus: 'queued' })
    pause.mockImplementation(async () => void (service.row = { ...row }))
    expect(await merge()).toEqual(pending)
    expect(writes.complete).not.toHaveBeenCalled()
    expect(pause).toHaveBeenCalledOnce()
  })
})
