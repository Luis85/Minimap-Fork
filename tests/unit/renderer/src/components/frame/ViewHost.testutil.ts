/**
 * Die Probe-Erweiterung für `ViewHost.vue` (oberflaechen-architektur/22): Ansichten, deren Code der Test freigibt, und
 * eine Region, die eine davon zeigt. Sie trägt die `id` einer Kern-Erweiterung (`canvas`), denn nur was in der Liste
 * steht, läuft; das Produkt kennt keine Probe.
 */
import type { VueWrapper } from '@vue/test-utils'
import * as v from 'valibot'
import { defineComponent, h, reactive, type Component } from 'vue'
import ViewHost from '@src/renderer/src/components/frame/ViewHost.vue'
import type { ViewParams, ViewPart } from '@src/renderer/src/frame/view-contract'
import { defineRendererPlugin, slotsByPlugin } from '@src/renderer/src/plugins/define'
import { usePluginSlotsStore } from '@src/renderer/src/stores/plugin-slots'
import { definePlugin } from '@src/shared/plugins/define'
import { mountWithApp } from '@tests/unit/mount'

const probe = definePlugin({
  id: 'canvas',
  settings: {},
  menuCommands: {},
  pages: {},
  views: {
    page: { regions: ['main'], title: () => 'Probe', stored: false },
    other: { regions: ['main'], title: () => 'Zweite Probe', stored: false },
    soon: { regions: ['left'], title: () => 'Gleich geladen', stored: false, eager: true },
    counted: {
      regions: ['main', 'left'],
      title: () => 'Zähler',
      stored: false,
      params: v.object({ count: v.number(), step: v.optional(v.number(), 1) })
    }
  }
})

export type ProbeParts = {
  [K in keyof typeof probe.views]?: Partial<ViewPart<ViewParams<(typeof probe.views)[K]>>>
}

/** Meldet die Probe an; was ein Test nicht nennt, zeigt eine leere Ansicht. Nur im Setup einer Komponente oder nach dem Einhängen. */
export function offerProbe({ page, other, soon, counted }: ProbeParts): void {
  const load = async () => ({ default: defineComponent({ render: () => h('p', 'leer') }) })
  const part = defineRendererPlugin(probe, {
    pages: {},
    views: {
      page: { load, ...page },
      other: { load, ...other },
      soon: { load, ...soon },
      counted: { load, ...counted }
    }
  })
  usePluginSlotsStore().parts = slotsByPlugin([part])
}

/** Ein Lader, der erst liefert, wenn der Test ihn lässt. */
export function heldLoader(component: Component) {
  let release = (): void => undefined
  let refuse = (_error: Error): void => undefined
  let calls = 0
  const load = (): Promise<{ default: object }> => {
    calls += 1
    return new Promise((resolve, reject) => {
      release = () => resolve({ default: component })
      refuse = reject
    })
  }
  return { load, release: () => release(), refuse: (error: Error) => refuse(error), calls: () => calls }
}

/** Ein Lader für eine Komponente, die gleich da ist. */
export const loaderOf = (component: Component) => async () => ({ default: component as object })

export interface HostProps {
  type: string
  params?: unknown
  region: 'left' | 'main' | 'pane' | 'right' | 'nested'
  active: boolean
  hidden: boolean
  takesFocus: boolean
  shell?: HTMLElement
}

/**
 * Hängt eine Region ein, die `ViewHost` mit änderbaren Props zeigt; daneben ein Knopf außerhalb der Ansicht.
 * `errorHandler` steht für den der App (`main.ts`).
 */
export function mountRegion(parts: ProbeParts, start: Partial<HostProps> = {}, errorHandler?: () => void) {
  const props = reactive<HostProps>({
    type: 'canvas.page',
    region: 'main',
    active: true,
    hidden: false,
    takesFocus: true,
    ...start
  })
  const events: unknown[][] = []
  const region = defineComponent({
    setup() {
      offerProbe(parts)
      return () => [
        h('button', { id: 'outside' }, 'Außerhalb'),
        h(ViewHost, {
          ...props,
          onFailed: (reason?: string) => events.push(['failed', reason]),
          onClose: () => events.push(['close'])
        })
      ]
    }
  })
  const { wrapper } = mountWithApp(region, { attach: true })
  // Erst jetzt: `mount` setzt beim Einhängen seinen eigenen und danach den alten wieder.
  if (errorHandler) wrapper.vm.$.appContext.config.errorHandler = errorHandler
  return { wrapper: wrapper as VueWrapper, props, events }
}
