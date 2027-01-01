import { it, expect } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import WorkflowService from '@src/renderer/src/components/workflows/inspector/WorkflowService.vue'

it('zeigt den Einzeltest eines Dienstes ohne Start und setzt die Kompensation ausdrücklich', async () => {
  const node = {
    id: 'job',
    kind: 'service' as const,
    x: 0,
    y: 0,
    width: 50,
    height: 50,
    settings: {
      action: { kind: 'command', target: 'npm test' },
      completion: 'command',
      outputs: [{ name: 'ok', type: 'boolean', required: true }]
    }
  }
  const doc = { id: 'test', name: 'Test', nodes: [{ ...node, id: 'prior' }, node], lanes: [], flows: [] }
  const { wrapper, api } = mountWithApp(WorkflowService, { props: { node, doc } })
  expect(wrapper.text()).toContain('Vorschau ohne Ausführung')
  const fields = wrapper.findAll('details textarea')
  await fields[1]?.setValue('{"ok":true}')
  expect(wrapper.get('pre').text()).toContain('"ok": true')
  await wrapper.get('select[name=compensates]').setValue('prior')
  expect(wrapper.emitted('patch')?.[0]?.[0]).toMatchObject({ action: { kind: 'command', compensates: 'prior' } })
  expect(api.workflows.publish).not.toHaveBeenCalled()
  expect(api.workflows.save).not.toHaveBeenCalled()
  wrapper.unmount()
})

it('trägt die Entscheidung eines Gates als Tabellenzeile ein, statt eine Datei anzulegen', async () => {
  const place = { x: 0, y: 0, width: 50, height: 50 }
  const action = { kind: 'file', target: 'plan.md', text: '| {{date}} |', timeoutMs: 60000 }
  const node = { ...place, id: 'job', kind: 'service' as const, settings: { action, completion: 'artifact' } }
  const gate = { ...place, id: 'gate', name: 'Freigabe', kind: 'human' as const }
  const doc = { id: 'test', name: 'Test', nodes: [gate, node], lanes: [], flows: [] }
  const { wrapper } = mountWithApp(WorkflowService, { props: { node, doc } })
  expect(wrapper.find('input[name=service-heading]').exists()).toBe(false)
  await wrapper.get('select[name=service-decision]').setValue('gate')
  const chosen = { ...action, decision: { nodeId: 'gate', heading: '## Gates' } }
  expect(wrapper.emitted('patch')?.[0]?.[0]).toEqual({ action: chosen })
  await wrapper.setProps({ node: { ...node, settings: { ...node.settings, action: chosen } } })
  expect(wrapper.text()).toContain('Tabellenzeile')
  await wrapper.get('input[name=service-heading]').setValue('## Entscheidungen')
  expect(wrapper.emitted('patch')?.[1]?.[0]).toMatchObject({ action: { decision: { heading: '## Entscheidungen' } } })
  await wrapper.get('select[name=service-decision]').setValue('')
  expect(wrapper.emitted('patch')?.[2]?.[0]).toEqual({ action })
  wrapper.unmount()
})

it('nimmt den Exit-Code als Ergebnis samt seiner Ausgabe und wieder zurück', async () => {
  const action = { kind: 'script', target: 'pruefen.mjs' }
  const ok = { name: 'ok', type: 'boolean' }
  const place = { id: 'job', kind: 'service' as const, x: 0, y: 0, width: 50, height: 50 }
  const node = { ...place, settings: { action, completion: 'command', outputs: [ok] } }
  const doc = { id: 'test', name: 'Test', nodes: [node], lanes: [], flows: [] }
  const { wrapper } = mountWithApp(WorkflowService, { props: { node, doc } })
  await wrapper.get('input[name=exit-code]').setValue(true)
  const field = { name: 'exitCode', type: 'number', required: true }
  const chosen = { action: { ...action, exitCode: 'output' }, outputs: [ok, field] }
  expect(wrapper.emitted('patch')?.[0]?.[0]).toEqual(chosen)
  await wrapper.setProps({ node: { ...node, settings: { ...node.settings, ...chosen } } })
  await wrapper.get('input[name=exit-code]').setValue(false)
  expect(wrapper.emitted('patch')?.[1]?.[0]).toEqual({ action, outputs: [ok] })
  wrapper.unmount()
})
