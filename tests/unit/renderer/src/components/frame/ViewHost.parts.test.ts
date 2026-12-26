/**
 * Ein Teil einer Ansicht wirft (oberflaechen-architektur/22, 24): Steht sie schon, bleibt sie samt dem, was der Nutzer
 * darin tippte, und der Fehler steht im Protokoll. Ausfallen soll sie nur, solange sie noch nicht steht oder wenn ihr
 * eigenes Bild als Ganzes fehlt. Was Vue dabei wirklich stehen lässt, halten die Fälle fest.
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref, type Component, type Ref } from 'vue'
import { unmountLeftovers } from '@tests/unit/mount'
import { loaderOf, mountRegion } from './ViewHost.testutil'

let logged: ReturnType<typeof vi.spyOn>
beforeEach(() => {
  logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
})
afterEach(() => {
  unmountLeftovers()
  vi.restoreAllMocks()
})
const reports = () =>
  logged.mock.calls.filter(([said]: unknown[]) => String(said).startsWith('Ansicht zeichnen')).length

/** Wirft beim Zeichnen, solange `step` 1 ist. */
const partOf = (step: Ref<number>, content?: () => ReturnType<typeof h>) =>
  defineComponent({
    setup: () => () => {
      if (step.value === 1) throw new Error('Teil')
      return h('b', { class: 'part' }, [String(step.value), content?.()])
    }
  })
const BrokenSetup = defineComponent({
  setup: () => {
    throw new Error('Aufbau')
  }
})
/** Wirft erst, wenn Vue ihr Bild ins Dokument setzt (`component update`, `runtime-15`). */
const refusing = {
  toString: () => {
    throw new Error('Einsetzen')
  }
}
const BrokenPatch = defineComponent({ setup: () => () => h('i', { 'data-value': refusing }) })
/** Eine Ansicht mit einem Entwurf neben dem Teil. */
const beside = (part: () => ReturnType<typeof h> | undefined) =>
  defineComponent({ setup: () => () => h('div', { class: 'view' }, [h('input', { id: 'draft' }), part()]) })

const draft = () => document.querySelector<HTMLInputElement>('#draft')
async function typed(page: Component) {
  const mounted = mountRegion({ page: { load: loaderOf(page) } })
  await flushPromises()
  const field = draft()!
  field.value = 'Entwurf'
  return { ...mounted, field }
}

describe('ViewHost: ein Teil der Ansicht wirft', () => {
  it('beim späteren Zeichnen bleibt sie samt Entwurf stehen; dem Teil fehlt sein Bild bis zum nächsten Zeichnen', async () => {
    const step = ref(0)
    const Part = partOf(step)
    const { wrapper, events, field } = await typed(beside(() => h(Part)))
    step.value = 1
    await flushPromises()
    expect(draft()).toBe(field)
    expect(field.value).toBe('Entwurf')
    expect(wrapper.find('.part').exists()).toBe(false)
    expect([events, reports()]).toEqual([[], 1])
    step.value = 2
    await flushPromises()
    expect(wrapper.get('.part').text()).toBe('2')
    expect(draft()).toBe(field)
  })

  it('ein Entwurf im werfenden Teil selbst geht mit dessen Bild verloren, auch wenn die Ansicht steht', async () => {
    const step = ref(0)
    const Part = partOf(step, () => h('input', { id: 'draft' }))
    const View = defineComponent({ setup: () => () => h('div', { class: 'view' }, h(Part)) })
    const { wrapper, field } = await typed(View)
    step.value = 1
    await flushPromises()
    expect(wrapper.find('.view').exists()).toBe(true)
    expect(draft()).toBeNull()
    step.value = 2
    await flushPromises()
    expect(draft()).not.toBe(field)
    expect(draft()?.value).toBe('')
  })

  it.each<[string, Component]>([
    ['beim Aufbau', BrokenSetup],
    ['beim Einsetzen', BrokenPatch]
  ])('ein neuer Teil wirft %s: Die Ansicht bleibt samt Entwurf und zeichnet danach weiter', async (_name, Late) => {
    const step = ref(0)
    const View = beside(() =>
      h('span', { class: 'step' }, [step.value === 1 ? h(Late) : undefined, String(step.value)])
    )
    const { wrapper, events, field } = await typed(View)
    step.value = 1
    await flushPromises()
    expect([events, reports()]).toEqual([[], 1])
    expect(draft()).toBe(field)
    step.value = 2
    await flushPromises()
    expect(wrapper.get('.step').text()).toBe('2')
    expect(draft()).toBe(field)
    expect(field.value).toBe('Entwurf')
  })

  it.each<[string, () => Component]>([
    ['beim Zeichnen', () => partOf(ref(1))],
    ['beim Aufbau', () => BrokenSetup]
  ])('wirft er %s, bevor sie steht, fällt sie aus', async (_name, broken) => {
    const Part = broken()
    const { wrapper, events } = mountRegion({ page: { load: loaderOf(beside(() => h(Part))) } })
    await flushPromises()
    expect(events).toEqual([['failed', 'render-failed']])
    expect(wrapper.find('.view').exists()).toBe(false)
  })

  it('auch nach einer Ansicht, die schon stand', async () => {
    const { props, events } = mountRegion({
      page: { load: loaderOf(beside(() => undefined)) },
      other: { load: loaderOf(beside(() => h(BrokenSetup))) }
    })
    await flushPromises()
    props.type = 'canvas.other'
    await nextTick()
    await flushPromises()
    expect(events).toEqual([['failed', 'render-failed']])
  })

  it('besteht ihr Bild allein aus dem werfenden Teil, fällt sie aus', async () => {
    const step = ref(0)
    const Part = partOf(step)
    const Middle = defineComponent({ setup: () => () => h(Part) })
    const View = defineComponent({ setup: () => () => h(Middle) })
    const { wrapper, events } = mountRegion({ page: { load: loaderOf(View) } })
    await flushPromises()
    expect(wrapper.find('.part').exists()).toBe(true)
    step.value = 1
    await flushPromises()
    expect(events).toEqual([['failed', 'render-failed']])
    expect(wrapper.get('.view-shell').element.childElementCount).toBe(0)
  })
})
