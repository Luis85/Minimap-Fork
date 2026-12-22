import { it, expect, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import { createFakeApi } from '@tests/unit/fake-api'
import { harnessDetails } from '@src/shared/contract/harness-details'
import { terminalTurns } from '@src/shared/harness/turns'
import HarnessPage from '@src/renderer/src/components/harness-details/HarnessPage.vue'
async function setup() {
  const api = createFakeApi()
  const rows = terminalTurns('session', 'demo', [
    { kind: 'message', role: 'user', text: 'Sensitive A' },
    { kind: 'message', role: 'user', text: 'Sensitive B' }
  ])
  const step = { kind: 'tool' as const, name: 'private', output: 'secret', duration: 400, at: 200, state: 'failed' }
  const change = {
    path: 'private.ts',
    verified: true,
    patch: '- old\n+ new',
    clipped: false,
    added: 1,
    removed: 1,
    sequence: 2
  }
  api.answer(harnessDetails.turns, ({ key }) => {
    const row = rows.find((item) => item.key === key) ?? rows[0]!
    return {
      rows,
      detail: {
        ...row,
        at: 100,
        firstOutput: 155,
        endedAt: 2000,
        tools: 2,
        costUSD: 1.75,
        changes: [change],
        steps: [step, { ...step, state: 'completed', at: 900 }]
      },
      more: false
    }
  })
  const { wrapper } = mountWithApp(HarnessPage, { api, language: 'en' })
  await flushPromises()
  const button = (name: string) => wrapper.findAll('button').find((b) => b.text().trim() === name)!
  return { api, wrapper, button }
}
it('hält die Diffs verdeckt, vergleicht zwei Stände und zeigt Trends und Systeme', async () => {
  const { wrapper, button } = await setup()
  expect(wrapper.text()).toContain('Time to first output')
  await button('Changes').trigger('click')
  expect(wrapper.text()).not.toContain('private.ts')
  await button('Reveal text and file paths').trigger('click')
  expect(wrapper.text()).toContain('Verified diff')
  expect(wrapper.text()).toContain('+ new')
  await button('Compare').trigger('click')
  await button('Set baseline').trigger('click')
  await wrapper.findAll('.rows button')[1]!.trigger('click')
  await flushPromises()
  expect(wrapper.get('table').text()).toContain('Turn 2')
  await button('Reveal text and file paths').trigger('click')
  expect(wrapper.text()).toContain('Sensitive A')
  expect(wrapper.text()).toContain('Sensitive B')
  await button('Costs').trigger('click')
  expect(wrapper.text()).toContain('1.75')
  await button('System map').trigger('click')
  expect(wrapper.get('.nodes').text()).toContain('Tool')
  await button('Trends').trigger('click')
  expect(wrapper.text()).toContain('Average duration')
  wrapper.unmount()
})
it('exportiert nur freigegebene Kennzahlen ohne Pfade, Texte und IDs', async () => {
  const { api, wrapper, button } = await setup()
  await button('Report').trigger('click')
  const text = wrapper.get('pre').text()
  expect(text).toContain('Run report')
  expect(text).not.toMatch(/Sensitive|private|secret|session|demo/)
  await button('Copy Markdown').trigger('click')
  expect(vi.mocked(api.clipboard.writeText)).toHaveBeenCalledWith(text)
  wrapper.unmount()
})
