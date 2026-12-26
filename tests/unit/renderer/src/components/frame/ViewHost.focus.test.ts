/**
 * Der Fokus einer gezeigten Ansicht (oberflaechen-architektur/22, Kriterium 2, A8): Der Rahmen gibt ihn, die Ansicht
 * nennt mit `focus()` ihre Stelle. Je Fall aus den Kommentaren des Tickets, wann er bleibt, wo er ist (A6).
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { useOverlaysStore } from '@src/renderer/src/stores/overlays'
import { unmountLeftovers } from '@tests/unit/mount'
import { heldLoader, loaderOf, mountRegion, type HostProps } from './ViewHost.testutil'

/** Eine Ansicht mit einem Feld; `answer` ist, was `focus()` sagt; `none`: Sie kennt es nicht. */
const fieldView = (id: string, answer: boolean | 'none') =>
  defineComponent({
    setup(_props, { expose }) {
      const field = ref<HTMLElement>()
      if (answer !== 'none') {
        const focus = () => {
          if (answer) field.value?.focus()
          return answer
        }
        expose({ focus })
      }
      return () => h('input', { ref: field, id })
    }
  })

async function region(start: Partial<HostProps> = {}, answer: boolean | 'none' = true) {
  const mounted = mountRegion(
    { page: { load: loaderOf(fieldView('field', answer)) }, other: { load: loaderOf(fieldView('second', answer)) } },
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
  async function throughOverlay(kind: 'dialog' | 'menu', outside: HTMLElement): Promise<void> {
    const overlays = useOverlaysStore()
    const open = overlays.open(kind)
    await nextTick()
    overlays.close(open)
    outside.focus()
    await flushPromises()
  }

  it('geht an die Stelle, die die Ansicht nennt, auch vom Auslöser des Dialogs weg', async () => {
    const { outside } = await region()
    await throughOverlay('dialog', outside)
    expect(focused()).toBe('field')
  })

  it('nach einem Menü bleibt er auf dessen Knopf', async () => {
    const { outside } = await region()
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
    const { props, outside } = await region()
    Object.assign(props, how)
    await nextTick()
    await throughOverlay('dialog', outside)
    expect(document.activeElement).toBe(outside)
  })
})
