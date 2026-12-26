/**
 * Eine Ansicht geht aus einem Menü, einem Dialog oder der Suche heraus auf (oberflaechen-architektur/22, A6, A8): Das
 * Overlay gibt den Fokus seinem Auslöser zurück, danach bekommt ihn die Ansicht wie heute eine Seite. Menüs geben ihn mit
 * dem echten `focusMenuOpener` zurück; die Rückgabe eines nativen `<dialog>` ist nachgestellt.
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import ViewHost from '@src/renderer/src/components/frame/ViewHost.vue'
import { focusMenuOpener } from '@src/renderer/src/composables/use-menu-focus'
import { useOverlay } from '@src/renderer/src/composables/use-overlay'
import { useRowDeparture } from '@src/renderer/src/composables/use-row-departure'
import { useOverlaysStore } from '@src/renderer/src/stores/overlays'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { heldLoader, mountRegion, offerProbe } from './ViewHost.testutil'

const fieldView = (refocus: boolean) =>
  defineComponent({
    setup(_props, { expose }) {
      const field = ref<HTMLElement>()
      const focus = () => (field.value?.focus(), true)
      expose(refocus ? { focus, refocus: focus } : { focus })
      return () => h('input', { ref: field, id: 'field' })
    }
  })
const Field = fieldView(false)
/** Holt sich den Fokus nach einem Dialog zurück, wie das Terminal. */
const Typing = fieldView(true)
const Plain = defineComponent({ render: () => h('p', 'ohne Stelle') })
const element = (selector: string) => document.querySelector<HTMLElement>(selector)!
const focused = () => document.activeElement?.id || document.activeElement?.className

afterEach(unmountLeftovers)

type Kind = 'menu' | 'dialog' | 'search'

/** Eine Region mit einem Auslöser und einem Overlay, dessen Eintrag die zweite Ansicht zeigt. */
async function chooseFrom(kind: Kind, view: typeof Field | typeof Plain, loading: boolean) {
  const held = heldLoader(view)
  const type = ref('canvas.page')
  const open = ref(false)
  const Overlay = defineComponent({
    setup() {
      useOverlay(kind)
      onMounted(() => element('#item').focus())
      onBeforeUnmount(() => {
        if (kind !== 'menu') element('#opener').focus()
      })
      return () => h('button', { id: 'item' })
    }
  })
  const Region = defineComponent({
    setup() {
      offerProbe({ other: held })
      return () => [
        h('button', { id: 'opener' }),
        h('button', { id: 'elsewhere' }),
        h(ViewHost, { type: type.value, region: 'main', active: true }),
        open.value ? h(Overlay) : undefined
      ]
    }
  })
  mountWithApp(Region, { attach: true })
  await flushPromises()
  if (!loading) {
    type.value = 'canvas.other'
    await nextTick()
    held.release()
    await flushPromises()
    type.value = 'canvas.page'
    await flushPromises()
  }
  element('#opener').focus()
  open.value = true
  await flushPromises()
  expect(focused()).toBe('item')
  open.value = false
  if (kind === 'menu') focusMenuOpener(() => element('#opener'))
  type.value = 'canvas.other'
  await flushPromises()
  return held
}

describe('ViewHost: aus einem Overlay geöffnet', () => {
  const kinds: Kind[] = ['menu', 'dialog', 'search']
  it.each(kinds)('%s: Eine geladene Ansicht bekommt den Fokus vom Auslöser', async (kind) => {
    await chooseFrom(kind, Field, false)
    expect(focused()).toBe('field')
  })

  it.each(kinds)('%s: Lädt sie erst, bekommt sie ihn danach', async (kind) => {
    const held = await chooseFrom(kind, Field, true)
    expect(focused()).toBe('opener')
    held.release()
    await flushPromises()
    expect(focused()).toBe('field')
  })

  it.each(kinds)('%s: Nennt sie keine Stelle, bekommt ihn die Hülle', async (kind) => {
    await chooseFrom(kind, Plain, false)
    expect(focused()).toBe('view-shell')
  })

  it.each(kinds)('%s: Geht der Nutzer beim Laden woandershin, bleibt er dort', async (kind) => {
    const held = await chooseFrom(kind, Field, true)
    element('#elsewhere').focus()
    held.release()
    await flushPromises()
    expect(focused()).toBe('elsewhere')
  })

  it('schließt das Overlay erst nach dem Zeigen, bekommt sie ihn dann', async () => {
    const { props } = mountRegion({ other: { load: async () => ({ default: Field }) } })
    await flushPromises()
    const overlays = useOverlaysStore()
    const open = overlays.open('menu')
    element('#outside').focus()
    props.type = 'canvas.other'
    await flushPromises()
    expect(focused()).toBe('outside')
    overlays.close(open)
    await flushPromises()
    expect(focused()).toBe('field')
  })

  it('schließt ein Dialog zugleich mit einem Menü darin, zählt das als Ende eines Dialogs', async () => {
    mountRegion({ page: { load: async () => ({ default: Typing }) } })
    await flushPromises()
    const overlays = useOverlaysStore()
    const [dialog, menu] = [overlays.open('dialog'), overlays.open('menu')]
    await nextTick()
    overlays.close(menu)
    overlays.close(dialog)
    element('#outside').focus()
    await flushPromises()
    expect(focused()).toBe('field')
  })

  it('liegt nach einem Dialog schon der nächste offen, bleibt der Fokus dort', async () => {
    mountRegion({ page: { load: async () => ({ default: Typing }) } })
    await flushPromises()
    const overlays = useOverlaysStore()
    const first = overlays.open('dialog')
    element('#outside').focus()
    await nextTick()
    overlays.close(first)
    // Der nächste geht erst auf, nachdem das Ende des ersten bemerkt ist, aber bevor der Fokus wandert.
    void Promise.resolve().then(() => overlays.open('dialog'))
    await flushPromises()
    expect(focused()).toBe('outside')
  })

  it('ist der Auslöser mit seiner Zeile weg, geht er an die Stelle, die die Ansicht dafür nennt', async () => {
    const rows = ref([{ id: 'one' }, { id: 'two' }])
    const editing = ref(false)
    const Dialog = defineComponent({
      setup() {
        useOverlay('dialog')
        onMounted(() => element('#item').focus())
        return () => h('button', { id: 'item' })
      }
    })
    const Rows = defineComponent({
      setup() {
        const departure = useRowDeparture({
          rows: () => rows.value,
          dialogOpen: () => useOverlaysStore().has('dialog'),
          row: (id) => document.getElementById(id),
          heading: () => undefined
        })
        const choose = (id: string): void => {
          departure.plan(id)
          editing.value = true
        }
        return () =>
          h('div', [
            ...rows.value.map(({ id }) => h('button', { id, key: id, onClick: () => choose(id) })),
            editing.value ? h(Dialog) : undefined
          ])
      }
    })
    mountRegion({ page: { load: async () => ({ default: Rows }) } })
    await flushPromises()
    element('#one').click()
    await flushPromises()
    expect(focused()).toBe('item')
    rows.value = [{ id: 'two' }]
    await flushPromises()
    editing.value = false
    await flushPromises()
    expect(focused()).toBe('two')
  })
})
