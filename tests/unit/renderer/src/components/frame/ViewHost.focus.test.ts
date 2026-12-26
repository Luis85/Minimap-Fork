/**
 * Der Fokus einer gezeigten Ansicht (oberflaechen-architektur/22, Kriterium 2, A8): Der Rahmen gibt ihn, die Ansicht
 * nennt mit `focus()` ihre Stelle. Je Fall aus den Kommentaren des Tickets, wann er bleibt, wo er ist (A6).
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import type { ViewPart } from '@src/renderer/src/frame/view-contract'
import { useOverlaysStore, type OverlayKind } from '@src/renderer/src/stores/overlays'
import { unmountLeftovers } from '@tests/unit/mount'
import { heldLoader, loaderOf, mountRegion, type HostProps } from './ViewHost.testutil'

/** Eine Ansicht mit einem Feld; `answer` ist, was `focus()` sagt; `none`: Sie kennt es nicht. `refocus`: ebenso danach. */
const fieldView = (id: string, answer: boolean | 'none', refocus = false) =>
  defineComponent({
    setup(_props, { expose }) {
      const field = ref<HTMLElement>()
      if (answer !== 'none') {
        const focus = () => {
          if (answer) field.value?.focus()
          return answer
        }
        expose(refocus ? { focus, refocus: focus } : { focus })
      }
      return () => h('input', { ref: field, id })
    }
  })

async function region(
  start: Partial<HostProps> = {},
  answer: boolean | 'none' = true,
  refocus = false,
  soon: Partial<ViewPart> = {}
) {
  const mounted = mountRegion(
    {
      soon,
      page: { load: loaderOf(fieldView('field', answer, refocus)) },
      other: { load: loaderOf(fieldView('second', answer, refocus)) }
    },
    start
  )
  await flushPromises()
  const outside = mounted.wrapper.get<HTMLElement>('#outside').element
  return { ...mounted, outside, shell: mounted.wrapper.get<HTMLElement>('.view-shell').element }
}
const focused = () => document.activeElement?.id || document.activeElement?.className || document.activeElement?.tagName

afterEach(unmountLeftovers)

describe('ViewHost: Fokus nach dem Zeigen', () => {
  it('geht an die Stelle, die die Ansicht nennt, beim ersten Zeigen und bei jedem Wechsel', async () => {
    const { props } = await region()
    expect(focused()).toBe('field')
    props.type = 'canvas.other'
    await flushPromises()
    expect(focused()).toBe('second')
  })

  it.each<[string, boolean | 'none']>([
    ['sie focus nicht kennt', 'none'],
    ['focus nein sagt', false]
  ])('geht an die Hülle, wenn %s', async (_name, answer) => {
    const { shell } = await region({}, answer)
    expect(document.activeElement).toBe(shell)
    expect(shell.getAttribute('aria-label')).toBe('Probe')
  })

  it('bleibt, wo die Ansicht ihn setzt, auch wenn focus nichts zurückgibt oder die Stelle außerhalb liegt', async () => {
    const silent = (selector: string) =>
      defineComponent({
        setup(_props, { expose }) {
          expose({ focus: () => void document.querySelector<HTMLElement>(selector)?.focus() })
          return () => h('input', { id: 'own' })
        }
      })
    const { props, wrapper } = mountRegion({
      page: { load: loaderOf(silent('#own')) },
      other: { load: loaderOf(silent('#outside')) },
      soon: { load: loaderOf(silent('#fehlt')) }
    })
    await flushPromises()
    expect(focused()).toBe('own')
    props.type = 'canvas.other'
    await flushPromises()
    expect(focused()).toBe('outside')
    props.type = 'canvas.soon'
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('.view-shell').element)
  })

  it('geht an die Hülle, wenn focus ihn nur wegnimmt und nichts zurückgibt', async () => {
    const Letting = defineComponent({
      setup(_props, { expose }) {
        expose({ focus: () => void (document.activeElement as HTMLElement).blur() })
        return () => h('p')
      }
    })
    const { wrapper, props, outside } = await region({ active: false }, true, false, { load: loaderOf(Letting) })
    props.type = 'canvas.soon'
    await flushPromises()
    outside.focus()
    props.active = true
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('.view-shell').element)
  })

  it('geht von der Hülle weiter an die Stelle der nächsten Ansicht, auch wenn sie erst lädt', async () => {
    const held = heldLoader(fieldView('late', true))
    const { props } = mountRegion({ other: { load: loaderOf(fieldView('second', true)) }, soon: held })
    await flushPromises()
    expect(focused()).toBe('view-shell')
    props.type = 'canvas.other'
    await flushPromises()
    expect(focused()).toBe('second')
    props.type = 'canvas.page'
    await flushPromises()
    expect(focused()).toBe('view-shell')
    props.type = 'canvas.soon'
    await flushPromises()
    held.release()
    await flushPromises()
    expect(focused()).toBe('late')
  })

  it('rollt dabei nichts: Die Hülle nimmt ihn ohne Sprung', async () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')
    const { shell } = await region({}, false)
    expect(focus.mock.contexts.at(-1)).toBe(shell)
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true })
    focus.mockRestore()
  })

  it('wieder zu sehen oder wieder aktiv zählt als gezeigt', async () => {
    const { props, outside } = await region({ hidden: true })
    outside.focus()
    props.hidden = false
    await flushPromises()
    expect(focused()).toBe('field')
    props.active = false
    await nextTick()
    outside.focus()
    props.active = true
    await flushPromises()
    expect(focused()).toBe('field')
  })

  it.each<[string, Partial<HostProps>]>([
    ['ein leiser Wechsel (`quiet`), `activate: false` oder die folgende rechte Leiste', { takesFocus: false }],
    ['ein Platz ohne Tastatur', { active: false }],
    ['eine verdeckte Ansicht', { hidden: true }],
    ['eine aufgenommene Ansicht', { region: 'nested' }]
  ])('bleibt beim Nutzer: %s', async (_name, how) => {
    const { props, outside } = await region()
    outside.focus()
    Object.assign(props, { type: 'canvas.other', ...how })
    await flushPromises()
    expect(document.activeElement).toBe(outside)
  })

  it('bleibt, wo er in der Ansicht schon steht', async () => {
    const { wrapper, props } = await region({ type: 'canvas.counted', params: { count: 1 } })
    // Die Hülle hat ihn, weil die leere Ansicht keine Stelle nennt; ein Knopf darin nimmt ihn, dann kommen neue Angaben.
    const inside = document.createElement('button')
    wrapper.get('.view-shell').element.append(inside)
    inside.focus()
    props.params = { count: 2 }
    await flushPromises()
    expect(document.activeElement).toBe(inside)
  })

  it('bleibt bei einem Overlay, das beim Zeigen offen ist', async () => {
    const { props, outside } = await region()
    outside.focus()
    useOverlaysStore().open('menu')
    props.type = 'canvas.other'
    await flushPromises()
    expect(document.activeElement).toBe(outside)
  })
})

describe('ViewHost: Fokus nach einem Dialog', () => {
  /** Öffnet und schließt ein Overlay; `ModalDialog` gibt den Fokus seinem Auslöser zurück, hier `outside`. */
  async function throughOverlay(kind: OverlayKind, outside: HTMLElement): Promise<void> {
    const overlays = useOverlaysStore()
    const open = overlays.open(kind)
    await nextTick()
    overlays.close(open)
    outside.focus()
    await flushPromises()
  }

  const kinds: OverlayKind[] = ['dialog', 'search', 'picker']
  it.each(kinds)('%s: Er bleibt auf dem Auslöser, auch wenn die Ansicht eine Stelle nennt', async (kind) => {
    const { outside } = await region()
    await throughOverlay(kind, outside)
    expect(document.activeElement).toBe(outside)
  })

  it.each(kinds)('%s: Eine Ansicht mit refocus holt ihn vom Auslöser zurück', async (kind) => {
    const { outside } = await region({}, true, true)
    await throughOverlay(kind, outside)
    expect(focused()).toBe('field')
  })

  it('sagt refocus nein, bleibt er auf dem Auslöser', async () => {
    const { outside } = await region({}, false, true)
    await throughOverlay('dialog', outside)
    expect(document.activeElement).toBe(outside)
  })

  it('hat ihn danach niemand, geht er wie nach dem Zeigen an die Stelle, die sie nennt', async () => {
    const { outside } = await region()
    const overlays = useOverlaysStore()
    const open = overlays.open('dialog')
    outside.focus()
    outside.blur()
    await nextTick()
    overlays.close(open)
    await flushPromises()
    expect(focused()).toBe('field')
  })

  it('nach einem Menü bleibt er auf dessen Knopf', async () => {
    const { outside } = await region({}, true, true)
    await throughOverlay('menu', outside)
    expect(document.activeElement).toBe(outside)
  })

  it('will ihn die Ansicht nicht, bleibt er auf dem Auslöser; ist der weg, bekommt ihn die Hülle', async () => {
    const { outside, shell } = await region({}, false)
    await throughOverlay('dialog', outside)
    expect(document.activeElement).toBe(outside)
    const overlays = useOverlaysStore()
    const open = overlays.open('dialog')
    outside.blur()
    await nextTick()
    overlays.close(open)
    await flushPromises()
    expect(document.activeElement).toBe(shell)
  })

  it.each<[string, Partial<HostProps>]>([
    ['nicht aktiver Platz', { active: false }],
    ['verdeckte Ansicht', { hidden: true }],
    ['Platz, der den Fokus nicht nimmt', { takesFocus: false }]
  ])('%s: Er bleibt auf dem Auslöser', async (_name, how) => {
    const { props, outside } = await region({}, true, true)
    Object.assign(props, how)
    await nextTick()
    await throughOverlay('dialog', outside)
    expect(document.activeElement).toBe(outside)
  })
})
