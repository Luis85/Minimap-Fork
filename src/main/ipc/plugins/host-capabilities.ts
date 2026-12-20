/**
 * Stellvertreter im Hauptprozess für Fähigkeiten, die Haupt-Teile von Nutzer-Erweiterungen im Erweiterungs-Host
 * anbieten (erweiterungen/35, Q12). Für den Kern ist ein Stellvertreter ein Anbieter wie jeder andere im Register
 * (`./capabilities.ts`): Er steht hinter den Kern-Erweiterungen und wird angemeldet, solange eine Instanz der
 * Erweiterung im Host laufen soll (`onParts`); aus, fehlgeschlagen, abgestürzt oder Ordner zu nimmt ihn ohne Neustart
 * heraus. Die Folge der Nutzer-Erweiterungen ist die des Hosts (Nutzerdaten vor Ordnern).
 *
 * Angemeldet wird nur, was das Manifest nennt, das der Kern las (`MainPart.manifest`), nie etwas, das der Host-Prozess
 * schickt, und nur, was Nutzer anbieten dürfen (`userMayOffer`, Seite `main`).
 *
 * Je Aufruf: Eingabe mit dem Schema der Fähigkeit prüfen (ungültig geht nicht hinaus), die Instanz nach Q16 wählen
 * (`keyOf` mit dem Feld `environment` der Eingabe: Nutzerdaten vor Ordner, aus einem Ordner nur die vertraute
 * Instanz dieser Umgebung), an den Host geben und die Antwort mit demselben Schema prüfen (`checkedAnswer`).
 * Erreichte der Aufruf den Host nie (`not-sent`), ist das `unavailable`: Der Kern verhält sich wie ohne Anbieter.
 * Lief danach die Frist ab oder stürzte der Host (`timeout`, `not-running`), liefert eine Methode, die schreibt, ihren
 * Grund für „vielleicht“ (`writes.maybe`), damit nichts doppelt kommt; eine, die nur liest, `unavailable`.
 */
import * as v from 'valibot'
import type { AbsolutePath } from '../../../shared/brands'
import { capabilities as catalog, type HostCapabilityName, type ImplOf } from '../../../shared/capabilities'
import { checkedAnswer } from '../../../shared/capabilities/checked'
import type { CapabilitySpec, MethodSpec } from '../../../shared/capabilities/define'
import { isCapabilityName, userMayOffer } from '../../../shared/capabilities/names'
import { isRecord } from '../../../shared/util/as-object'
import type { Disposable } from '../../ports/disposable'
import type { Logger } from '../../ports/logger'
import type { Capabilities } from './capabilities'
import type { ExtensionHost } from './extension-host'
import type { MainPart } from './user-extensions'

interface Options {
  capabilities: Pick<Capabilities, 'add'>
  host: Pick<ExtensionHost, 'callCapability' | 'onParts'>
  /** Die Instanz, die für `environment` antwortet (`UserExtensions.keyOf`). */
  keyOf(id: string, environment?: AbsolutePath): string | undefined
  log: Pick<Logger, 'error'>
  /** Die Erklärungen der Fähigkeiten; ohne Angabe der Katalog des Kerns. */
  specs?: Readonly<Record<string, CapabilitySpec>> | undefined
}

const unavailable = { reason: 'unavailable' } as const

/** Die Umgebung, für die ein Aufruf gilt: das Feld `environment` der Eingabe, wenn es eines gibt. */
const environmentOf = (input: unknown): AbsolutePath | undefined =>
  isRecord(input) && typeof input['environment'] === 'string' ? (input['environment'] as AbsolutePath) : undefined

export function hostCapabilities(options: Options): Disposable {
  const { host } = options
  /** Ins Protokoll nur Fähigkeit, Methode und Art, nie Inhalt. */
  const log = { error: (message: string) => options.log.error('Fähigkeit im Erweiterungs-Host', message) }
  const specs: Readonly<Record<string, CapabilitySpec>> = options.specs ?? catalog

  const offerable = (name: string): name is HostCapabilityName =>
    isCapabilityName(name) && userMayOffer(name) && specs[name]?.main !== undefined

  async function called(name: string, id: string, method: string, spec: MethodSpec, input: unknown) {
    const where = `${name}.${method}`
    const accepted = v.safeParse(spec.input, input)
    if (!accepted.success) {
      log.error(`${where}: ungültige Eingabe`)
      return unavailable
    }
    const key = options.keyOf(id, environmentOf(accepted.output))
    const answer = await host.callCapability(key, name as HostCapabilityName, method, accepted.output)
    if ('output' in answer) return checkedAnswer(where, spec, answer.output, log)
    if (answer.reason !== 'not-sent') log.error(`${where}: ${answer.reason} (${key ?? id})`)
    const afterSending = answer.reason === 'timeout' || answer.reason === 'not-running'
    return afterSending && spec.writes ? { reason: spec.writes.maybe } : unavailable
  }

  /** Je Methode der Seite `main` eine Funktion, die über den Host ruft. */
  const proxy = (name: HostCapabilityName, id: string) =>
    Object.fromEntries(
      Object.entries(specs[name]?.main?.methods ?? {}).map(([method, spec]) => [
        method,
        (input?: unknown) => called(name, id, method, spec, input)
      ])
    ) as ImplOf<HostCapabilityName, 'main'>

  let added: Disposable[] = []
  /** Meldet neu an, in der Folge des Hosts; je Erweiterung und Fähigkeit einmal, auch bei mehreren Instanzen. */
  function offer(parts: readonly MainPart[]): void {
    for (const one of added) one.dispose()
    added = []
    const seen = new Set<string>()
    for (const { id, manifest } of parts)
      for (const name of manifest.capabilities) {
        if (!offerable(name) || seen.has(`${id}\n${name}`)) continue
        seen.add(`${id}\n${name}`)
        added.push(options.capabilities.add(id, name, proxy(name, id)))
      }
  }

  const listening = host.onParts(offer)
  return {
    dispose() {
      listening.dispose()
      offer([])
    }
  }
}
