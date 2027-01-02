import { flushPromises } from '@vue/test-utils'
import { expect, it } from 'vitest'
import CostToolExport from '@src/renderer/src/components/costs/CostToolExport.vue'
import { costContext } from '@src/renderer/src/costs/cost-totals'
import { contract } from '@src/shared/contract'
import { folderData } from '@tests/fakes/cost-folder'
import { sid } from '@tests/fakes/session-id'
import { mountWithApp } from '@tests/unit/mount'

function setup() {
  const match = { provider: 'claude', sessionId: sid('a'), name: 'Read' }
  const stat = { ...match, day: '2026-12-18', calls: 1, succeeded: 1, failed: 0, timed: 0, durationMs: 0 }
  const context = costContext(
    folderData({ toolStats: [stat, { ...stat, name: 'Edit' }, { ...stat, sessionId: sid('b') }] }),
    7
  )
  const call = {
    ...match,
    id: '1',
    status: 'succeeded' as const,
    at: Date.parse('2026-12-18T12:00Z'),
    input: 'Vorschautext'
  }
  const previews = { enabled: true, calls: [call, { ...call, name: 'Edit', input: 'geheim' }] }
  const { api, wrapper } = mountWithApp(CostToolExport, {
    props: { context, group: 'ordinary', session: 'a', selected: 'Read', previews }
  })
  let text = ''
  api.answer(contract.costs.exportTools, (input) => {
    text = input.text
    return { kind: 'saved' }
  })
  async function save() {
    await wrapper.get('button').trigger('click')
    await flushPromises()
    return JSON.parse(text)
  }
  return { wrapper, save, stat, api }
}

it('exportiert die gefilterte Auswahl ohne Vorschauen, außer bei einmaliger Freigabe', async () => {
  const { wrapper, save, stat } = setup()
  expect(await save()).toMatchObject({
    period: { range: 7 },
    filters: { group: 'ordinary', session: 'a', selected: 'Read' },
    daily: [stat],
    previewCoverage: { included: false }
  })
  expect(wrapper.get('[role=status]').text()).toBe('JSON gespeichert.')
  await wrapper.get('input').setValue(true)
  expect((await save()).previews).toMatchObject([{ input: 'Vorschautext' }])
  expect(await save()).not.toHaveProperty('previews')
})

it('verwirft die Freigabe bei Filterwechsel und meldet einen abgebrochenen Dialog nicht als Erfolg', async () => {
  const { wrapper, save, api } = setup()
  await wrapper.get('input').setValue(true)
  await wrapper.setProps({ selected: '' })
  expect(await save()).not.toHaveProperty('previews')
  await wrapper.setProps({ previews: undefined })
  expect(wrapper.find('input').exists()).toBe(false)
  api.answer(contract.costs.exportTools, () => ({ kind: 'cancelled' }))
  await wrapper.get('button').trigger('click')
  await flushPromises()
  expect(wrapper.find('[role=status]').exists()).toBe(false)
})
