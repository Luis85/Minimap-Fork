import { expect, it } from 'vitest'
import type { RunControl } from '@src/shared/contract/workflow-runs'
import { grantsApproval } from '@src/shared/workflows/human-approval'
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
  // An einem Schritt, der nicht ungeklärt ist, nennt der Lauf selbst seinen Grund.
  expect(grantsApproval(settle('completed'), runAt(node, 'waiting'))).toBe(false)
})

it('ein einfacher Dienst fragt niemanden; eine Antwort ist immer eine Freigabe', () => {
  expect(grantsApproval(settle('completed'), runAt(service(command)))).toBe(false)
  const answer: RunControl = {
    ...{ kind: 'answer', runId: 'lauf', sequence: 1, invocationId: 1, questionId: 'frage', answer: 'ja' }
  }
  expect(grantsApproval(answer, runAt(service(command)))).toBe(true)
})
