/**
 * Die Umsetzung eines fremden Anbieters, geprüft mit den Schemas der Fähigkeit (erweiterungen/26): für
 * Renderer-Teile von Nutzer-Erweiterungen im Fenster, für Haupt-Teile im Erweiterungs-Host und noch einmal im
 * Hauptprozess (`checkedAnswer`, erweiterungen/35). Eine ungültige Eingabe, eine ungültige
 * Antwort oder ein Wurf ergeben `unavailable`, nie einen Wurf nach außen; ins Protokoll geht nur die Art, nie Inhalt.
 * Fehlt eine Komponente, gibt es keine Umsetzung (`undefined`), wie ohne Anbieter.
 *
 * Ohne Node und Vue.
 */
import * as v from 'valibot'
import { isRecord } from '../util/as-object'
import { capabilities, type CapabilitySideName, type ImplOf } from '.'
import type { CapabilitySpec, MethodSpec } from './define'
import type { CapabilityName } from './names'

type Log = { error(message: string): void }

const unavailable = { reason: 'unavailable' } as const

/** Das Schema einer Antwort: Wert nach dem Schema oder ein Grund aus der Menge der Methode. */
const answerOf = (spec: MethodSpec) =>
  v.union([v.object({ value: spec.output }), v.object({ reason: v.picklist([...spec.reasons, 'unavailable']) })])

/**
 * Prüft eine rohe Antwort mit dem Schema der Methode (erweiterungen/35: die Antwort aus dem Erweiterungs-Host, die
 * der Hauptprozess noch einmal prüft). Ungültig ist `unavailable`; ins Protokoll nur, wo, nie der Inhalt.
 */
export function checkedAnswer(where: string, spec: MethodSpec, raw: unknown, { error }: Log): unknown {
  const parsed = v.safeParse(answerOf(spec), raw)
  if (parsed.success) return parsed.output
  error(`${where}: ungültige Antwort`)
  return unavailable
}

const errorName = (error: unknown): string => (error instanceof Error ? error.name : 'unbekannt')

function checkedMethod(where: string, spec: MethodSpec, raw: unknown, { error }: Log) {
  // Einmal je Methode und Ladung: Eine Methode, die reaktiv oft läuft, füllt das Protokoll nicht.
  let told = false
  const log = {
    error: (message: string) => {
      if (!told) error(message)
      told = true
    }
  }
  const settle = (value: unknown) => checkedAnswer(where, spec, value, log)
  /** Ruft die Umsetzung, wenn die Eingabe passt; sonst, oder wenn sie wirft, `unavailable`. */
  const call = (args: readonly unknown[]): { readonly result: unknown } | undefined => {
    if (typeof raw !== 'function') return undefined
    if (!v.is(spec.input, args[0])) {
      log.error(`${where}: ungültige Eingabe`)
      return undefined
    }
    try {
      return { result: (raw as (...input: readonly unknown[]) => unknown)(...args) }
    } catch (error) {
      log.error(`${where}: ${errorName(error)}`)
      return undefined
    }
  }
  if (spec.sync)
    return (...args: readonly unknown[]) => {
      const called = call(args)
      return called ? settle(called.result) : unavailable
    }
  return async (...args: readonly unknown[]) => {
    const called = call(args)
    if (!called) return unavailable
    try {
      return settle(await called.result)
    } catch (error) {
      log.error(`${where}: ${errorName(error)}`)
      return unavailable
    }
  }
}

export function checkedImpl<N extends CapabilityName, W extends CapabilitySideName>(
  name: N,
  where: W,
  raw: unknown,
  log: Log
): ImplOf<N, W> | undefined {
  const side = (capabilities[name] as CapabilitySpec)[where]
  if (!side || !isRecord(raw)) return undefined
  const impl: Record<string, unknown> = {}
  for (const component of side.components ?? []) {
    const given = raw[component]
    if (!isRecord(given) && typeof given !== 'function') return undefined
    impl[component] = given
  }
  for (const [key, spec] of Object.entries(side.methods))
    impl[key] = checkedMethod(`${name}.${key}`, spec, raw[key], log)
  return impl as ImplOf<N, W>
}
