import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import WorkflowsView from '@src/renderer/src/components/workflows/WorkflowsView.vue'
import { useViewStore } from '@src/renderer/src/stores/view'

describe('Workflows als Hauptseite', () => {
  it('führt von der leeren Bibliothek zum Entwurf und hält die Projekte getrennt', async () => {
    const { wrapper } = mountWithApp(WorkflowsView, { props: { environmentPath: '/eins' }, attach: true })
    const main = useViewStore()
    await main.navigate({ type: 'workflows' })
    await flushPromises()
    expect(wrapper.text()).toContain('Noch keine Workflows')
    expect(document.activeElement).toBe(wrapper.get('h1').element)
    await wrapper.get('button.primary').trigger('click')
    await flushPromises()
    const name = wrapper.get('input')
    expect(document.activeElement).toBe(name.element)
    await name.setValue('   ')
    expect(wrapper.get('[type=submit]').attributes('disabled')).toBeDefined()
    await name.setValue('Abnahme')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('Abnahme')
    const selected = main.view
    expect(selected).toMatchObject({ kind: 'workflows', definition: expect.any(String) })
    await wrapper.setProps({ environmentPath: '/zwei' })
    expect(wrapper.text()).not.toContain('Abnahme')
    await wrapper.setProps({ environmentPath: '/eins' })
    expect(wrapper.get('h1').text()).toBe('Abnahme')
    await main.navigate({ type: 'workflows' })
    expect(wrapper.text()).toContain('Abnahme')
    wrapper.unmount()
  })
  it('zeigt bei unbekannter Auswahl im englischen Katalog die Bibliothek mit Hinweis', async () => {
    const { wrapper } = mountWithApp(WorkflowsView, { props: { environmentPath: '/demo' }, language: 'en' })
    await useViewStore().navigate({ type: 'workflows', definition: 'missing' })
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('Workflows')
    expect(wrapper.get('[role=status]').text()).toContain('unavailable')
    expect(wrapper.get('button.primary').text()).toBe('New workflow')
    wrapper.unmount()
  })
})
