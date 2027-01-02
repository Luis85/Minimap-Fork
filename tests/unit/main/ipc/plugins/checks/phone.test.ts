/** Checks am gekoppelten Gerät (checks/14): dieselben Dienste wie am Fenster, mit echten Checks aus Dateien im Speicher. */
import { describe, expect, it, vi } from 'vitest'
import { checkDeviceHandlers } from '@src/main/agent-api/devices/check-handlers'
import { createInteractiveExecutor } from '@src/main/workflows'
import { askWorkflows } from '@src/main/ipc/plugins/checks/ask-workflows'
import { checkOverview } from '@src/main/ipc/plugins/checks/overview'
import { checkResult } from '@src/shared/checks/results'
import type { Measurement, RunOrigin } from '@src/shared/checks/measurements'
import type { GrantRequest } from '@src/shared/workflows/grant-requests'
import type { RemoteCheck } from '@src/shared/remote/checks'
import { root } from '../../../workflow/runs/runs-harness'
import { agent, LINT, SCRIPT, world } from '../../../checks/check-world'

const PROJECT = '72735b70-acda-4680-820c-de02ba3f46b4'
const OPENED = 'pull-requests.opened'
const PUSHED = 'pull-requests.commit-pushed'
const AT_PULLS = `title: Lint\nrun: ${SCRIPT}\non: [opened]\n`

async function phone() {
  const all = await world()
  await all.write(LINT, AT_PULLS)
  const kept: Measurement[] = []
  const began = vi.fn(async () => ({ value: null }))
  const origins: RunOrigin[] = []
  const right = { now: true }
  const overview = checkOverview({
    files: all.files,
    pulls: { named: async () => undefined },
    foldersOf: () => [root],
    measurements: { read: async () => ({ runs: kept, origins }) },
    asking: () => askWorkflows((operation, input) => all.gate.answer({ operation, caller: agent, input }) as never)
  })
  const handlers = checkDeviceHandlers({
    services: all.app.services as never,
    projectChecks: () => ({ overview, began }) as never
  })
  const call = async (operation: keyof typeof handlers, input: object = {}) => {
    const answer = await handlers[operation].run({
      ...{ caller: { kind: 'device', id: 'A' }, scope: { environment: root }, input: { project: PROJECT, ...input } },
      signal: new AbortController().signal,
      device: { recheck: () => undefined, current: () => right.now }
    } as never)
    return ('value' in answer ? answer.value : answer) as Record<string, unknown>
  }
  const lint = async () =>
    ((await call('remote.checks'))['checks'] as RemoteCheck[]).find(({ name }) => name === 'lint')!
  const order = async (kind: string, more: object = {}) =>
    call('remote.order-check', { name: 'lint', version: (await lint()).workflow.version, order: kind, ...more })
  const content = () => call('remote.check-content', { name: 'lint' })
  const approve = async () => order('approve', { seen: ((await content()) as unknown as GrantRequest).seen })
  /** Ein Check mit einer Sichtprüfung, freigegeben und gestartet. */
  async function judging() {
    // Wie in der App: Was einen Menschen braucht, fragt ihn.
    const asks = createInteractiveExecutor({} as never)
    all.execute.mockImplementation((input) => asks.execute(input))
    await all.write('.minimap/checks/lint.yaml', 'title: Lint\nconfirm: Passt das Bild?\n')
    if ((await lint()).approval !== 'granted') expect(await approve()).toEqual({})
    expect(await order('run')).toEqual({})
    await vi.waitFor(async () => expect((await lint()).asks).toHaveLength(1))
    const { run } = (await lint()).asks[0]!
    const judge = (verdict: object, more: object = {}) => order('judge', { verdict: { run, ...verdict }, ...more })
    const result = async () => {
      const report = await all.ask('workflows.show-run', { run })
      return checkResult(report as never, [], true)
    }
    return { run, judge, result }
  }
  return { ...all, origins, judging, call, lint, order, content, approve, kept, began, right }
}

describe('freigeben', () => {
  it('zeigt den Inhalt ohne Bitte eines Agenten und gibt genau ihn frei', async () => {
    const { content, approve, lint } = await phone()
    expect(await lint()).toMatchObject({ approval: 'missing', automatic: 'off', events: [OPENED] })
    expect(await content()).toMatchObject({
      ...{ name: 'Lint', askers: [] },
      sources: [{ path: LINT }, { path: SCRIPT, after: 'console.log(1)\n' }]
    })
    expect(await approve()).toEqual({})
    expect(await lint()).toMatchObject({ approval: 'granted' })
    expect(await content()).toEqual({ reason: 'granted' })
  })

  it('gibt nichts frei, was der Mensch so nicht sah', async () => {
    const { content, order, lint, write } = await phone()
    expect(await order('approve', { seen: 'anders' })).toEqual({ reason: 'changed' })
    const { seen } = (await content()) as unknown as GrantRequest
    const { version } = (await lint()).workflow
    await write(SCRIPT, 'console.log(2)\n')
    expect(await order('approve', { seen, version })).toEqual({ reason: 'changed' })
    expect(await order('approve', { seen })).toEqual({ reason: 'changed' })
    await write(SCRIPT, 'const api_key = "sk-ant-api03-abcdefghijklmnopqrstuvwxyz"\n')
    const hidden = (await content()) as unknown as GrantRequest
    expect(await order('approve', { seen: hidden.seen })).toEqual({ reason: 'incomplete' })
    expect(await lint()).toMatchObject({ approval: 'missing' })
  })

  it('entzieht die Freigabe wieder', async () => {
    const { approve, order, lint } = await phone()
    await approve()
    expect(await order('revoke')).toEqual({})
    expect(await lint()).toMatchObject({ approval: 'missing' })
    expect(await order('run')).toEqual({ reason: 'denied' })
  })
})

describe('schalten und starten', () => {
  it('schaltet die Automatik ein und aus; nach einer Änderung pausiert sie', async () => {
    const { approve, order, lint, write } = await phone()
    expect(await order('switch-on', { events: [OPENED] })).toEqual({ reason: 'denied' })
    await approve()
    expect(await order('switch-on', { events: [OPENED] })).toEqual({})
    expect(await lint()).toMatchObject({ automatic: 'on' })
    await write(SCRIPT, 'console.log(2)\n')
    expect(await lint()).toMatchObject({ approval: 'missing', automatic: 'paused' })
    expect(await order('switch-off')).toEqual({})
    expect(await lint()).toMatchObject({ automatic: 'off' })
  })

  it('startet bei den am Handy gewählten Ereignissen, ohne die Datei zu ändern; weniger gehen ohne Rückfrage', async () => {
    const { approve, order, lint, write } = await phone()
    await write(LINT, `title: Lint\nrun: ${SCRIPT}\n`)
    await approve()
    expect(await lint()).toMatchObject({ on: [], events: [], automatic: 'off' })
    expect(await order('narrow', { events: [PUSHED] })).toEqual({ reason: 'changed' })
    expect(await order('switch-on', { events: [OPENED, PUSHED] })).toEqual({})
    expect(await lint()).toMatchObject({ on: [], events: [OPENED, PUSHED], automatic: 'on' })
    expect(await order('narrow', { events: [PUSHED] })).toEqual({})
    expect(await lint()).toMatchObject({ events: [PUSHED], automatic: 'on', approval: 'granted' })
    expect(await order('narrow', { events: [OPENED, PUSHED] })).toEqual({ reason: 'changed' })
    expect(await lint()).toMatchObject({ events: [PUSHED] })
  })

  it('startet einen freigegebenen Check und hält fest, an welchem Stand', async () => {
    const { approve, order, began, runs } = await phone()
    await approve()
    expect(await order('run')).toEqual({})
    const run = runs().at(-1)!.runId
    expect(began).toHaveBeenCalledExactlyOnceWith({ environment: root, run })
  })

  it('tut nichts mehr, wenn der Rechner das Recht inzwischen entzog', async () => {
    const { approve, order, lint, right } = await phone()
    await approve()
    right.now = false
    expect(await order('switch-on', { events: [OPENED] })).toEqual({ reason: 'access-revoked' })
    expect(await lint()).toMatchObject({ automatic: 'off' })
  })

  it('kennt nur Checks, keine anderen Workflows', async () => {
    const { call } = await phone()
    const order = { name: 'bauen', version: 'v1', order: 'run' }
    expect(await call('remote.order-check', order)).toEqual({ reason: 'gone' })
    expect(await call('remote.check-content', { name: 'bauen' })).toEqual({ reason: 'gone' })
  })
})

describe('Sichtprüfung', () => {
  it.each([
    [true, 'passed'],
    [false, 'failed']
  ])('wartet auf den Menschen, und sein Urteil %s ist das eine Ergebnis: %s', async (passed, state) => {
    const { judging, lint, origins } = await phone()
    const { run, judge, result } = await judging()
    origins.push({ run, commit: 'abc' })
    expect((await lint()).asks).toEqual([{ run, commit: 'abc' }])
    expect(await lint()).toMatchObject({ confirm: 'Passt das Bild?', runs: [{ state: 'held' }] })
    expect(await judge({ passed, note: 'angesehen' })).toEqual({})
    await vi.waitFor(async () => expect(await result()).toMatchObject({ state, manual: true, note: 'angesehen' }))
    expect((await lint()).asks).toEqual([])
    expect(await judge({ passed: !passed })).toEqual({ reason: 'changed' })
    expect(await result()).toMatchObject({ state })
  })

  it('gilt nur für den gezeigten Lauf in der gezeigten Fassung und nicht ohne das Recht', async () => {
    const { judging, order, lint, right } = await phone()
    const { judge } = await judging()
    expect(await order('judge', { verdict: { run: 'fremd', passed: true } })).toEqual({ reason: 'changed' })
    expect(await judge({ passed: true }, { version: 'alt' })).toEqual({ reason: 'changed' })
    right.now = false
    expect(await judge({ passed: true })).toEqual({ reason: 'access-revoked' })
    right.now = true
    expect((await lint()).asks).toHaveLength(1)
  })

  it('kein Weg eines Agenten entscheidet sie, und keiner lässt sie als bestanden gelten', async () => {
    const all = await phone()
    const { judging, lint, ask, runs } = all
    const { run } = await judging()
    const one = () => runs().find(({ runId }) => runId === run)!
    const at = one().checkpoints.at(-1)!
    const [step] = at.state.pending
    const { invocationId, questionId } = step!
    const here = { runId: run, sequence: at.sequence }
    const answer = JSON.stringify({ questionId, choice: 'accept', evidence: 'ich', values: { passed: true } })
    expect(await ask('workflows.answer', { ...here, invocationId, questionId, answer })).toHaveProperty('reason')
    for (const outcome of ['completed', 'failed'])
      expect(await ask('workflows.reconcile', { ...here, invocationId, outcome })).toHaveProperty('reason')
    for (const way of ['retry', 'intercept'])
      await ask(`workflows.${way}`, { ...here, ...(way === 'retry' && { invocationId }) })
    for (let sequence = 1; sequence <= at.sequence; sequence++) await ask('workflows.fork', { runId: run, sequence })
    const judge = { name: 'lint', version: (await lint()).workflow.version, order: 'judge', confirmed: true }
    const verdict = { run, passed: true }
    expect(await ask('remote.order-check', { project: PROJECT, ...judge, verdict })).toHaveProperty('reason')
    const told = all.app.services.use('workflowRuns', { caller: agent, environment: root }, (runs) =>
      runs.judge({ runId: run, passed: true, evidence: 'ich' })
    )
    expect(await told).toEqual({ reason: 'denied' })
    // Ein Agent darf neu starten; der neue Lauf wartet wieder auf den Menschen.
    const now = one().checkpoints.at(-1)!.sequence
    await ask('workflows.restart', { runId: run, sequence: now })
    for (const { checkpoints } of runs()) expect(checkpoints.at(-1)?.state.status).not.toBe('completed')
    expect((await lint()).runs.map(({ state }) => state)).not.toContain('passed')
  })
})

it('zeigt die jüngsten fünf Läufe, die übliche Dauer und eine geänderte Fassung', async () => {
  const { lint, kept } = await phone()
  for (let at = 1; at <= 6; at++)
    kept.push({
      ...{ run: `r${at}`, check: 'lint', state: 'passed', version: 'alt', waitedMs: 0 },
      ...{ startedAt: Date.now() - 1000 + at, durationMs: 10 }
    })
  const shown = await lint()
  expect(shown.runs.map(({ run }) => run)).toEqual(['r6', 'r5', 'r4', 'r3', 'r2'])
  expect(shown).toMatchObject({ typicalMs: 10, approval: 'changed' })
})
