import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import SidebarPlaceList from '@src/renderer/src/components/frame/SidebarPlaceList.vue'

let mounted: { unmount(): void } | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

function list(openInNewTab?: (key: string) => void) {
  const { wrapper } = mountWithApp(SidebarPlaceList, {
    props: {
      openInNewTab,
      rows: [
        { key: 'workspace:current', title: 'Aktuelle Anordnung' },
        { key: 'workspace:v1', title: 'Umsetzung' }
      ],
      label: 'Workspaces',
      empty: 'Keine Felder'
    },
    attach: true
  })
  mounted = wrapper
  const rows = wrapper.findAll('li[data-key]')
  return { wrapper, rows }
}

const press = (target: Element, init: KeyboardEventInit) => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init })
  target.dispatchEvent(event)
  return event
}

describe('SidebarPlaceList: Kontextmenü an einer Zeile', () => {
  it('Rechtsklick meldet `menu` mit Schlüssel und Zeile, ohne das Menü des Systems', async () => {
    const { wrapper, rows } = list()
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    rows[1]!.element.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(wrapper.emitted('menu')).toEqual([['workspace:v1', rows[1]!.element]])
    expect(wrapper.emitted('open')).toBeUndefined()
  })

  it('die Kontextmenütaste und Umschalt+F10 melden `menu`; F10 mit Strg oder Alt nicht', async () => {
    const { wrapper, rows } = list()
    const row = rows[0]!.element
    expect(press(row, { key: 'ContextMenu' }).defaultPrevented).toBe(true)
    expect(press(row, { key: 'F10', shiftKey: true }).defaultPrevented).toBe(true)
    press(row, { key: 'F10', shiftKey: true, ctrlKey: true })
    press(row, { key: 'F10', shiftKey: true, altKey: true })
    press(row, { key: 'F10' })
    expect(wrapper.emitted('menu')).toEqual([
      ['workspace:current', row],
      ['workspace:current', row]
    ])
  })

  it('Enter öffnet weiter die Zeile, ein Klick auch', async () => {
    const { wrapper, rows } = list()
    press(rows[1]!.element, { key: 'Enter' })
    await rows[0]!.trigger('click')
    expect(wrapper.emitted('open')).toEqual([['workspace:v1'], ['workspace:current']])
    expect(wrapper.emitted('menu')).toBeUndefined()
  })
})

describe('SidebarPlaceList: in neuem Tab öffnen (app-rahmen/92)', () => {
  it('Mod+Klick und Mittelklick geben die Zeile an `openInNewTab`, ohne `open`', async () => {
    const opened = vi.fn()
    const { wrapper, rows } = list(opened)
    await rows[0]!.trigger('click', { button: 0, ctrlKey: true, metaKey: true })
    await rows[1]!.trigger('auxclick', { button: 1 })
    expect(opened.mock.calls).toEqual([['workspace:current'], ['workspace:v1']])
    expect(wrapper.emitted('open')).toBeUndefined()
  })

  it('ohne `openInNewTab` öffnet Mod+Klick wie ein Klick, und der Mittelklick tut nichts', async () => {
    const { wrapper, rows } = list()
    await rows[0]!.trigger('click', { button: 0, ctrlKey: true, metaKey: true })
    await rows[1]!.trigger('auxclick', { button: 1 })
    expect(wrapper.emitted('open')).toEqual([['workspace:current']])
  })
})
