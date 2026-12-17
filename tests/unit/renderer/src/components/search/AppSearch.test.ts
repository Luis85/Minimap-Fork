import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { describe, expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { FakeSearchWorker } from '@tests/unit/fake-search-worker'
import { fakeApi } from '@tests/unit/api-module'
import { mountWithApp } from '@tests/unit/mount'
import AppSearch from '@src/renderer/src/components/search/AppSearch.vue'
import { useDialogsStore } from '@src/renderer/src/stores/dialogs'
import { useEnvironmentStore } from '@src/renderer/src/stores/environment'
import { useStartupStore } from '@src/renderer/src/stores/startup'
import type { SearchTab } from '@src/renderer/src/search/app-search'

/** Die Suche in einem Ordner („Minimap“) oder auf der Startseite, Claude Code bereit. */
function mountSearch({ tab = 'all' as SearchTab, inEnvironment = true } = {}) {
  const pinia = createPinia()
  setActivePinia(pinia)
  useEnvironmentStore().environment = inEnvironment ? { name: 'Minimap', path: absolutePath('/repo') } : null
  useStartupStore().claude = { state: 'ok' }
  const dialogs = useDialogsStore()
  dialogs.openAppSearch(tab)
  const mounted = mountWithApp(AppSearch, { attach: true, pinia, props: { tab }, api: fakeApi() })
  return { ...mounted, dialogs, field: mounted.wrapper.get('input').element as HTMLInputElement }
}

type Mounted = ReturnType<typeof mountSearch>
const groupNames = ({ wrapper }: Mounted) => wrapper.findAll('.group-head > span').map((head) => head.text())
const optionNames = ({ wrapper }: Mounted) => wrapper.findAll('[role="option"] .name').map((name) => name.text())
const tabNames = ({ wrapper }: Mounted) => wrapper.findAll('[role="tab"]').map((tab) => tab.text())
const selectedTab = ({ wrapper }: Mounted) => wrapper.get('[role="tab"][aria-selected="true"]').text()

function press(target: Element, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
  target.dispatchEvent(event)
  return event
}

async function type(mounted: Mounted, input: string): Promise<void> {
  await mounted.wrapper.get('input').setValue(input)
  await flushPromises()
}

describe('AppSearch (suche/02)', () => {
  it('öffnet sich modal mit Fokus im Feld; ARIA: Combobox, Listbox, Reiter', () => {
    const mounted = mountSearch()
    const dialog = mounted.wrapper.get('dialog').element as HTMLDialogElement
    expect(dialog.open).toBe(true)
    expect(dialog.getAttribute('aria-label')).toBe('Suche')
    expect(document.activeElement).toBe(mounted.field)
    expect(mounted.field.getAttribute('role')).toBe('combobox')
    expect(mounted.field.getAttribute('aria-controls')).toBe('app-search-hits')
    expect(mounted.field.placeholder).toBe('In „Minimap“ suchen')
    expect(mounted.wrapper.get('#app-search-hits').attributes('role')).toBe('listbox')
    expect(mounted.wrapper.get('[role="tablist"]').attributes('aria-label')).toBe('Filter')
    expect(tabNames(mounted)).toEqual(['Alle', 'Sessions', 'Aktionen', 'Tickets', 'Dateien', 'Chats', 'Text'])
    expect(selectedTab(mounted)).toBe('Alle')
    mounted.wrapper.unmount()
  })

  it('ohne Eingabe oben die Schnellaktionen, der erste Treffer ist markiert', () => {
    const mounted = mountSearch()
    expect(groupNames(mounted)).toEqual(['Schnellaktionen'])
    expect(optionNames(mounted)).toEqual(['Neue Session', 'Neues Terminal', 'Ordner öffnen …', 'Feature Backlog'])
    const first = mounted.wrapper.get('[role="option"]')
    expect(first.attributes('aria-selected')).toBe('true')
    expect(mounted.field.getAttribute('aria-activedescendant')).toBe(first.attributes('id'))
    expect(mounted.wrapper.get('[role="group"]').attributes('aria-labelledby')).toBe(
      mounted.wrapper.get('.group-head').attributes('id')
    )
    mounted.wrapper.unmount()
  })

  it('findet Aktionen unscharf, markiert den Begriff und zeigt das Kürzel', async () => {
    const mounted = mountSearch()
    await type(mounted, 'teil')
    expect(groupNames(mounted)).toEqual(['Aktionen'])
    expect(optionNames(mounted).slice(0, 2)).toEqual(['Rechts teilen', 'Unten teilen'])
    expect(mounted.wrapper.get('[role="option"] mark').text()).toBe('teil')
    expect(mounted.wrapper.get('[role="option"] kbd.key-hint').text()).toMatch(/\+Shift\+D$/)
    await type(mounted, 'xyzxyz')
    // „Nichts passt“ erst, wenn auch der Index der Dateien fertig ist (suche/04).
    FakeSearchWorker.all[0]!.reply({ input: 'xyzxyz' })
    await flushPromises()
    expect(mounted.wrapper.findAll('[role="option"]')).toHaveLength(0)
    expect(mounted.wrapper.get('.hint').text()).toBe('Nichts passt zu „xyzxyz“.')
    mounted.wrapper.unmount()
  })

  it('„>“ wechselt sichtbar zu den Aktionen; ein gewählter Reiter nimmt das Präfix weg', async () => {
    const mounted = mountSearch()
    await type(mounted, '>neu')
    expect(selectedTab(mounted)).toBe('Aktionen')
    expect(optionNames(mounted)[0]).toBe('Neue Session')
    await mounted.wrapper.get('[data-tab="all"]').trigger('click')
    expect(mounted.field.value).toBe('neu')
    expect(selectedTab(mounted)).toBe('Alle')
    await type(mounted, '#42')
    expect(selectedTab(mounted)).toBe('Tickets')
    mounted.wrapper.unmount()
  })

  it('Strg+Tab und Strg+Umschalt+Tab wechseln den Reiter rundum', async () => {
    const mounted = mountSearch()
    press(mounted.field, 'Tab', { ctrlKey: true })
    await flushPromises()
    expect(selectedTab(mounted)).toBe('Sessions')
    press(mounted.field, 'Tab', { ctrlKey: true, shiftKey: true })
    press(mounted.field, 'Tab', { ctrlKey: true, shiftKey: true })
    await flushPromises()
    expect(selectedTab(mounted)).toBe('Text')
    const plain = press(mounted.field, 'Tab')
    expect(plain.defaultPrevented).toBe(false)
    mounted.wrapper.unmount()
  })

  it('Pfeile wählen, Enter schließt die Suche und führt die Aktion über den Hauptprozess aus', async () => {
    const mounted = mountSearch()
    press(mounted.field, 'ArrowDown')
    press(mounted.field, 'ArrowDown')
    await flushPromises()
    expect(mounted.wrapper.findAll('[role="option"]')[2]!.attributes('aria-selected')).toBe('true')
    const enter = press(mounted.field, 'Enter')
    expect(enter.defaultPrevented).toBe(true)
    expect(mounted.dialogs.open).toBeUndefined()
    await flushPromises()
    expect(mounted.api.app.runCommand).toHaveBeenCalledExactlyOnceWith('open-folder')
    mounted.wrapper.unmount()
  })

  it('ein Klick auf einen Treffer führt ihn aus', async () => {
    const mounted = mountSearch({ tab: 'actions' })
    expect(selectedTab(mounted)).toBe('Aktionen')
    const features = mounted.wrapper
      .findAll('[role="option"]')
      .find((option) => option.text().includes('Feature Backlog'))
    await features!.trigger('click')
    await flushPromises()
    expect(mounted.api.app.runCommand).toHaveBeenCalledExactlyOnceWith('go-features')
    mounted.wrapper.unmount()
  })

  it('Esc und ein Klick daneben schließen', async () => {
    const mounted = mountSearch()
    const escape = press(mounted.field, 'Escape')
    expect(escape.defaultPrevented).toBe(true)
    expect(mounted.wrapper.emitted('close')).toHaveLength(1)
    await mounted.wrapper.get('dialog').trigger('click')
    expect(mounted.wrapper.emitted('close')).toHaveLength(2)
    await mounted.wrapper.get('.box').trigger('click')
    expect(mounted.wrapper.emitted('close')).toHaveLength(2)
    mounted.wrapper.unmount()
  })

  it('auf der Startseite nur „Alle“ und „Aktionen“, Platzhalter „Suchen“, nur Befehle ohne Ordner', async () => {
    const mounted = mountSearch({ tab: 'files', inEnvironment: false })
    expect(tabNames(mounted)).toEqual(['Alle', 'Aktionen'])
    expect(selectedTab(mounted)).toBe('Alle')
    expect(mounted.field.placeholder).toBe('Suchen')
    // Unter „Alle“ ohne Eingabe nur „Ordner öffnen …“; die anderen Befehle unter „Aktionen“.
    expect(groupNames(mounted)).toEqual(['Schnellaktionen'])
    expect(optionNames(mounted)).toEqual(['Ordner öffnen …'])
    mounted.wrapper.get('[data-tab="actions"]').element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await flushPromises()
    expect(optionNames(mounted)).toContain('Ordner öffnen …')
    expect(optionNames(mounted).length).toBeGreaterThan(1)
    expect(optionNames(mounted)).not.toContain('Neue Session')
    mounted.wrapper.get('[data-tab="all"]').element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await flushPromises()
    await type(mounted, '#1')
    expect(selectedTab(mounted)).toBe('Alle')
    mounted.wrapper.unmount()
  })
})
