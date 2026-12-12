import { describe, it, expect } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { startWorkflow, advanceWorkflow } from '@src/shared/workflows/engine'
import type { WorkflowDefinition } from '@src/shared/workflows/model'
import type { WorkflowRun } from '@src/shared/workflows/journal'
import WorkflowDecision from '@src/renderer/src/components/workflows/decisions/WorkflowDecision.vue'

function open() {
  const box = { x: 0, y: 0, width: 40, height: 40 }
  const definition: WorkflowDefinition = {
    id: 'w',
    version: '1',
    name: 'Plan',
    nodes: [
      { ...box, id: 's', kind: 'start' },
      {
        ...box,
        id: 'a',
        kind: 'human',
        settings: {
          completion: 'confirmation',
          artifact: 'review.md',
          reason: 'Abnahme',
          impact: 'Veröffentlichen',
          humanFields: [{ name: 'count', type: 'number', required: true }]
        }
      },
      { ...box, id: 'e', kind: 'end' }
    ],
    lanes: [],
    flows: [
      { id: 'one', sourceId: 's', targetId: 'a' },
      { id: 'two', sourceId: 'a', targetId: 'e' }
    ]
  }
  const result = startWorkflow(definition, 'run')
  if ('reason' in result) throw Error(result.reason)
  const cmd = result.commands[0]!
  const { runId, revision, invocationId, nodeId } = cmd
  const questionId = JSON.stringify({ runId, revision, invocationId, nodeId })
  const wait = advanceWorkflow(definition, result.state, { runId, revision, invocationId, kind: 'ask', questionId })
  if ('reason' in wait) throw Error(wait.reason)
  const run: WorkflowRun = {
    definition,
    runId,
    checkpoints: [{ sequence: 1, kind: 'ask', state: wait.state, at: 0, issued: [], questionId, invocationId }]
  }
  return mountWithApp(WorkflowDecision, { props: { run, invocationId, questionId } })
}

describe('Lokale Workflow-Entscheidung', () => {
  it('zeigt die Folgen und übermittelt eine belegte, typisierte Entscheidung genau einmal', async () => {
    const { wrapper } = open()
    expect(wrapper.text()).toContain('review.md')
    expect(wrapper.text()).toContain('Abnahme')
    expect(wrapper.text()).toContain('Veröffentlichen')
    const form = wrapper.get('form')
    await form.trigger('submit')
    expect(wrapper.emitted('answer')).toBeUndefined()
    await wrapper.get('select').setValue('accept')
    await wrapper.get('textarea').setValue('Bericht gelesen')
    await wrapper.get('input').setValue('x')
    await form.trigger('submit')
    expect(wrapper.emitted('answer')).toBeUndefined()
    await wrapper.get('input').setValue('2')
    await form.trigger('submit')
    await form.trigger('submit')
    expect(wrapper.emitted('answer')).toHaveLength(1)
    expect(wrapper.emitted('answer')![0]).toEqual([{ answer: expect.stringContaining('"count":2') }])
    wrapper.unmount()
  })
  it('verwirft eine veraltete Frage', async () => {
    const { wrapper } = open()
    await wrapper.setProps({ questionId: 'fremd' })
    expect(wrapper.find('form').exists()).toBe(false)
    wrapper.unmount()
  })
})
