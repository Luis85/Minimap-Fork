import { describe, it, expect } from 'vitest'
import { defineComponent, h, shallowRef } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { mountWithApp } from '@tests/unit/mount'
import type { WorkflowDefinition, WorkflowNode } from '@src/shared/workflows/model'
import { validateWorkflow } from '@src/shared/workflows/validation'
import WorkflowInspector from '@src/renderer/src/components/workflows/inspector/WorkflowInspector.vue'

const box = { x: 0, y: 0, width: 140, height: 80 }
const demo = (kind: WorkflowNode['kind']): WorkflowDefinition => ({
  id: 'w',
  name: 'Projekt',
  settings: { model: 'Standardmodell', isolation: 'worktree', startFields: [{ name: 'feature', type: 'string' }] },
  lanes: [],
  nodes: [
    { id: 's', kind: 'start', ...box },
    { id: 'n', kind, ...box, settings: { completion: 'result', custom: 3 } },
    { id: 'e', kind: 'end', ...box }
  ],
  flows: [
    { id: 'before', sourceId: 's', targetId: 'n' },
    { id: 'after', sourceId: 'n', targetId: 'e' }
  ]
})
function inspect(kind: WorkflowNode['kind'], selection = 'n') {
  const doc = shallowRef(demo(kind))
  const host = defineComponent({
    setup: () => () =>
      h(WorkflowInspector, {
        doc: doc.value,
        selectedId: selection,
        editable: true,
        onChange: (updated: WorkflowDefinition) => {
          doc.value = updated
        }
      })
  })
  const { wrapper } = mountWithApp(host, { stubs: { FileSearch: true } })
  const settings = () => doc.value.nodes[1]!.settings
  const section = (name: string) => wrapper.findAll('details').find((d) => d.text().includes(name))!
  return { wrapper, settings, section, doc }
}

describe('Aufgabeninspektor', () => {
  it('zeigt Vorgaben und schreibt nur die lokale Abweichung samt Fehlerpfad', async () => {
    const { wrapper, settings, doc } = inspect('prompt')
    expect(wrapper.text()).toContain('Interaktive Session')
    expect(wrapper.find('[placeholder="Standardmodell"]').exists()).toBe(true)
    await wrapper.get('[name=isolation]').setValue('workspace')
    await wrapper.get('[name=session]').setValue('named')
    await wrapper.get('[name=onError]').setValue('after')
    await wrapper.get('[value="confirmation"]').setValue(true)
    expect(settings()).toMatchObject({
      custom: 3,
      session: 'named',
      isolation: 'workspace',
      onError: 'after',
      completion: ['result', 'confirmation']
    })
    expect(doc.value.settings?.['isolation']).toBe('worktree')
    await wrapper.get('[name=isolation]').setValue('')
    expect(settings()).not.toHaveProperty('isolation')
    wrapper.unmount()
  })
  it('verweist bei verwalteten Aufgaben auf die Inbox und bietet keine Sessionbindung', async () => {
    const { wrapper, doc } = inspect('agent')
    expect(wrapper.text()).toContain('Verwaltete Aufgabe')
    expect(wrapper.find('[name=session]').exists()).toBe(false)
    await wrapper.get('[name=agentId]').setValue('agent:reviewer')
    expect(doc.value.nodes[1]).toMatchObject({ agentId: 'agent:reviewer' })
    wrapper.unmount()
  })
  it('löst den Markdown-Prompt mit flüchtigen Beispielwerten auf', async () => {
    const { wrapper, settings } = inspect('agent')
    await wrapper.get('textarea').setValue('**{{start.feature}}**')
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Vorschau')!
      .trigger('click')
    await wrapper.get('[autocomplete=off]').setValue('ABC')
    await flushPromises()
    expect(wrapper.get('pre').text()).toBe('**ABC**')
    expect(settings()?.['prompt']).toBe('**{{start.feature}}**')
    expect(JSON.stringify(settings())).not.toContain('ABC')
    wrapper.unmount()
  })
  it.each([
    ['startFields', 'Startformular', 's'],
    ['humanFields', 'Formular für die Entscheidung', 'n'],
    ['outputs', 'Ausgabeschema', 'n']
  ] as const)('prüft Felder für %s', async (key, title, id) => {
    const { wrapper, section, doc, settings } = inspect('human', id)
    const fields = section(title)
    await fields
      .findAll('button')
      .find((b) => b.text() === 'Feld hinzufügen')!
      .trigger('click')
    expect(validateWorkflow(doc.value).canStart).toBe(false)
    await fields.findAll('.row').at(-1)!.get('input').setValue('ergebnis')
    expect(validateWorkflow(doc.value).canStart).toBe(true)
    const values = (id === 's' ? doc.value.settings : settings())?.[key]
    expect(values).toContainEqual({ name: 'ergebnis', type: 'string' })
    wrapper.unmount()
  })
})

it('zeigt die geerbte Isolation des umgebenden Teilprozesses auch bei lokaler Abweichung', async () => {
  const { wrapper, doc } = inspect('service')
  const node = doc.value.nodes[1]!
  node.parentId = 'teil'
  node.settings = { isolation: 'worktree' }
  doc.value = {
    ...doc.value,
    nodes: [...doc.value.nodes, { ...box, id: 'teil', kind: 'subprocess', settings: { isolation: 'workspace' } }]
  }
  await flushPromises()
  expect(wrapper.get('select[name=isolation] option').text()).toContain('Arbeitsordner')
  wrapper.unmount()
})
