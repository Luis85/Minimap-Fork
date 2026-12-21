/**
 * Haupt-Teile im Erweiterungs-Host starten beim ersten Gebrauch (erweiterungen/19, Q17): beim ersten Aufruf des eigenen
 * Vertrags (`called`), beim ersten Aufruf einer Fähigkeit, die sie anbietet (`capability`, erweiterungen/35), oder beim
 * ersten Ereignis aus `activation.events` des Manifests. Vorher läuft kein Code der
 * Erweiterung. Vor ihr starten, was sie nutzt (`uses`), aus derselben Gruppe (Nutzerdaten oder ihr Ordner, wie
 * `hostOrder`); `activate` hat die Frist `HOST_ACTIVATE_MS`. Lädt sie nicht oder hängt sie, ist sie `load-failed`, und
 * wer sie nutzt, startet nicht (Q22).
 *
 * Das auslösende Ereignis bekommt sie nach `activate` noch: Ihre Handler dafür kamen erst mit `activate`. Was während
 * `activate` an Ereignissen kommt, wartet und kommt danach, in der Folge des Eingangs, ohne Doppel.
 */
import type { CoreEvent } from '../shared/contract/events'
import { onceVia, type EventsApi, type OnOptions } from '../shared/contract/events/subscribe'
import { matchesWhere, type WhereData } from '../shared/contract/events/where'
import type { ExtensionManifest } from '../shared/extension-api/manifest'
import type { HostEvents } from './events'

type Handler = (event: CoreEvent) => void

/** Was die Aktivierung von einem Haupt-Teil braucht; `activate` ruft `enter` und hält die Frist selbst. */
interface Activatable {
  readonly key: string
  readonly manifest: ExtensionManifest
  /** Startet den Teil (Bündel laden, `activate`); `false`, wenn er nicht lädt oder hängt. */
  activate(): Promise<boolean>
}

type State = 'idle' | Promise<boolean> | boolean

/** Die Ereignisse einer Erweiterung, solange sie startet: Was ihre Handler verpassten, kommt danach. */
function gatedEvents(events: HostEvents, triggers: ReadonlySet<string>) {
  const handlers: { name: string; handler: Handler; where: WhereData | undefined }[] = []
  const arrivals: CoreEvent[] = []
  const waiting = new Map<Handler, CoreEvent[]>()
  let open = false
  /** Für die API der Erweiterung: wie `events.on` (mit `where`), aber bis zum Ende von `activate` aufgehalten. */
  const on = ((name: string, handler: Handler, options?: OnOptions<unknown>) => {
    handlers.push({ name, handler, where: options?.where as WhereData | undefined })
    const subscribe = events.on as (name: string, handler: Handler, options?: OnOptions<unknown>) => () => void
    return subscribe(
      name,
      (event) => {
        if (open) return handler(event)
        // Ereignisse der Auslöser sammelt `arrived` vollständig; die übrigen je Handler.
        if (!triggers.has(name)) waiting.set(handler, [...(waiting.get(handler) ?? []), event])
      },
      options
    )
  }) as EventsApi['on']
  return {
    on,
    once: onceVia(on),
    since: ((cursor) => events.since(cursor)) as EventsApi['since'],
    /** Ein Ereignis eines Auslösers kam, bevor sie lief. */
    arrived(event: CoreEvent): void {
      if (!open) arrivals.push(event)
    },
    /** Gescheitert oder blockiert: nichts mehr sammeln, was nie ankommt. */
    close(): void {
      open = true
      arrivals.length = 0
      waiting.clear()
    },
    /** Nach `activate`: jedem Handler, was er verpasste, dann live. */
    flush(): void {
      open = true
      for (const { name, handler, where } of handlers) {
        const missed = triggers.has(name)
          ? arrivals.filter((event) => event.name === name && matchesWhere(event.payload, where))
          : waiting.get(handler)
        for (const event of missed ?? []) handler(event)
      }
      arrivals.length = 0
      waiting.clear()
    }
  }
}

type GatedEvents = ReturnType<typeof gatedEvents>

/** Die Gruppe eines Teils: leer für die Nutzerdaten, sonst sein Ordner (`<id>.<scope>`). */
const scopeOf = ({ key, manifest }: Pick<Activatable, 'key' | 'manifest'>): string => key.slice(manifest.id.length + 1)

/**
 * Hält die Teile ungestartet bereit. `events` gibt jeder Erweiterung ihre aufgehaltenen Ereignisse (`gate`), `failed`
 * meldet einen Fehlschlag an den Kern.
 */
export function hostActivation(events: HostEvents, failed: (key: string) => void) {
  const parts = new Map<string, { part: Activatable; state: State; gate: GatedEvents }>()

  /** Was `key` nutzt, aus derselben Gruppe oder den Nutzerdaten; fehlt eines, ist es nicht da (Kern oder aus). */
  const usedBy = (part: Activatable): string[] =>
    part.manifest.uses.flatMap((id) => {
      const same = [...parts.values()].find(({ part: one }) => one.manifest.id === id && scopeOf(one) === scopeOf(part))
      const own = [...parts.values()].find(({ part: one }) => one.manifest.id === id && scopeOf(one) === '')
      const found = same ?? own
      return found ? [found.part.key] : []
    })

  async function run(key: string): Promise<boolean> {
    const entry = parts.get(key)
    if (!entry) return false
    for (const used of usedBy(entry.part))
      // Was sie nutzt, läuft nicht: Sie startet nicht, wie beim Start des Hosts (Q22); kein eigener Fehlschlag.
      if (!(await activate(used))) {
        entry.state = false
        entry.gate.close()
        return false
      }
    const ready = await entry.part.activate()
    entry.state = ready
    if (ready) entry.gate.flush()
    else {
      entry.gate.close()
      failed(key)
    }
    return ready
  }

  /** Startet `key` einmal; `true`, wenn es läuft. Wer es nochmal fragt, wartet auf denselben Start. */
  function activate(key: string): Promise<boolean> {
    const entry = parts.get(key)
    if (!entry) return Promise.resolve(false)
    if (entry.state === 'idle') entry.state = run(key)
    return Promise.resolve(entry.state)
  }

  return {
    /** Legt einen Teil bereit, ohne ihn zu starten; seine Auslöser hören ab jetzt. `gate` gibt seiner API Ereignisse. */
    add(part: Activatable, gate: GatedEvents): void {
      // Abgemeldet werden die Auslöser nie einzeln: Sie enden mit dem Host; gestartet tun sie nichts mehr.
      for (const name of part.manifest.activation.events)
        (events.on as (name: string, handler: Handler) => () => void)(name, (event) => {
          gate.arrived(event)
          void activate(part.key)
        })
      parts.set(part.key, { part, state: 'idle', gate })
    },
    activate,
    gatedEvents: (triggers: readonly string[]) => gatedEvents(events, new Set(triggers))
  }
}
