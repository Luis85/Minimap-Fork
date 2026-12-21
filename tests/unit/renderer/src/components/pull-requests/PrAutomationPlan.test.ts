import { mount } from '@vue/test-utils'
import { describe, it, expect } from 'vitest'
import PrAutomationPlan from '@src/renderer/src/components/pull-requests/PrAutomationPlan.vue'
import PrRemoteDiscussion from '@src/renderer/src/components/pull-requests/PrRemoteDiscussion.vue'
import type { PullRequest } from '@src/shared/pull-requests'

describe('Vorbereitung eines PR-Auftrags', () => {
  it('sperrt die Vorschau, berücksichtigt das Budget und übergibt nur die gewählte Fassung', async () => {
    const binding = { id: 'pr', branch: 'feature', contextId: 'work', head: 'abc' }
    const tickets = ['A', 'B', 'C'].map((path) => ({ path, title: path, hash: 'v1', eligible: path !== 'C' }))
    const view = mount(PrAutomationPlan, { props: { busy: false, plan: { binding, tickets, free: 2 } } })
    expect(view.findAll('input:enabled')).toHaveLength(0)
    await view.get('select').setValue('automatic')
    await view.findAll('select')[1]!.setValue('1')
    const boxes = view.findAll('input[type=checkbox]')
    await boxes[0]!.setValue(true)
    expect(boxes[1]!.attributes('disabled')).toBeDefined()
    await view.get('input[type=number]').setValue('0')
    expect(view.get('button').attributes('disabled')).toBeDefined()
    await view.get('input[type=number]').setValue('5')
    await view.get('button').trigger('click')
    expect(view.emitted('start')).toEqual([
      [{ binding, tickets: [{ path: 'A', hash: 'v1' }], parallel: 1, startMinutes: 5 }]
    ])
    view.unmount()
  })
  it('bereitet eine Antwort oder Beschreibung ausschließlich als Vorschau vor', async () => {
    const pr: PullRequest = {
      id: '1',
      title: 'PR',
      description: 'Lokal',
      stage: 'design',
      owner: null,
      branch: 'feature',
      base: 'main',
      contextId: null,
      worktree: null,
      local: true,
      closed: false,
      merged: false,
      approval: null,
      github: null,
      tickets: [],
      notes: [],
      blockers: [],
      favorite: false
    }
    const remote = {
      login: 'Ada',
      description: 'GitHub',
      repository: 'example/repo',
      head: 'abc',
      number: 7,
      threads: [{ id: 11, title: 'Kommentar' }]
    }
    const view = mount(PrRemoteDiscussion, { props: { pr, remote, busy: false, draft: 'Hallo', reply: null } })
    await view.get('select').setValue('11')
    expect(view.emitted('update:reply')).toEqual([[11]])
    for (const button of view.findAll('button')) await button.trigger('click')
    expect(view.emitted('prepare')?.flat().sort()).toEqual(['comment', 'pull', 'push'])
    view.unmount()
  })
})
