/** Vor jedem Test im Projekt `dom`: frische Fake-API, Sprache Deutsch. */
import { beforeEach, vi } from 'vitest'
import { FakeSearchWorker } from '../fakes/search-worker'
import { setLanguage } from '../../src/renderer/src/composables/use-i18n'
import { useFakeApi } from './api-module'
import { createFakeApi } from './fake-api'

// happy-dom kennt `autofocus` nur als Attribut. Ohne die Eigenschaft setzt Vue
// `:autofocus="false"` als leeres Attribut, und jeder Knopf wäre vorgewählt.
if (!('autofocus' in HTMLElement.prototype)) {
  Object.defineProperty(HTMLElement.prototype, 'autofocus', {
    configurable: true,
    get(this: HTMLElement) {
      return this.hasAttribute('autofocus')
    },
    set(this: HTMLElement, value: boolean) {
      this.toggleAttribute('autofocus', value)
    }
  })
}

beforeEach(() => {
  // Die Suche in einer Umgebung startet den Arbeits-Thread der Dateisuche (suche/04).
  FakeSearchWorker.all = []
  vi.stubGlobal('Worker', FakeSearchWorker)
  useFakeApi(createFakeApi())
  setLanguage('de')
})
