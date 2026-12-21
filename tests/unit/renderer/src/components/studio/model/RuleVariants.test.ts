import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import RuleActivation from '@src/renderer/src/components/studio/model/RuleActivation.vue'
import RuleVariants from '@src/renderer/src/components/studio/model/RuleVariants.vue'
import RuleSurface from '@src/renderer/src/components/studio/model/RuleSurface.vue'
import { library } from '@src/renderer/src/studio/model-library'
import { productModel } from '@src/shared/i18n/de/product-model'
import { emptyModel } from '@src/shared/studio/product-model'
import { example } from '@src/shared/studio/ecs-graph'

vi.mock('@xyflow/vue', async () => {
  const { flowState, xyflowModule } = await import('../../canvas/xyflow-stub.testutil')
  return { ...(await xyflowModule(await flowState())), MarkerType: { ArrowClosed: 'closed' } }
})

it('erlaubt die Aktivierung nur für eine passende gespeicherte Kopie und das Zurücksetzen unabhängig davon', async () => {
  const wrapper = mount(RuleActivation, {
    props: {
      copy: { base: 30, gap: 32, major: 1 },
      active: null,
      incompatible: false,
      dirty: true,
      disabled: true
    }
  })
  expect(wrapper.get('button').attributes('disabled')).toBeDefined()
  await wrapper.setProps({ dirty: false, disabled: false })
  await wrapper.get('button').trigger('click')
  await wrapper.setProps({ active: { gap: 32, revision: 7 }, incompatible: true })
  expect(wrapper.text()).toContain('32')
  expect(wrapper.findAll('button')).toHaveLength(1)
  await wrapper.get('button').trigger('click')
  expect(wrapper.emitted('select')).toEqual([[true], [false]])
  wrapper.unmount()
})

it('erhält den Vergleichswert der Kopie und lässt nur ganze Abstände von 0 bis 100 zu', async () => {
  const model = emptyModel()
  const wrapper = mount(RuleVariants, {
    props: { model, active: null, dirty: false },
    global: { stubs: { RuleEditor: true } }
  })
  await wrapper.get('header button').trigger('click')
  expect(wrapper.emitted('edit')?.[0]?.[0]).toMatchObject({ copy: { major: 1 } })
  const copy = { base: 25, major: 1, gap: 30 }
  await wrapper.setProps({ model: { ...model, copy } })
  const input = wrapper.get('input[type=number]')
  for (const gap of ['-1', '1.5', '101']) await input.setValue(gap)
  expect(wrapper.emitted('edit')).toHaveLength(1)
  await input.setValue('100')
  expect(wrapper.emitted('edit')?.[1]?.[0]).toEqual({ ...model, copy: { ...copy, gap: 100 } })
  await wrapper.setProps({ model: { ...model, copy: { ...copy, major: 2 } } })
  expect(input.attributes('disabled')).toBeDefined()
  wrapper.unmount()
})

it('zeigt gespeicherte Gruppen mit Namen und kennzeichnet unlesbare Einträge', () => {
  const group = JSON.stringify({ ...example(true), name: 'Vergleich' })
  const rows = library({ ...emptyModel(), groups: [group, 'defekt'] }, productModel)
  expect(rows.find((row) => row.group === group)).toMatchObject({ title: 'Vergleich', own: true })
  expect(rows.find((row) => row.group === 'defekt')?.status).toBe('missing')
})

it('ordnet Eingabe, Verarbeitung und Ergebnis an und behält verschobene Knoten bei', () => {
  const graph = example(true)
  const position = { x: 25, y: 80 }
  const wrapper = mount(RuleSurface, {
    props: { graph, selected: 'n1', names: { n1: 'Vergleich' }, positions: { n1: position } }
  })
  expect(wrapper.getComponent({ name: 'VueFlow' }).props('nodes')).toMatchObject([
    { type: 'input', position: { x: 0, y: 0 } },
    { type: 'default', position, class: 'current', data: { label: 'Vergleich' } },
    { type: 'output' }
  ])
  wrapper.unmount()
})
