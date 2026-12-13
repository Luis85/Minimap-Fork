import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { environment, viewFor } from './EnvironmentView.testutil'

vi.mock('@src/renderer/src/components/workflow/WorkflowView.vue', () => ({
  default: { render: () => null }
}))

let mounted: { unmount(): void } | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})
const view = viewFor((wrapper) => (mounted = wrapper))

/** Die Umgebung, wie `App.vue` sie lädt; die Leiste merkt sich ihren Stand je Ordner. */
async function viewInRepo() {
  const shown = await view()
  useEnvironmentStore().environment = environment
  shown.api.emit('git.branch', 'main')
  shown.api.emit('git.checkout', { changes: 1, conflicts: 0, ahead: null, behind: null, operation: null })
  await flushPromises()
  return shown
}

describe('EnvironmentView: Git-Leiste (git/06)', () => {
  it('Branch und Zustand in der Statusleiste sind ein Knopf, der die Leiste öffnet und schließt', async () => {
    const { wrapper, api } = await viewInRepo()
    const toggle = wrapper.get('.statusbar .git-toggle')
    // Der Pfad bleibt das erste Element der Statusleiste, der Branch behält Text und Titel.
    expect(wrapper.get('.statusbar span').text()).toBe('/projekte/demo')
    expect(toggle.get('.branch').text()).toBe('main')
    expect(toggle.get('.branch').attributes('title')).toBe('Branch: main')
    expect(toggle.get('.checkout').text()).toBe('1 Änderung')
    expect(toggle.attributes('aria-expanded')).toBe('false')
    expect(toggle.attributes('title')).toMatch(/^Git-Leiste \((Cmd|Ctrl)\+Shift\+G\)$/)
    expect(wrapper.find('#environment-git-bar').exists()).toBe(false)

    await toggle.trigger('click')
    await flushPromises()
    expect(api.settings.set).toHaveBeenCalledWith({
      key: 'gitBar',
      value: { [environment.path]: { open: true, width: null, firstParent: false, collapsed: [] } }
    })
    expect(wrapper.get('.statusbar .git-toggle').attributes('aria-expanded')).toBe('true')
    expect(wrapper.get('.environment').classes()).toContain('git-open')
    expect(wrapper.find('#environment-git-bar').exists()).toBe(true)
    expect(api.gitBar.workingState).toHaveBeenCalled()

    await wrapper.get('.statusbar .git-toggle').trigger('click')
    expect(wrapper.find('#environment-git-bar').exists()).toBe(false)
  })

  it('⌘⇧G bzw. Strg+Umschalt+G aus dem Menü schaltet die Leiste um', async () => {
    const { wrapper, api } = await viewInRepo()
    api.emit('app.commandRequested', 'git-bar-toggle')
    await flushPromises()
    expect(wrapper.find('#environment-git-bar').exists()).toBe(true)
    api.emit('app.commandRequested', 'git-bar-toggle')
    await flushPromises()
    expect(wrapper.find('#environment-git-bar').exists()).toBe(false)
  })

  it('ohne Repo gibt es keinen Knopf', async () => {
    const { wrapper } = await view()
    expect(wrapper.find('.statusbar .git-toggle').exists()).toBe(false)
  })
})
