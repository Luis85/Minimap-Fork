import { flushPromises } from '@vue/test-utils'
import type { Component } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'
import { useExplorerStore } from '@src/renderer/src/stores/explorer'
import { useNewSessionStore } from '@src/renderer/src/stores/new-session'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { useSettingsStore } from '@src/renderer/src/stores/settings'
import { useSidebarStore } from '@src/renderer/src/stores/sidebar'
import { useViewStore } from '@src/renderer/src/stores/view'
import { useWorkflowDialogsStore } from '@src/renderer/src/stores/workflow-dialogs'
import type { Session } from '@src/shared/session'
import { settingDefaults } from '@src/shared/settings'
import SidePanel from '@src/renderer/src/components/frame/SidePanel.vue'

let mounted: { unmount(): void } | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

async function panel(fileExplorer: boolean | Component = true) {
  const { wrapper } = mountWithApp(SidePanel, {
    props: { environmentName: 'demo', environmentPath: '/projekte/demo' },
    api: {
      settings: { all: () => Promise.resolve({ ...settingDefaults(), sidebarTabs: { '/projekte/demo': 'sessions' } }) },
      newSession: { choices: () => Promise.resolve({ folder: '' }) }
    },
    stubs: { FileExplorer: fileExplorer, SidebarResizer: true }
  })
  mounted = wrapper
  // Den Einstellungen folgt die App für das ganze Fenster (technik/179).
  useSettingsStore().follow()
  await flushPromises()
  return wrapper
}

const current = (wrapper: Awaited<ReturnType<typeof panel>>) =>
  wrapper.findAll('#sidebar-panel-sessions nav.views .view-row[aria-current="page"]').map((row) => row.text())

describe('SidePanel: Plus am Ende von „Alle Sessions“', () => {
  it('öffnet „Neue Session mit Optionen“ über dem Raster, nicht nur das Raster', async () => {
    const wrapper = await panel()
    const openDialog = vi.spyOn(useNewSessionStore(), 'openDialog').mockImplementation(() => {})
    const add = wrapper.get('#sidebar-panel-sessions nav.views .view-line .add-session')
    expect(add.attributes('aria-label')).toBe('Neue Session mit Optionen …')
    await add.trigger('click')
    await flushPromises()
    expect(openDialog).toHaveBeenCalledOnce()
  })
})

describe('SidePanel: Plus neben „Features“', () => {
  it('zeigt die Features mit „Neues Feature“; die Zeile darüber nennt die gezeigte Übersicht', async () => {
    const wrapper = await panel()
    expect(current(wrapper)).toEqual(['Alle Sessions'])
    const add = wrapper.get('#sidebar-panel-sessions nav.views .view-line .add-feature')
    expect(add.attributes('aria-label')).toBe('Neues Feature …')
    await add.trigger('click')
    await flushPromises()
    expect(useViewStore().workflowView).toBe('features')
    expect(useWorkflowDialogsStore().current?.kind).toBe('new-feature')
    expect(current(wrapper)).toEqual([expect.stringContaining('Feature Backlog')])
  })
})

describe('SidePanel: Workflows', () => {
  it('öffnet Bibliothek und Neuanlage getrennt und erreicht danach die Inbox', async () => {
    const wrapper = await panel()
    const row = wrapper.get('.add-workflow').element.parentElement!
    const link = row.querySelector('button')!
    link.click()
    await flushPromises()
    expect(current(wrapper)).toEqual(['Workflows'])
    expect(useViewStore().view).toEqual({ kind: 'workflows' })
    await wrapper.get('.add-workflow').trigger('click')
    await flushPromises()
    expect(useViewStore().view).toEqual({ kind: 'workflows', create: true })
    await wrapper
      .findAll('nav.views .view-row')
      .find((button) => button.text().includes('Inbox'))!
      .trigger('click')
    await flushPromises()
    expect(useViewStore().page).toBe('inbox')
  })
})

describe('SidePanel: Reiter „Worktrees“ (worktree-management/09)', () => {
  it('ordnet die Reiter für Maus und Tastatur als Work, Dateien, Worktrees, Studio', async () => {
    const wrapper = await panel()
    const tabs = wrapper.findAll('[role="tab"]')
    expect(tabs.map((tab) => tab.text())).toEqual(['Work', 'Dateien', 'Worktrees', 'Studio'])
    expect(tabs.map((tab) => tab.attributes('id'))).toEqual([
      'sidebar-tab-sessions',
      'sidebar-tab-explorer',
      'sidebar-tab-worktrees',
      'sidebar-tab-studio'
    ])
    // Studio hat wie Worktrees kein Kürzel (design-studio/08).
    expect(tabs[3]!.attributes('aria-keyshortcuts')).toBeUndefined()

    await tabs[0]!.trigger('keydown', { key: 'ArrowRight' })
    expect(tabs[1]!.attributes('aria-selected')).toBe('true')
    await tabs[1]!.trigger('keydown', { key: 'End' })
    expect(tabs[3]!.attributes('aria-selected')).toBe('true')
    await tabs[3]!.trigger('keydown', { key: 'Home' })
    expect(tabs[0]!.attributes('aria-selected')).toBe('true')
  })

  // Aus dem E2E-Fall „zeigt die Kürzel in den Tooltips“ (technik/209).
  it('der Reiter „Work“ nennt im Tooltip sein Kürzel', async () => {
    const wrapper = await panel()
    expect(wrapper.get('#sidebar-tab-sessions').attributes('title')).toBe('Work (Ctrl+Shift+S)')
  })

  it('dritter Reiter ohne Kürzel; ein Eintrag meldet die Ansicht des Worktrees', async () => {
    const wrapper = await panel()
    const tab = wrapper.get('#sidebar-tab-worktrees')
    expect(tab.text()).toBe('Worktrees')
    expect(tab.attributes('title')).toBe('Worktrees')
    expect(tab.attributes('aria-keyshortcuts')).toBeUndefined()
    await tab.trigger('click')
    await flushPromises()
    expect(useSidebarStore().tabOf('/projekte/demo')).toBe('worktrees')
    wrapper.findComponent({ name: 'WorktreeList' }).vm.$emit('open-worktree', null)
    await flushPromises()
    // Die Seitenleiste führt es selbst aus (`use-sidebar-actions.ts`): die Ansicht des Hauptordners.
    expect(useViewStore().worktree).toEqual({ path: null })
  })
})

describe('SidePanel: `/` im Reiter „Work“ (suche/07, Q27)', () => {
  const slash = (target: Element) => {
    const event = new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true })
    target.dispatchEvent(event)
    return event
  }

  it('öffnet die Suche mit „Sessions“ von jeder Stelle des Reiters, etwa vom Plus neben „Alle Sessions“', async () => {
    const wrapper = await panel()
    const event = slash(wrapper.get('#sidebar-panel-sessions nav.views .view-line .add-session').element)
    expect(event.defaultPrevented).toBe(true)
    expect(useDialogsStore().open).toEqual({ kind: 'app-search', tab: 'sessions' })
  })

  it('nicht beim Tippen in einem Feld', async () => {
    const wrapper = await panel()
    const field = document.createElement('input')
    wrapper.get('#sidebar-panel-sessions').element.append(field)
    expect(slash(field).defaultPrevented).toBe(false)
    expect(useDialogsStore().open).toBeUndefined()
  })
})

describe('SidePanel: `/` im Reiter „Files“ (app-rahmen/63)', () => {
  const slash = (target: Element) => {
    const event = new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true })
    target.dispatchEvent(event)
    return event
  }

  it('öffnet die Suche mit „Dateien“ von jeder Stelle des Reiters', async () => {
    const wrapper = await panel()
    const event = slash(wrapper.get('#sidebar-panel-explorer').element)
    expect(event.defaultPrevented).toBe(true)
    expect(useDialogsStore().open).toEqual({ kind: 'app-search', tab: 'files' })
  })

  it('nicht beim Tippen in einem Feld', async () => {
    const wrapper = await panel()
    const field = document.createElement('input')
    wrapper.get('#sidebar-panel-explorer').element.append(field)
    expect(slash(field).defaultPrevented).toBe(false)
    expect(useDialogsStore().open).toBeUndefined()
  })
})

describe('SidePanel: „Alle zuklappen“ im Reiter „Work“ (suche/07)', () => {
  it('steht am Ende der Zeile „Inbox“ statt in einer eigenen Zeile und klappt den Baum zu', async () => {
    const wrapper = await panel()
    useSessionsStore().sessions = [
      {
        id: 'a',
        title: 'Titel a',
        status: 'free',
        location: 'background',
        lastActivity: Date.now(),
        archived: false
      } as Session
    ]
    await flushPromises()
    const lines = wrapper.findAll('#sidebar-panel-sessions nav.views .view-line')
    const inbox = lines.at(-1)!
    expect(inbox.get('.view-row').text()).toContain('Inbox')
    const collapse = inbox.get('button.icon-button.square.collapse')
    expect(collapse.attributes('aria-label')).toBe('Alle zuklappen')
    expect(collapse.attributes('title')).toBe('Alle zuklappen')
    expect(wrapper.findAll('#sidebar-panel-sessions button.collapse')).toHaveLength(1)
    expect(wrapper.find('#sidebar-panel-sessions .tools').exists()).toBe(false)

    const group = '#sidebar-panel-sessions [data-key="f:loose"]'
    expect(wrapper.get(group).attributes('aria-expanded')).toBe('true')
    await collapse.trigger('click')
    await flushPromises()
    expect(wrapper.get(group).attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('#sidebar-panel-sessions [data-key="s:a"]').exists()).toBe(false)
  })
})

describe('SidePanel: „Alle zuklappen“ im Reiter „Dateien“ (technik/210)', () => {
  it('steht über dem Baum und klappt alle Ordner des Explorers zu', async () => {
    // Der Explorer selbst bleibt außen vor; nur sein Platz für Werkzeuge über dem Baum.
    const wrapper = await panel({ template: '<div><slot name="tools" /></div>' })
    const collapseAll = vi.spyOn(useExplorerStore(), 'collapseAll')
    await wrapper.get('#sidebar-tab-explorer').trigger('click')
    await flushPromises()
    const collapse = wrapper.get('#sidebar-panel-explorer button.collapse')
    expect(collapse.attributes('aria-label')).toBe('Alle zuklappen')
    await collapse.trigger('click')
    expect(collapseAll).toHaveBeenCalledOnce()
  })
})
