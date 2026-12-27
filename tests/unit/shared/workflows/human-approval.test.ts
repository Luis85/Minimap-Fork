import { describe, expect, it } from 'vitest'
import type { RunControl } from '@src/shared/contract/workflow-runs'
import { grantsApproval, onlyTheHuman, type RunLineage } from '@src/shared/workflows/human-approval'
import type { WorkflowRun } from '@src/shared/workflows/journal'

/** Ein Lauf, dessen einziger offener Schritt `node` in `status` steht. */
const runAt = (node: object, status = 'unknown') =>
  ({
    definition: { nodes: [{ id: 'schritt', ...node }] },
    checkpoints: [{ state: { pending: [{ invocationId: 1, nodeId: 'schritt', status }] } }]
  }) as unknown as WorkflowRun
const service = (action: object) => ({ kind: 'service', settings: { action } })
const command = { kind: 'command', target: 'build' }
const settle = (outcome: 'completed' | 'failed'): RunControl => ({
  ...{ kind: 'reconcile', runId: 'lauf', sequence: 1, invocationId: 1, outcome }
})

it.each([
  ['ein Schritt für einen Menschen', { kind: 'human' }],
  ['ein Auftrag, den ein Mensch abnimmt', { kind: 'prompt' }],
  ['ein aufgerufener Workflow', { kind: 'call', calledWorkflowId: 'kind', calledVersion: '1' }],
  ['ein aufgerufener Workflow als Dienst', service({ kind: 'workflow', target: 'kind@1' })],
  ['eine Rücknahme', service({ ...command, compensates: 'eins' })],
  ['Git', service({ kind: 'git', operation: 'merge', target: 'main' })],
  ['ein Dienst außerhalb', service({ kind: 'external', target: 'https://example.com' })]
])('%s: „erledigt“ wäre eine Freigabe, „gescheitert“ nicht', (_name, node) => {
  expect(grantsApproval(settle('completed'), runAt(node))).toBe(true)
  expect(grantsApproval(settle('failed'), runAt(node))).toBe(false)
  // Mit einem Fehlerweg ginge der Lauf auch dann weiter.
  const onward = { ...node, settings: { ...('settings' in node ? node.settings : {}), onError: 'f' } }
  expect(grantsApproval(settle('failed'), runAt(onward))).toBe(true)
  // An einem Schritt, der nicht ungeklärt ist, nennt der Lauf selbst seinen Grund.
  expect(grantsApproval(settle('completed'), runAt(node, 'waiting'))).toBe(false)
})

it('das Warten auf die Uhr fragt niemanden, eine Entscheidung schon', () => {
  const waiting = (wait: object) => runAt({ kind: 'human', settings: { wait } })
  expect(grantsApproval(settle('completed'), waiting({ kind: 'timer', minutes: 5 }))).toBe(false)
  expect(grantsApproval(settle('completed'), waiting({ kind: 'decision' }))).toBe(true)
})

it('ein einfacher Dienst fragt niemanden; eine Antwort ist immer eine Freigabe', () => {
  expect(grantsApproval(settle('completed'), runAt(service(command)))).toBe(false)
  const answer: RunControl = {
    ...{ kind: 'answer', runId: 'lauf', sequence: 1, invocationId: 1, questionId: 'frage', answer: 'ja' }
  }
  expect(grantsApproval(answer, runAt(service(command)))).toBe(true)
})

describe('Abzweigen hinter einer erteilten Freigabe (E319)', () => {
  const nodes = [
    { id: 'freigabe', kind: 'human' },
    { id: 'uhr', kind: 'human', settings: { wait: { kind: 'timer', minutes: 5 } } },
    { id: 'dienst', ...service(command) },
    { id: 'aufruf', kind: 'call', calledWorkflowId: 'kind', calledVersion: '1' }
  ]
  const waiting = (nodeId: string) => ({ pending: [{ invocationId: 1, nodeId, status: 'waiting' }] })
  /** Ein Lauf: Schritt `nodeId` wartet, dann kommt `point`, danach läuft der Dienst. */
  const run = (nodeId: string, point: object, more: object = {}) =>
    ({
      ...{ runId: 'lauf', definition: { nodes } },
      checkpoints: [
        { kind: 'start', state: { pending: [] } },
        { kind: 'ask', state: waiting(nodeId) },
        { invocationId: 1, sequence: 3, issued: [2], state: { pending: [] }, ...point },
        { kind: 'complete', state: { pending: [] } }
      ],
      ...more
    }) as unknown as WorkflowRun
  const none: RunLineage = { get: () => undefined, calledBy: () => undefined }
  const at = (sequence: number): RunControl => ({ kind: 'fork', runId: 'lauf', sequence })
  /** Je Prüfpunkt des Laufs, ob dort nur der Mensch abzweigt. */
  const only = (given: WorkflowRun, lineage: RunLineage = none) =>
    given.checkpoints.map((_, index) => onlyTheHuman(at(index + 1), given, lineage))

  it('gilt ab der Antwort, davor nicht; einen fehlenden Prüfpunkt nennt der Lauf selbst', () => {
    const approved = run('freigabe', { kind: 'answer', decision: 'accept' })
    expect(only(approved)).toEqual([false, false, true, true])
    expect(only(run('freigabe', { kind: 'answer' }))).toEqual([false, false, true, true])
    expect(onlyTheHuman(at(9), approved, none)).toBe(false)
  })

  it.each([
    ['abgelehnt', 'freigabe', { kind: 'answer', decision: 'reject' }],
    ['von einer benannten Entscheidung nicht freigegeben', 'freigabe', { kind: 'answer', refused: true }],
    ['zurückgegeben', 'freigabe', { kind: 'answer', decision: 'revise' }],
    ['abgelaufen', 'freigabe', { kind: 'timeout' }],
    ['die Uhr', 'uhr', { kind: 'answer' }],
    ['ein geklärter einfacher Dienst', 'dienst', { kind: 'reconcile', outcome: 'completed' }],
    ['als gescheitert gemeldet', 'freigabe', { kind: 'reconcile', outcome: 'failed' }]
  ])('%s: Das ist keine erteilte Freigabe', (_name, nodeId, point) => {
    expect(only(run(nodeId, point))).toEqual([false, false, false, false])
  })

  it('ein Schritt mit Freigabe, den der Mensch als erledigt meldete, zählt wie eine Antwort', () => {
    expect(only(run('freigabe', { kind: 'reconcile', outcome: 'completed' }))).toEqual([false, false, true, true])
  })

  it('ein abgezweigter Lauf steht dahinter, wenn sein Ursprung es tat, auch über mehrere und ohne lesbaren Ursprung', () => {
    const first = run('freigabe', { kind: 'answer', decision: 'accept' })
    const forkOf = (runId: string, from: string, sequence: number) =>
      ({
        ...{ runId, definition: { nodes }, source: { runId: from, sequence, kind: 'fork' } },
        checkpoints: [{ kind: 'fork', state: { pending: [] } }]
      }) as unknown as WorkflowRun
    const runs = new Map(
      [first, forkOf('b', 'lauf', 3), forkOf('c', 'b', 1), forkOf('d', 'lauf', 2)].map((one) => [one.runId, one])
    )
    const runOf = (id: string) => runs.get(id)
    const lineage = { ...none, get: runOf }
    expect(['b', 'c', 'd'].map((id) => only(runOf(id)!, lineage))).toEqual([[true], [true], [false]])
    expect(only(forkOf('e', 'fort', 1), lineage)).toEqual([true])
    // Ein altes Journal ohne Art der Herkunft erkennt man am ersten Prüfpunkt; ein Neustart fragt neu.
    const { source, ...old } = runOf('b')!
    expect(only({ ...old, source: { runId: source!.runId, sequence: 3 } }, lineage)).toEqual([true])
    const again = { ...run('freigabe', { kind: 'timeout' }), source: { runId: 'lauf', sequence: 4, kind: 'restart' } }
    expect(only(again as WorkflowRun, lineage)).toEqual([false, false, false, false])
  })

  it('ohne belegte Auswahl sagt die Fortsetzung, ob die Antwort freigab', () => {
    const next = (kind: string | undefined) => {
      const { checkpoints, ...rest } = run('freigabe', { kind: 'answer' })
      const after = kind ? [{ kind, invocationId: 2, state: { pending: [] } }] : []
      return { ...rest, checkpoints: [...checkpoints.slice(0, 3), ...after] } as unknown as WorkflowRun
    }
    expect(only(next(undefined))).toEqual([false, false, true])
    for (const kind of ['complete', 'fail', 'unknown'])
      expect(only(next(kind)), kind).toEqual([false, false, true, true])
    for (const kind of ['reject', 'ask']) expect(only(next(kind)), kind).toEqual([false, false, false, false])
  })

  it('eine Freigabe im aufgerufenen Workflow zählt beim Aufrufer, sobald der Aufruf endete', () => {
    const parent = run('aufruf', { kind: 'complete' })
    const child = (point: object) => run('freigabe', point, { runId: 'kind', source: { runId: 'lauf', kind: 'call' } })
    const lineage = (called: WorkflowRun | undefined): RunLineage => ({
      get: () => undefined,
      calledBy: (runId, invocationId) => (runId === 'lauf' && invocationId === 1 ? called : undefined)
    })
    const given = [false, false, true, true]
    expect(only(parent, lineage(child({ kind: 'answer', decision: 'accept' })))).toEqual(given)
    expect(only(parent, lineage(child({ kind: 'timeout' })))).toEqual([false, false, false, false])
    // Nicht zu finden, oder der Mensch meldete den Aufruf selbst als erledigt.
    expect(only(parent, lineage(undefined))).toEqual(given)
    expect(only(run('aufruf', { kind: 'reconcile', outcome: 'completed' }), lineage(undefined))).toEqual(given)
    expect(only(run('aufruf', { kind: 'reconcile', outcome: 'failed' }), lineage(undefined))).toEqual([
      ...[false, false, false, false]
    ])
  })
})
