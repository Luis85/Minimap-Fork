import { expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'
import { harnessDetails } from '@src/shared/contract/harness-details'
import { terminalTurns } from '@src/shared/harness/turns'
import HarnessPage from '@src/renderer/src/components/harness-details/HarnessPage.vue'
it('verwirft eine verspätete Auswahl nach dem Zurückwechseln', async () => {
  const api = createFakeApi()
  const rows = terminalTurns('s', 'demo', [
    { kind: 'message', role: 'user', text: 'B' },
    { kind: 'message', role: 'user', text: 'A' }
  ])
  let finish = () => {}
  const pending = new Promise<void>((resolve) => {
    finish = resolve
  })
  api.answer(harnessDetails.turns, async ({ key }) => {
    if (key) await pending
    return { rows, detail: rows[key ? 1 : 0]!, more: false }
  })
  const { wrapper } = mountWithApp(HarnessPage, { api, language: 'en' })
  await flushPromises()
  const buttons = wrapper.findAll('.rows button')
  await buttons[1]!.trigger('click')
  await buttons[0]!.trigger('click')
  finish()
  await flushPromises()
  expect(wrapper.get('.meta').text()).toContain('Turn 2')
  await wrapper.findAll('.flow button')[0]!.trigger('click')
  await wrapper.get('.heading button').trigger('click')
  expect(wrapper.get('pre').text()).toBe('A')
  wrapper.unmount()
})
it('fixiert die Antwort auch nach dem Herausrollen und folgt erst auf Wunsch wieder', async () => {
  const api = createFakeApi()
  let count = 6
  api.answer(harnessDetails.turns, ({ key }) => {
    const rows = terminalTurns(
      's',
      'demo',
      Array.from({ length: count }, (_, i) => [
        { kind: 'message' as const, role: 'user' as const, text: 'Frage ' + i },
        { kind: 'message' as const, role: 'assistant' as const, text: 'Antwort ' + i }
      ]).flat()
    )
    return { rows, detail: (key ? rows.find((row) => row.key === key) : rows[0]) ?? null, more: false }
  })
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
  const { wrapper } = mountWithApp(HarnessPage, { api, language: 'en' })
  try {
    await flushPromises()
    expect(wrapper.findAll('.rows button')).toHaveLength(5)
    await wrapper.findAll('.flow button')[3]!.trigger('click')
    expect(wrapper.text()).not.toContain('Antwort')
    await wrapper.get('.heading button').trigger('click')
    expect(wrapper.text()).toContain('Antwort 5')
    count = 110
    await vi.advanceTimersByTimeAsync(3100)
    await flushPromises()
    expect(wrapper.text()).toContain('Antwort 5')
    expect(wrapper.text()).toContain('Outside the log')
    await wrapper.findAll('.tabs button')[1]!.trigger('click')
    expect(wrapper.findAll('.rows button')).toHaveLength(100)
    await wrapper.findAll('.controls button').at(-1)!.trigger('click')
    await flushPromises()
    expect(wrapper.get('.meta').text()).toContain('110')
    expect(wrapper.text()).not.toContain('Antwort 5')
  } finally {
    wrapper.unmount()
    vi.useRealTimers()
  }
})
