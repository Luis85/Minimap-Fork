import { it, expect } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { session } from '@tests/unit/builders'
import { sid } from '@tests/fakes/session-id'
import WorkspaceCapacityDialog from '@src/renderer/src/components/dialogs/WorkspaceCapacityDialog.vue'
import { capacityFor } from '@src/renderer/src/frame/fixed-layout'
import { single, split } from '@src/renderer/src/frame/layout'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'

it('unterscheidet Läufe, Dateien, Shells und Sessions bei der Wahl eines zu ersetzenden Feldes', async () => {
  let layout = single('p1', { kind: 'workflowRun', runId: 'run-1', title: 'Freigabe' })
  layout = split(layout, 'p1', 'right', 'p2', { kind: 'file', path: 'docs/Plan.md' })
  layout = split(layout, 'p2', 'right', 'p3', { kind: 'shell', shell: 'shell-1' })
  layout = split(layout, 'p3', 'right', 'p4', { kind: 'session', id: sid('a'), reading: true })
  layout = split(layout, 'p4', 'right', 'p5', { kind: 'session', id: sid('b'), reading: false })
  const request = { ...capacityFor(layout, undefined, undefined), label: 'Neues Feld' }
  const { wrapper } = mountWithApp(WorkspaceCapacityDialog, { props: { request } })
  useSessionsStore().sessions = [session({ id: 'a', title: 'Prüfung' })]
  await wrapper.vm.$nextTick()
  expect(wrapper.findAll('option:not(:disabled)').map((o) => o.text())).toEqual([
    'Feld 1 · Freigabe',
    'Feld 2 · docs/Plan.md',
    'Feld 3 · Terminal',
    'Feld 4 · Prüfung',
    'Feld 5 · b'
  ])
  expect(wrapper.get('.primary').attributes('disabled')).toBeDefined()
  await wrapper.get('select').setValue('p1')
  await wrapper.get('.primary').trigger('click')
  expect(wrapper.emitted('answer')).toEqual([[{ mode: 'replace', pane: 'p1' }]])
  wrapper.unmount()
})

it('erweitert den Workspace, wenn das belegte Feld geschützt bleibt', async () => {
  const layout = single('p1', { kind: 'workflowRun', runId: 'run-1', title: 'Freigabe' }, true)
  const request = { ...capacityFor(layout, undefined, undefined), label: 'Neue Datei' }
  const { wrapper } = mountWithApp(WorkspaceCapacityDialog, { props: { request } })
  expect(wrapper.find('select').exists()).toBe(false)
  await wrapper.get('input[value=expand]').setValue()
  await wrapper.get('.primary').trigger('click')
  expect(wrapper.emitted('answer')).toEqual([[{ mode: 'expand' }]])
  wrapper.unmount()
})
