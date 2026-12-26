/**
 * Rendert eine Komponente ohne DOM zu HTML (`vue/server-renderer`), zum Prüfen des Markups in Tests.
 * Ohne Scope-Attribute (`data-v-…`) und Kommentare, jedes Tag auf eigener Zeile.
 * `setup` richtet die App vorher ein, etwa mit `app.provide`.
 */
import { createSSRApp, h, type App, type Component, type ComponentPublicInstance, type EffectScope } from 'vue'
import { renderToString } from 'vue/server-renderer'

export async function renderHtml(
  component: Component,
  props: Record<string, unknown>,
  setup?: (app: App) => void
): Promise<string> {
  const app = createSSRApp({ render: () => h(component, props) })
  // Auf dem Server hängt Vue nichts aus: Was eine Komponente bis zu ihrem Ende hält (`onScopeDispose`, etwa die
  // gemeinsame Uhr in `use-now.ts`), bliebe im Projekt `dom` für die folgenden Dateien stehen. Im Projekt `ssr` hat
  // jede Datei eigene Module, und das Abmelden bräuchte ein Fenster.
  const scopes: EffectScope[] = []
  if (typeof window !== 'undefined') {
    app.mixin({
      beforeCreate(this: ComponentPublicInstance) {
        scopes.push((this.$ as unknown as { scope: EffectScope }).scope)
      }
    })
  }
  setup?.(app)
  const html = await renderToString(app).finally(() => scopes.forEach((scope) => scope.stop()))
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/ data-v-[0-9a-f]+(="")?/g, '')
    .replace(/></g, '>\n<')
}

/** Ohne Leerraum-Unterschiede: Vue fasst Leerraum im Text zusammen. */
export const squeeze = (html: string): string => html.replace(/\s+/g, ' ')

/** Die Klassen eines Elements sortiert: Ihre Reihenfolge hängt davon ab, ob sie aus dem Template oder vom Aufrufer kommen. */
export const sortClasses = (html: string): string =>
  html.replace(
    /class="([^"]*)"/g,
    (_match, names: string) => `class="${names.split(' ').filter(Boolean).sort().join(' ')}"`
  )
