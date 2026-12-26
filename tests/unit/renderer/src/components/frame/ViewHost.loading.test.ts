/**
 * Lädt eine Ansicht zum ersten Mal (oberflaechen-architektur/22, Kriterium 5): Ladeanzeige erst nach 300 ms wie bei den
 * Seiten, und der Fokus geht nach dem Laden an die Ansicht, außer der Nutzer ist inzwischen woanders.
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import LoadingNotice from '@src/renderer/src/components/ui/LoadingNotice.vue'
import { unmountLeftovers } from '@tests/unit/mount'
import { heldLoader, loaderOf, mountRegion } from './ViewHost.testutil'

const Focusing = defineComponent({
  setup(_props, { expose }) {
    const field = ref<HTMLElement>()
    expose({ focus: () => (field.value?.focus(), true) })
    return () => h('input', { ref: field, id: 'field' })
  }
})
const Other = defineComponent({ render: () => h('p', { class: 'other' }) })

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  unmountLeftovers()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const outside = () => document.querySelector<HTMLElement>('#outside')!

describe('ViewHost: Ladeanzeige', () => {
  it('kommt der Code vor 300 ms, steht nie eine da', async () => {
    const held = heldLoader(Focusing)
    const { wrapper } = mountRegion({ page: held })
    await vi.advanceTimersByTimeAsync(299)
    expect(wrapper.findComponent(LoadingNotice).exists()).toBe(false)
    held.release()
    await flushPromises()
    await vi.advanceTimersByTimeAsync(500)
    expect(wrapper.findComponent(LoadingNotice).exists()).toBe(false)
    expect(wrapper.find('#field').exists()).toBe(true)
  })

  it('dauert er länger, steht sie da, bis die Ansicht kommt; dann hat diese den Fokus', async () => {
    const held = heldLoader(Focusing)
    const { wrapper } = mountRegion({ page: held })
    await vi.advanceTimersByTimeAsync(300)
    expect(wrapper.findComponent(LoadingNotice).get('[role=status]').text()).not.toBe('')
    held.release()
    await flushPromises()
    expect(wrapper.findComponent(LoadingNotice).exists()).toBe(false)
    expect(document.activeElement?.id).toBe('field')
  })

  it('wechselt der Platz während des Ladens, zählen die 300 ms für die neue Ansicht von vorn', async () => {
    const { wrapper, props } = mountRegion({ page: heldLoader(Focusing), other: heldLoader(Other) })
    await vi.advanceTimersByTimeAsync(299)
    props.type = 'canvas.other'
    await vi.advanceTimersByTimeAsync(299)
    expect(wrapper.findComponent(LoadingNotice).exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(wrapper.findComponent(LoadingNotice).exists()).toBe(true)
  })

  it('scheitert das Laden, geht die Anzeige', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const held = heldLoader(Focusing)
    const { wrapper } = mountRegion({ page: held })
    await vi.advanceTimersByTimeAsync(300)
    held.refuse(new Error('weg'))
    await flushPromises()
    expect(wrapper.findComponent(LoadingNotice).exists()).toBe(false)
  })
})

describe('ViewHost: Fokus nach dem Laden', () => {
  it('bleibt, wo der Nutzer inzwischen ist', async () => {
    const held = heldLoader(Focusing)
    mountRegion({ page: held })
    await nextTick()
    outside().focus()
    held.release()
    await flushPromises()
    expect(document.activeElement).toBe(outside())
  })

  it('bleibt nach einem leisen Wechsel, auch wenn der Platz ihn danach wieder nimmt, ehe der Code da ist', async () => {
    const held = heldLoader(Focusing)
    const { props } = mountRegion({ page: { load: loaderOf(Other) }, other: held })
    await flushPromises()
    outside().focus()
    Object.assign(props, { type: 'canvas.other', takesFocus: false })
    await flushPromises()
    props.takesFocus = true
    await nextTick()
    held.release()
    await flushPromises()
    expect(document.activeElement).toBe(outside())
  })

  it('bleibt, wenn der Platz ihn beim Laden nicht mehr nimmt', async () => {
    const held = heldLoader(Focusing)
    const { props } = mountRegion({ page: held })
    await nextTick()
    props.takesFocus = false
    held.release()
    await flushPromises()
    expect(document.activeElement).toBe(document.body)
  })

  it('geht nicht an eine Ansicht, die der Platz nicht mehr zeigt', async () => {
    const held = heldLoader(Focusing)
    const { wrapper, props } = mountRegion({ page: held, other: { load: loaderOf(Other) } })
    await nextTick()
    props.type = 'canvas.other'
    await flushPromises()
    held.release()
    await flushPromises()
    expect(wrapper.find('#field').exists()).toBe(false)
    expect(document.activeElement).toBe(wrapper.get('.view-shell').element)
  })
})
