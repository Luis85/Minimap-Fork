import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ViewHost from '@src/renderer/src/components/frame/ViewHost.vue'
import ViewStage from '@src/renderer/src/components/frame/ViewStage.vue'

/** Versuch (oberflaechen-architektur/12): Ein Bereich, der nichts mit dem Terminal zu tun hat, meldet dieselbe Bühne an. */
const probe = vi.hoisted(() => ({ mounted: 0, unmounted: 0, kept: undefined as unknown as { value: object[] } }))

vi.mock('@src/renderer/src/plugins/staged-views', () => {
  const Counter = defineComponent({
    props: { id: { type: String, required: true }, place: { type: Object, required: true } },
    setup(props) {
      const clicks = ref(0)
      onMounted(() => (probe.mounted += 1))
      onUnmounted(() => (probe.unmounted += 1))
      return () =>
        h('button', { class: 'zaehler', 'data-region': props.place['region'], onClick: () => (clicks.value += 1) }, [
          `${props.id}:${clicks.value}:${props.place['active']}`
        ])
    }
  })
  return { stagedViews: [{ type: 'probe.zaehler', component: Counter, kept: () => probe.kept.value }] }
})

const Shell = defineComponent({
  props: { tile: Boolean, pane: Boolean, paneShown: { type: Boolean, default: true }, right: Boolean },
  setup: (props) => () => [
    props.tile && h(ViewHost, { type: 'probe.zaehler', id: 'a', region: 'nested', class: 'kachel' }),
    props.pane &&
      h(ViewHost, {
        type: 'probe.zaehler',
        id: 'a',
        region: 'main',
        shown: props.paneShown,
        active: true,
        class: 'feld'
      }),
    props.right && h(ViewHost, { type: 'probe.zaehler', id: 'a', region: 'right', class: 'leiste' }),
    h(ViewStage)
  ]
})

describe('ViewStage: dieselbe Instanz an wechselnden Plätzen', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    Object.assign(probe, { mounted: 0, unmounted: 0, kept: ref([{ id: 'a' }]) })
    document.body.innerHTML = ''
  })

  it('zieht über Kachel, Feld, Leiste und Parkplatz um und behält Knoten und Zustand', async () => {
    const wrapper = mount(Shell, { attachTo: document.body, props: { tile: true } })
    const settle = async (props: Record<string, boolean>) => {
      await wrapper.setProps(props)
      await nextTick()
      return document.querySelector('.zaehler')!
    }
    const node = await settle({})
    ;(node as HTMLElement).click()
    expect(node.closest('.kachel')).not.toBeNull()

    const stations: [Record<string, boolean>, string, string][] = [
      [{ pane: true }, '.feld', 'a:1:true'],
      [{ pane: false, right: true }, '.leiste', 'a:1:false'],
      [{ right: false, tile: false }, '.parking', 'a:1:false'],
      [{ tile: true, pane: true, paneShown: false }, '.kachel', 'a:1:false'],
      [{ paneShown: true }, '.feld', 'a:1:true']
    ]
    for (const [props, place, text] of stations) {
      const now = await settle(props)
      expect(now, place).toBe(node)
      expect(now.closest(place), place).not.toBeNull()
      expect(now.textContent).toBe(text)
    }
    expect(probe).toMatchObject({ mounted: 1, unmounted: 0 })
  })

  it('baut nur neu auf, wenn der Bereich es verlangt, und endet mit dem Inhalt', async () => {
    mount(Shell, { attachTo: document.body, props: { pane: true } })
    await nextTick()
    const node = document.querySelector('.zaehler')
    probe.kept.value = [{ id: 'a', build: 1 }]
    await nextTick()
    expect(document.querySelector('.zaehler')).not.toBe(node)
    probe.kept.value = []
    await nextTick()
    expect(document.querySelector('.zaehler')).toBeNull()
    expect(probe).toMatchObject({ mounted: 2, unmounted: 2 })
  })
})
