/**
 * Das Kit der Clickdummy-Werkbank (technik/249, .scratch/technik/specs/clickdummy-werkbank.md): Ein Clickdummy setzt
 * echte Komponenten, Stores, Texte und Stile der App zusammen, mit dem falschen Transport und den Beispieldaten aus
 * tests/web/ (wie `npm run dev:web`). Kein Teil der App: `src/` importiert nichts von hier.
 *
 * Die Reihenfolge zählt: `src/renderer/src/app/api.ts` liest `window.minimap` beim Laden. Darum lädt
 * `mountClickdummy` die Wurzel erst, nachdem es `window.minimap` gesetzt hat, und ein Einstieg (`main.ts`) importiert
 * Komponenten nie selbst, sondern nur über `root`, etwa `root: () => import('./Entwurf.vue')`.
 */
import { createPinia } from 'pinia'
import { createApp, type App, type Component } from 'vue'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import { createApi } from '@src/shared/contract/client'
import type { Language } from '@src/shared/i18n'
import { createSampleTransport } from '@tests/web/sample-data'
import '@src/renderer/src/styles.css'
import '@src/renderer/src/sessions/status.css'

/** Der falsche Transport mit den Beispieldaten; `answer` ersetzt eine Antwort, `emit` löst ein Ereignis aus. */
export type SampleTransport = ReturnType<typeof createSampleTransport>

/** Die eigenen Daten eines Clickdummys: ergänzt oder ersetzt Antworten der Beispieldaten mit `sample.answer`. */
export type ClickdummyData = (sample: SampleTransport) => void

export interface ClickdummyOptions {
  /** Die Wurzelkomponente, geladen erst nach `window.minimap`. */
  root: () => Promise<{ default: Component }>
  data?: ClickdummyData
  /** Sprache des Katalogs und des Transports; Vorgabe Deutsch. */
  language?: Language
}

/** Hängt den Clickdummy in `#app` ein; gibt die Vue-App und den Transport zurück. */
export async function mountClickdummy(options: ClickdummyOptions): Promise<{ app: App; sample: SampleTransport }> {
  const language = options.language ?? 'de'
  const sample = createSampleTransport('environment', language)
  options.data?.(sample)
  window.minimap = { ...createApi(sample.transport), pathOfFile: () => '' }
  setLanguage(language)
  const { default: root } = await options.root()
  const app = createApp(root)
  app.use(createPinia()).mount('#app')
  return { app, sample }
}
