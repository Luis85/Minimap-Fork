/**
 * Was eine Ansicht vom Rahmen wünschen kann (oberflaechen-architektur/22, Kriterien 2 und 3): ein Ziel (ein Eintrag im
 * Verlauf, der Name im Tab) und eine Ansage, alles über das Prop `frame`. Die Probe (`ViewHost.probe.ts`)
 * importiert keinen Store und keine andere Ansicht: Sie kennt nur den Vertrag und die Typ-ID ihres Ziels.
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import ViewHost from '@src/renderer/src/components/frame/ViewHost.vue'
import { liveText } from '@src/renderer/src/composables/use-announcer'
import { usePluginStates } from '@src/renderer/src/composables/use-plugin-states'
import { useTabNames } from '@src/renderer/src/composables/use-tab-names'
import { useViewHistory } from '@src/renderer/src/composables/use-view-history'
import { tabTitle } from '@src/renderer/src/frame/tab-bar'
import { useViewHistoryStore } from '@src/renderer/src/stores/view-history'
import { useViewStore } from '@src/renderer/src/stores/view'
import { messagesFor } from '@src/shared/i18n'
import { mountWithApp, unmountLeftovers } from '@tests/unit/mount'
import { probeView } from './ViewHost.probe'
import probeSource from './ViewHost.probe.ts?raw'
import { loaderOf, offerProbe } from './ViewHost.testutil'

/** Die Antwort des Rahmens auf den letzten Wunsch der Probe. */
let answer: boolean | undefined
const Probe = probeView((shown) => (answer = shown))
const Target = defineComponent({ render: () => h('p', { class: 'target' }) })

/** Eine Region, die wie `MainPages.vue` die Seite des Stores `view` zeigt, mit dem echten Verlauf. */
const Region = defineComponent({
  setup() {
    offerProbe({
      page: { load: loaderOf(Probe) },
      other: { load: loaderOf(Target), describe: () => ({ title: 'Ziel mit Namen' }) }
    })
    useViewHistory()
    const main = useViewStore()
    const names = useTabNames()
    return () => [
      h('output', tabTitle({ kind: 'loose', view: main.view }, messagesFor('de'), names)),
      main.page && h(ViewHost, { type: main.page, region: 'main', active: true })
    ]
  }
})

async function open() {
  const { wrapper } = mountWithApp(Region, { attach: true })
  await useViewStore().navigate({ type: 'page', kind: 'canvas.page' })
  await flushPromises()
  return wrapper
}
beforeEach(() => {
  answer = undefined
  liveText.value = ''
})

afterEach(unmountLeftovers)

describe('ViewHost: Wünsche der Ansicht an den Rahmen', () => {
  it('die Probe importiert nur Vue und den Vertrag', () => {
    const sources = [...probeSource.matchAll(/from '([^']+)'|import\('([^']+)'\)/g)].map(
      ([, from, lazy]) => from ?? lazy
    )
    expect(sources).toEqual(['vue', '@src/renderer/src/frame/view-contract'])
  })

  it('ein Ziel ist genau ein Eintrag im Verlauf; Zurück zeigt wieder die erste Ansicht', async () => {
    const wrapper = await open()
    const history = useViewHistoryStore()
    expect(history.previous?.kind).toBe('grid')
    await wrapper.get('#go').trigger('click')
    await flushPromises()
    expect(answer).toBe(true)
    expect(wrapper.find('.target').exists()).toBe(true)
    expect(history.previous?.kind).toBe('canvas.page')

    await history.back()
    await flushPromises()
    expect(wrapper.find('#go').exists()).toBe(true)
    // Ein Schritt zurück, und davor steht wieder, was vor der ersten Ansicht stand: Es war ein Eintrag.
    expect(history.previous?.kind).toBe('grid')
  })

  it('der Tab trägt den Namen aus describe, sonst den der Art', async () => {
    const wrapper = await open()
    expect(wrapper.get('output').text()).toBe('Probe')
    await wrapper.get('#go').trigger('click')
    await flushPromises()
    expect(wrapper.get('output').text()).toBe('Ziel mit Namen')
    expect(wrapper.get('.view-shell').attributes('aria-label')).toBe('Ziel mit Namen')
  })

  it.each(['#go-wrong', '#go-params'])('wohin es keinen Weg gibt, geht nichts auf (%s)', async (button) => {
    const wrapper = await open()
    await wrapper.get(button).trigger('click')
    await flushPromises()
    expect(answer).toBe(false)
    expect(useViewStore().page).toBe('canvas.page')
    expect(useViewHistoryStore().previous?.kind).toBe('grid')
  })

  it('auch nicht zu einer Ansicht, deren Erweiterung nicht läuft', async () => {
    const wrapper = await open()
    usePluginStates().setEnabled('canvas', false)
    await wrapper.get('#go').trigger('click')
    await flushPromises()
    expect(answer).toBe(false)
  })

  it('eine Ansage steht im Live-Bereich des Fensters', async () => {
    const wrapper = await open()
    await wrapper.get('#say').trigger('click')
    expect(liveText.value).toBe('Drei Einträge')
  })
})
