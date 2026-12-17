/**
 * Code einer Erweiterung startet beim ersten Gebrauch (Q17, erweiterungen/09): Die Beiträge stehen aus dem Manifest
 * schon da; das Bündel lädt erst, wenn ein Befehl läuft (oder der Host es sonst braucht). Dann läuft einmal
 * `activate(context)`, danach der Handler mit demselben Kontextobjekt. Das Kontextobjekt ersetzt Composables im
 * Setup: Eine Erweiterung bekommt die API und `own`, nichts aus dem Inneren des Kerns.
 *
 * Fehler bleiben Ergebnisse: Ein Bündel, das nicht lädt oder dessen `activate` scheitert, ist `load-failed` (der Host
 * schaltet die Erweiterung dann mit Grund ab, erweiterungen/12); ein Handler, der wirft, ist `failed` und steht im
 * Protokoll der App.
 */
import * as v from 'valibot'
import { isRecord } from '../util/as-object'
import type { Refused } from '../file-problem'
import type { ExtensionApi, ExtensionContext, ExtensionModule } from './api'

type RunResult = { readonly ran: true } | Refused<'load-failed' | 'unknown-command' | 'failed' | 'disposed'>

/** Eine Seite: ihre Komponente und das Kontextobjekt, das sie als Prop `context` bekommt (erweiterungen/10). */
type PageResult =
  | { readonly component: object; readonly context: ExtensionContext }
  | Refused<'load-failed' | 'unknown-page' | 'disposed'>

interface LazyExtension {
  /** Lädt beim ersten Mal und führt den Befehl `name` aus `contributes.commands` aus. */
  run(name: string): Promise<RunResult>
  /** Lädt beim ersten Mal und gibt die Seite `name` aus `contributes.pages`. */
  page(name: string): Promise<PageResult>
  /** Ob das Bündel schon geladen ist (für Tests und den Entwicklermodus). */
  readonly loaded: boolean
  /** Abschalten: erst, was `own` bekam (das Jüngste zuerst), dann `deactivate`. */
  dispose(): void
}

const moduleSchema = v.looseObject({
  activate: v.optional(v.function()),
  commands: v.optional(v.record(v.string(), v.function())),
  pages: v.optional(v.record(v.string(), v.union([v.looseObject({}), v.function()]))),
  deactivate: v.optional(v.function())
})

/** Ein Bündel ist ein Modul mit `default`, das eine Erweiterung ist; sonst gilt es als nicht geladen. */
function moduleOf(loaded: unknown): ExtensionModule | undefined {
  const value = isRecord(loaded) && 'default' in loaded ? loaded['default'] : loaded
  return v.is(moduleSchema, value) ? (value as ExtensionModule) : undefined
}

export function lazyExtension(load: () => Promise<unknown>, api: ExtensionApi): LazyExtension {
  const owned: (() => void)[] = []
  const context: ExtensionContext = { api, own: (dispose) => void owned.push(dispose) }
  let started: Promise<ExtensionModule | undefined> | undefined
  let module: ExtensionModule | undefined
  let disposed = false

  async function start(): Promise<ExtensionModule | undefined> {
    try {
      const found = moduleOf(await load())
      if (!found) return undefined
      await found.activate?.(context)
      module = found
      return found
    } catch (error) {
      api.logger.error(`Laden gescheitert: ${error instanceof Error ? error.name : 'unbekannt'}`)
      return undefined
    }
  }

  /** Das geladene Modul, beim ersten Aufruf geladen; ein Grund, wenn sie abgeschaltet ist oder nicht lädt. */
  async function ready(): Promise<ExtensionModule | Refused<'load-failed' | 'disposed'>> {
    if (disposed) return { reason: 'disposed' }
    started ??= start()
    return (await started) ?? { reason: 'load-failed' }
  }

  return {
    get loaded() {
      return module !== undefined
    },
    async page(name) {
      const found = await ready()
      if ('reason' in found) return found
      const component = found.pages?.[name]
      return component ? { component, context } : { reason: 'unknown-page' }
    },
    async run(name) {
      const found = await ready()
      if ('reason' in found) return found
      const handler = found.commands?.[name]
      if (typeof handler !== 'function') return { reason: 'unknown-command' }
      try {
        await handler(context)
        return { ran: true }
      } catch (error) {
        api.logger.error(`Befehl ${name} gescheitert: ${error instanceof Error ? error.name : 'unbekannt'}`)
        return { reason: 'failed' }
      }
    },
    dispose() {
      if (disposed) return
      disposed = true
      // Was eine Erweiterung abmeldet, darf scheitern, ohne den Rest stehen zu lassen.
      for (const dispose of [...owned.toReversed(), () => module?.deactivate?.()])
        try {
          dispose()
        } catch (error) {
          api.logger.error(`Abschalten gescheitert: ${error instanceof Error ? error.name : 'unbekannt'}`)
        }
      owned.length = 0
    }
  }
}
