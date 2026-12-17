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
import { isRecord } from '../util/as-object'
import type { Refused } from '../file-problem'
import type { ExtensionApi, ExtensionContext, ExtensionModule } from './api'

export type RunResult = { readonly ran: true } | Refused<'load-failed' | 'unknown-command' | 'failed' | 'disposed'>

interface LazyExtension {
  /** Lädt beim ersten Mal und führt den Befehl `name` aus `contributes.commands` aus. */
  run(name: string): Promise<RunResult>
  /** Ob das Bündel schon geladen ist (für Tests und den Entwicklermodus). */
  readonly loaded: boolean
  /** Abschalten: erst, was `own` bekam (das Jüngste zuerst), dann `deactivate`. */
  dispose(): void
}

/** Ein Bündel ist ein Modul mit `default`, das eine Erweiterung ist; sonst gilt es als nicht geladen. */
function moduleOf(loaded: unknown): ExtensionModule | undefined {
  const value = isRecord(loaded) && 'default' in loaded ? loaded['default'] : loaded
  if (!isRecord(value)) return undefined
  const { activate, commands, deactivate } = value
  if (activate !== undefined && typeof activate !== 'function') return undefined
  if (deactivate !== undefined && typeof deactivate !== 'function') return undefined
  if (commands !== undefined && !isRecord(commands)) return undefined
  return value as ExtensionModule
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

  return {
    get loaded() {
      return module !== undefined
    },
    async run(name) {
      if (disposed) return { reason: 'disposed' }
      started ??= start()
      const ready = await started
      if (!ready) return { reason: 'load-failed' }
      const handler = ready.commands?.[name]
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
