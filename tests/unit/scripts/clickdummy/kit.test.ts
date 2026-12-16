// Das Kit der Clickdummy-Werkbank (technik/249): `mountClickdummy` zeichnet echte Komponenten der App mit dem
// falschen Transport aus tests/web/ und den eigenen Daten eines Clickdummys. Eigenes Vitest-Projekt `clickdummy`:
// ohne die Fake-API des Projekts `dom`, damit die Komponenten wie im Browser `window.minimap` lesen.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { App } from 'vue'
import { messagesFor } from '@src/shared/i18n'
import type { ClickdummyOptions } from '@clickdummy/kit'
import { beispielDaten, beispielOrte } from '@clickdummy/beispiel/daten'

/**
 * Das Kit frisch geladen, mit frischer Oberfläche: `app/api.ts` hält `window.minimap` vom ersten Laden fest, wie im
 * Browser, wo jeder Clickdummy eine eigene Seite ist.
 */
const mountClickdummy = async (options: ClickdummyOptions) => (await import('@clickdummy/kit')).mountClickdummy(options)
const text = (): string => document.querySelector('#app')?.textContent ?? ''
const mounted: App[] = []

beforeEach(() => {
  vi.resetModules()
  document.body.innerHTML = '<div id="app"></div>'
})
afterEach(() => {
  mounted.splice(0).forEach((app) => app.unmount())
})

describe('mountClickdummy', () => {
  it('zeichnet im Beispiel die echte Startseite mit seinen eigenen Orten statt der Beispieldaten', async () => {
    await import('@clickdummy/beispiel/main')

    await vi.waitFor(() => {
      for (const { name } of beispielOrte) expect(text()).toContain(name)
    })
    expect(text()).toContain(messagesFor('de').start.recent)
    // Die Orte aus tests/web/sample-data.ts sind ersetzt.
    expect(text()).not.toContain('Werkstatt')
  })

  it('ergänzt die Beispieldaten nur: Was `data` nicht beantwortet, kommt aus tests/web/', async () => {
    const { app } = await mountClickdummy({
      root: () => import('@clickdummy/beispiel/BeispielSeite.vue'),
      data: beispielDaten
    })
    mounted.push(app)

    expect(await window.minimap.environments.recent()).toEqual(beispielOrte)
    expect(await window.minimap.app.environment()).toEqual(expect.objectContaining({ name: 'Nordlicht' }))
  })

  it('setzt window.minimap, bevor die Wurzel lädt: app/api.ts liest es beim Laden', async () => {
    let seen: unknown
    const { app } = await mountClickdummy({
      root: async () => {
        seen = window.minimap
        return import('@clickdummy/beispiel/BeispielSeite.vue')
      }
    })
    mounted.push(app)

    expect(seen).toEqual(expect.objectContaining({ language: 'de' }))
  })

  it('zeichnet mit dem englischen Katalog, wenn der Clickdummy es verlangt', async () => {
    const { app } = await mountClickdummy({
      root: () => import('@clickdummy/beispiel/BeispielSeite.vue'),
      data: beispielDaten,
      language: 'en'
    })
    mounted.push(app)

    await vi.waitFor(() => expect(text()).toContain(messagesFor('en').start.recent))
    expect(window.minimap.language).toBe('en')
  })
})
