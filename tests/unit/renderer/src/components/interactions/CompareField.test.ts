// Ticket 36, Q55: Der Vergleich zweier Fassungen im Compose-Baum. Ausrichtung, Aufteilung, gleiches Rollen,
// Ausblenden und Vollbild sind native Bedienelemente; Abweichungen tragen Zeichen und Wort, nicht nur Farbe; schmal
// gibt es keine wirkungslosen Schalter, und ein Layoutwechsel behält Auswahl, Elemente und Fokus.
import { flushPromises } from '@vue/test-utils'
import compare from '@fixtures/agent-driven-interactions/quick/compare.json'
import * as v from 'valibot'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import InteractionFrame from '@src/renderer/src/components/interactions/InteractionFrame.vue'
import { interactions } from '@src/shared/contract/interactions'
import type { FrameItem } from '@src/shared/interactions/frame'
import { composeNodesSchema, type ComposeValues } from '@src/shared/interactions/quick/compose-tree'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'
import { sid } from '@tests/fakes/session-id'

const base: FrameItem = {
  interactionId: 'i36',
  version: 1,
  sessionId: sid('s1'),
  state: 'pending',
  block: 'compose',
  title: compare.example.content.title,
  question: { id: 'values', text: compare.example.content.title, options: [] },
  compose: v.parse(composeNodesSchema, compare.example.content.children)
}

/** Die Rückrufe der beobachteten Flächen: So meldet der Test eine Breite. */
let resized: ((entries: { contentRect: { width: number } }[]) => void)[] = []

beforeEach(() => {
  resized = []
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: (typeof resized)[number]) {
        resized.push(callback)
      }
      observe(): void {}
      disconnect(): void {}
    }
  )
  vi.stubGlobal('matchMedia', () => ({ addEventListener: () => {}, removeEventListener: () => {} }))
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function mountFrame(item: FrameItem = base) {
  const api = createFakeApi()
  let values: ComposeValues = { ...item.values }
  api.answer(interactions.open, () => ({ local: true }))
  api.answer(interactions.select, (input) => {
    if ('leafId' in input) values = { ...values, [input.leafId]: input.value }
    return { ...item, values, shownHere: true }
  })
  const mounted = mountWithApp(InteractionFrame, { props: { item }, attach: true, api })
  const sync = async () => {
    await flushPromises()
    await mounted.wrapper.setProps({ item: { ...item, values } })
  }
  return { ...mounted, sync }
}

type Wrapper = ReturnType<typeof mountFrame>['wrapper']
const stage = (wrapper: Wrapper) => wrapper.get('[data-test="leaf-compare"] [data-test="compare-stage"]')
const pane = (wrapper: Wrapper, side: 'first' | 'second') => stage(wrapper).get<HTMLElement>(`[data-side="${side}"]`)
const tool = (wrapper: Wrapper, name: string) => stage(wrapper).find(`[data-test="compare-${name}"]`)
const chooseView = async (wrapper: Wrapper, view: string) => {
  await stage(wrapper).get(`input[data-view="${view}"]`).setValue(true)
  await nextTick()
}
const width = async (value: number) => {
  for (const callback of resized) callback([{ contentRect: { width: value } }])
  await nextTick()
}

describe('Vergleich im App-Rahmen', () => {
  it('zeigt beide Fassungen nebeneinander und markiert Abweichungen mit Zeichen und Wort', async () => {
    const { wrapper } = mountFrame()
    await flushPromises()
    const first = pane(wrapper, 'first')
    expect(first.attributes('tabindex')).toBe('0')
    expect(first.get('h4').text()).toBe('Seitenleiste')
    const changed = first.findAll('.changed')
    expect(changed.map((line) => line.get('.text').text())).toEqual([
      'Menü links, immer sichtbar',
      'Inhalt rechts daneben'
    ])
    // Ohne Farbe lesbar: ein Zeichen und ein Wort je abweichender Zeile.
    expect(changed[0]?.get('.mark').text()).toBe('−')
    expect(changed[0]?.text()).toContain('Nur in Seitenleiste')
    expect(pane(wrapper, 'second').get('.changed .mark').text()).toBe('＋')
    expect(stage(wrapper).get('[role="status"]').text()).toBe('2 entfernt, 2 hinzugefügt')
    expect(stage(wrapper).get('[data-test="compare-panes"]').attributes('style')).toContain('minmax(0, 50fr)')
  })

  it('wählt eine Fassung nur als lokale Auswahl und sendet erst über den Rahmen', async () => {
    const { wrapper, api, sync } = mountFrame()
    await flushPromises()
    expect(wrapper.get('[data-test="leaf-compare"]').text()).toContain('Empfohlen')
    expect(wrapper.get('[data-test="send"]').attributes('disabled')).toBeDefined()
    await wrapper.get('[data-test="leaf-compare"] input[type="radio"][value="topbar"]').setValue(true)
    await sync()
    expect(api.interactions.select).toHaveBeenLastCalledWith(
      expect.objectContaining({ leafId: 'navigation', value: 'topbar' })
    )
    expect(wrapper.get('[data-test="draft"]').text()).toContain('Kopfleiste')
    await wrapper.get('[data-test="send"]').trigger('click')
    await flushPromises()
    expect(api.interactions.send).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'send', values: { navigation: 'topbar' } })
    )
  })

  it('stellt Ausrichtung, Aufteilung und gleiches Rollen mit nativen Elementen um', async () => {
    const { wrapper } = mountFrame()
    await flushPromises()
    const rows = tool(wrapper, 'rows')
    expect(rows.element.tagName).toBe('BUTTON')
    expect(rows.attributes('aria-pressed')).toBe('false')
    await tool(wrapper, 'ratio').setValue('35')
    expect(tool(wrapper, 'ratio').attributes('aria-valuetext')).toBe('35 : 65')
    expect(stage(wrapper).get('[data-test="compare-panes"]').attributes('style')).toContain('minmax(0, 35fr)')
    await rows.trigger('click')
    expect(tool(wrapper, 'rows').attributes('aria-pressed')).toBe('true')
    expect(stage(wrapper).get('[data-test="compare-panes"]').classes()).toContain('rows')
    // Untereinander wirkt keine Aufteilung, also gibt es keine.
    expect(tool(wrapper, 'ratio').exists()).toBe(false)
    const sync = tool(wrapper, 'sync')
    expect(sync.attributes('aria-pressed')).toBe('true')
    await sync.trigger('click')
    expect(tool(wrapper, 'sync').attributes('aria-pressed')).toBe('false')
  })

  it('rollt die andere Seite mit, solange gleiches Rollen an ist', async () => {
    const { wrapper } = mountFrame()
    await flushPromises()
    const [first, second] = [pane(wrapper, 'first').element, pane(wrapper, 'second').element]
    for (const element of [first, second]) {
      Object.defineProperty(element, 'scrollHeight', { value: 400, configurable: true })
      Object.defineProperty(element, 'clientHeight', { value: 100, configurable: true })
    }
    first.scrollTop = 150
    first.dispatchEvent(new Event('scroll'))
    expect(second.scrollTop).toBe(150)
    // Das Echo der anderen Seite rollt nicht zurück.
    second.dispatchEvent(new Event('scroll'))
    expect(first.scrollTop).toBe(150)
    await tool(wrapper, 'sync').trigger('click')
    first.scrollTop = 0
    first.dispatchEvent(new Event('scroll'))
    expect(second.scrollTop).toBe(150)
  })

  it('blendet eine Seite aus und bietet dann keine wirkungslosen Schalter an', async () => {
    const { wrapper } = mountFrame()
    await flushPromises()
    await chooseView(wrapper, 'first')
    expect(pane(wrapper, 'second').isVisible()).toBe(false)
    expect(pane(wrapper, 'first').isVisible()).toBe(true)
    for (const name of ['rows', 'ratio', 'sync']) expect(tool(wrapper, name).exists(), name).toBe(false)
    expect(stage(wrapper).get('[data-test="compare-panes"]').classes()).toContain('rows')
  })

  it('zeigt die Unterschiede als Diff mit Zeichen statt nur Farbe', async () => {
    const { wrapper } = mountFrame()
    await flushPromises()
    await chooseView(wrapper, 'diff')
    const diff = stage(wrapper).get('[data-test="compare-diff"]')
    expect(diff.text()).toContain('＋')
    expect(diff.text()).toContain('−')
    expect(diff.text()).toContain('Menü oben, in einer Zeile')
    expect(stage(wrapper).get('[data-test="compare-panes"]').isVisible()).toBe(false)
  })

  it('stellt schmal untereinander, ohne Ausrichtung und Aufteilung, und behält Auswahl, Elemente und Fokus', async () => {
    const { wrapper } = mountFrame({ ...base, values: { navigation: 'sidebar' } })
    await flushPromises()
    const first = pane(wrapper, 'first').element
    const rows = tool(wrapper, 'rows').element as HTMLButtonElement
    rows.focus()
    await width(400)
    expect(stage(wrapper).attributes('data-narrow')).toBe('true')
    expect(tool(wrapper, 'rows').exists()).toBe(false)
    expect(tool(wrapper, 'ratio').exists()).toBe(false)
    expect(stage(wrapper).get('[data-test="compare-panes"]').classes()).toContain('rows')
    // Der Fokus geht nicht an die Seite verloren, sondern an die gewählte Ansicht.
    expect(document.activeElement).toBe(stage(wrapper).get('input[data-view="both"]').element)
    expect(pane(wrapper, 'first').element).toBe(first)
    first.focus()
    await width(900)
    expect(tool(wrapper, 'rows').exists()).toBe(true)
    expect(pane(wrapper, 'first').element).toBe(first)
    expect(document.activeElement).toBe(first)
    expect(wrapper.get<HTMLInputElement>('input[type="radio"][value="sidebar"]').element.checked).toBe(true)
  })

  it('öffnet das Vollbild mit demselben Zustand und schließt es mit Esc', async () => {
    const { wrapper } = mountFrame({ ...base, values: { navigation: 'topbar' } })
    await flushPromises()
    await chooseView(wrapper, 'diff')
    const opener = tool(wrapper, 'fullscreen').element as HTMLButtonElement
    opener.focus()
    await tool(wrapper, 'fullscreen').trigger('click')
    await flushPromises()
    const dialog = wrapper.get('[data-test="compare-fullscreen-dialog"]')
    expect(dialog.element.tagName).toBe('DIALOG')
    const inner = dialog.get('[data-test="compare-stage"]')
    expect(inner.get('[data-test="compare-fullscreen"]').attributes('aria-pressed')).toBe('true')
    expect(inner.get<HTMLInputElement>('input[data-view="diff"]').element.checked).toBe(true)
    expect(dialog.get<HTMLInputElement>('input[type="radio"][value="topbar"]').element.checked).toBe(true)
    // Esc endet am Dialog und erreicht die Fokusansicht der Entscheidungen darunter nicht.
    const outside = vi.fn()
    document.addEventListener('keydown', outside)
    await inner.get('[data-test="compare-tools"]').trigger('keydown', { key: 'Escape' })
    document.removeEventListener('keydown', outside)
    expect(outside).not.toHaveBeenCalled()
    const cancel = new Event('cancel', { cancelable: true })
    dialog.element.dispatchEvent(cancel)
    await flushPromises()
    expect(wrapper.find('[data-test="compare-fullscreen-dialog"]').exists()).toBe(false)
    expect(document.activeElement).toBe(opener)
  })

  it('schließt das Vollbild auch über seinen Knopf', async () => {
    const { wrapper } = mountFrame()
    await flushPromises()
    await tool(wrapper, 'fullscreen').trigger('click')
    await flushPromises()
    await wrapper.get('[data-test="compare-fullscreen-dialog"] [data-test="compare-fullscreen"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-test="compare-fullscreen-dialog"]').exists()).toBe(false)
  })
})
