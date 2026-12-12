import type { DiagnosisAction } from '@src/shared/agent-inbox/diagnosis'
import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import InboxDiagnosis from '@src/renderer/src/components/agent-inbox/InboxDiagnosis.vue'

it('zeigt Diagnose und bereinigte Exportvorschau, ohne den Anbieter zu starten', async () => {
  const report = {
    threads: 1,
    agents: 2,
    messages: 3,
    invalid: 0,
    orphaned: 1,
    failed: 0,
    uncertain: 0,
    provider: 'unavailable',
    journal: 'damaged',
    connections: 0,
    pending: 0,
    records: { delivery: 0, publication: 0, checkpoint: 0, claims: 0 }
  } as const
  const diagnose = vi.fn(async (operation: DiagnosisAction) => ({ value: { ...report, operation } }))
  const { wrapper } = mountWithApp(InboxDiagnosis, { api: { inbox: { diagnose } } })
  await flushPromises()
  expect(wrapper.text()).toContain('Beschädigt')
  expect(wrapper.text()).toContain('Nicht verfügbar')
  expect(wrapper.text()).toContain('Verwaist')
  await wrapper.get('[data-action="export"]').trigger('click')
  await flushPromises()
  expect(wrapper.get('pre').text()).toContain('"orphaned": 1')
  expect(diagnose.mock.calls.map((args) => args[0])).toEqual(['check', 'export'])
  wrapper.unmount()
})
