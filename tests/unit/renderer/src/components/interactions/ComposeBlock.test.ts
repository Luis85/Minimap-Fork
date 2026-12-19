// Ticket 11, Q61, Q89: Der Compose-Baum rendert als Baustein im App-Rahmen ohne Gast. Auswahl, Ranking und Slider
// setzen nur den Wert ihres Blatts (kein Versand); Ranking verschiebt mit Knöpfen und Alt+Pfeil, Slider mit
// Pfeiltasten, Schritte wechseln mit Weiter/Zurück ohne Versand. Senden erst mit allen Pflichtblättern.
import { flushPromises } from '@vue/test-utils'
import compose from '@fixtures/agent-driven-interactions/quick/compose.json'
import * as v from 'valibot'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import InteractionFrame from '@src/renderer/src/components/interactions/InteractionFrame.vue'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import { interactions } from '@src/shared/contract/interactions'
import type { FrameItem } from '@src/shared/interactions/frame'
import { composeNodesSchema, type ComposeValues } from '@src/shared/interactions/quick/compose-tree'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'
import { sid } from '@tests/fakes/session-id'

const base: FrameItem = {
  interactionId: 'i1',
  version: 1,
  sessionId: sid('s1'),
  state: 'pending',
  block: 'compose',
  title: 'Release planen',
  question: { id: 'values', text: 'Release planen', options: [] },
  compose: v.parse(composeNodesSchema, compose.example.content.children)
}

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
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
  /** Wie die Übersicht: Der Rahmen bekommt die Frage mit dem Stand des Hauptprozesses. */
  const sync = async () => {
    await flushPromises()
    await mounted.wrapper.setProps({ item: { ...item, values } })
  }
  return { ...mounted, sync }
}

type Wrapper = ReturnType<typeof mountFrame>['wrapper']
const lastSelect = (api: ReturnType<typeof mountFrame>['api']) => api.interactions.select.mock.lastCall?.[0]
const entries = (wrapper: Wrapper) => wrapper.findAll('[data-entry]').map((row) => row.attributes('data-entry'))
const goNext = async (wrapper: Wrapper) => {
  await wrapper.get('[data-test="step-next"]').trigger('click')
  await flushPromises()
}

describe('Baustein compose im App-Rahmen', () => {
  it('zeigt Auswahl und den ersten Schritt als Wort, ohne Werte, und sperrt Senden', async () => {
    const { wrapper, api } = mountFrame()
    await flushPromises()
    expect(api.interactions.reportBounds).not.toHaveBeenCalled()
    expect(wrapper.get('.frame-surface').attributes('aria-label')).toBe('Zusammenstellung')
    expect(wrapper.get('[data-test="leaf-choice"]').text()).toContain('Empfohlen')
    expect(wrapper.get('[data-test="node-steps"]').text()).toContain('Schritt 1 von 2')
    expect(wrapper.get('[data-test="leaf-ranking"]').text()).toContain('Reihenfolge offen')
    expect(wrapper.findAll('input:checked')).toHaveLength(0)
    expect(wrapper.get('[data-test="send"]').attributes('disabled')).toBeDefined()
  })

  it('verschiebt im Ranking mit Knopf und Alt+Pfeil, behält den Fokus und sendet nie', async () => {
    const { wrapper, api, sync } = mountFrame()
    await flushPromises()
    expect(entries(wrapper)).toEqual(['mac', 'win', 'linux'])
    await wrapper.get('[data-entry="win"] [data-move="up"]').trigger('click')
    await sync()
    expect(lastSelect(api)).toEqual({
      interactionId: 'i1',
      version: 1,
      leafId: 'platforms',
      value: ['win', 'mac', 'linux']
    })
    expect(entries(wrapper)).toEqual(['win', 'mac', 'linux'])
    // Oben angekommen, ist „nach oben“ gesperrt; der Fokus bleibt am Eintrag.
    expect(document.activeElement?.closest('[data-entry]')?.getAttribute('data-entry')).toBe('win')
    expect(wrapper.text()).toContain('Platz 1')
    await wrapper.get('[data-entry="mac"]').trigger('keydown', { key: 'ArrowDown', altKey: true })
    await sync()
    expect(entries(wrapper)).toEqual(['win', 'linux', 'mac'])
    // Ohne Alt verschiebt ein Pfeil nichts.
    await wrapper.get('[data-entry="mac"]').trigger('keydown', { key: 'ArrowUp' })
    expect(api.interactions.select).toHaveBeenCalledTimes(2)
    expect(api.interactions.send).not.toHaveBeenCalled()
  })

  it('übernimmt die vorgeschlagene Reihenfolge erst auf ausdrücklichen Klick', async () => {
    const { wrapper, api, sync } = mountFrame()
    await flushPromises()
    await wrapper.get('[data-test="keep-order"]').trigger('click')
    await sync()
    expect(lastSelect(api)).toMatchObject({ leafId: 'platforms', value: ['mac', 'win', 'linux'] })
    expect(wrapper.find('[data-test="keep-order"]').exists()).toBe(false)
  })

  it('wechselt Schritte mit Weiter und Zurück ohne Versand und fokussiert die Überschrift', async () => {
    const { wrapper, api } = mountFrame()
    await flushPromises()
    expect(wrapper.get('[data-test="step-back"]').attributes('disabled')).toBeDefined()
    await goNext(wrapper)
    expect(wrapper.get('[data-test="node-steps"]').text()).toContain('Schritt 2 von 2')
    expect(document.activeElement?.textContent).toContain('Ausrollen')
    expect(wrapper.get('[data-test="step-next"]').attributes('disabled')).toBeDefined()
    await wrapper.get('[data-test="step-back"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('[data-test="node-steps"]').text()).toContain('Schritt 1 von 2')
    expect(api.interactions.send).not.toHaveBeenCalled()
    expect(api.interactions.select).not.toHaveBeenCalled()
  })

  it('setzt den Slider erst beim Bewegen und zeigt den Wert als Wort', async () => {
    const { wrapper, api, sync } = mountFrame()
    await flushPromises()
    await goNext(wrapper)
    const sliders = wrapper.findAll('[data-test="leaf-slider"]')
    expect(sliders[0]?.text()).toContain('Nicht gesetzt')
    expect(sliders[1]?.text()).toContain('Optional')
    await sliders[0]!.get('input').setValue('30')
    await sync()
    expect(lastSelect(api)).toMatchObject({ leafId: 'share', value: 30 })
    expect(wrapper.findAll('[data-test="leaf-slider"]')[0]?.text()).toContain('30 %')
  })

  it('sendet die Werte je Blatt erst, wenn alle Pflichtblätter gesetzt sind', async () => {
    const { wrapper, api } = mountFrame({ ...base, values: compose.answer })
    await flushPromises()
    expect(wrapper.get('[data-test="draft"]').text()).toContain('Welcher Kanal?: Beta')
    await wrapper.get('[data-test="send"]').trigger('click')
    await flushPromises()
    expect(api.interactions.send).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'send', values: compose.answer })
    )
  })

  it('sperrt die Blätter, solange eine Aktion läuft, und behält den Schritt beim Sprachwechsel', async () => {
    const { wrapper } = mountFrame({ ...base, values: { track: 'beta' } })
    await flushPromises()
    await goNext(wrapper)
    setLanguage('en')
    await nextTick()
    expect(wrapper.get('[data-test="node-steps"]').text()).toContain('Step 2 of 2')
    expect(wrapper.get('.frame-surface').attributes('aria-label')).toBe('Composition')
    setLanguage('de')
    await wrapper.setProps({ item: { ...base, state: 'answered' } })
    expect(wrapper.find('[data-test="leaf-slider"] input').attributes('disabled')).toBeDefined()
  })
})
