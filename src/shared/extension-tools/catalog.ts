/**
 * Die API v1 und der Ereigniskatalog als Daten (erweiterungen/17, Q35): Antworten der MCP-Werkzeuge `describe_api`
 * und `list_events`, erzeugt aus der Laufzeitbeschreibung des Vertrags (`../contract/manifest.ts`), nie Freitext von
 * Hand. Die API v1 sind die Einträge, die der Erweiterungs-Host rufen darf (`clients`, ADR 0024); die Ereignisse
 * sind die des Kerns (`coreEvents`) und die eigenen, die Manifeste unter `events` erklären (erweiterungen/16).
 */
import type { JsonSchema } from '@valibot/to-json-schema'
import * as v from 'valibot'
import { contractEntries } from '../contract'
import { coreEvents } from '../contract/events'
import { contractManifest, toJson, type ManifestEntry } from '../contract/manifest'
import { ownEventPayloadOf, type ExtensionManifest } from '../extension-api/manifest'

/** Ein Eintrag der API v1: Kanal, Art, Eingabe und Ergebnis als JSON Schema. */
interface ApiEntry extends ManifestEntry {
  readonly channel: string
}

/** Ein Ereignis: Name, was geschah (Satz des Kerns oder Titel aus dem Katalog der Erweiterung) und die Nutzlast. */
export interface EventDescription {
  readonly name: string
  readonly description: string
  readonly payload: JsonSchema
  /** Ein eigenes Ereignis nennt die Erweiterung, die es erklärt. */
  readonly extension?: string | undefined
}

/** Die Ereignisse, wie das Gateway sie über die Pipe schickt: von außen gelesen. */
export const eventDescriptions = v.pipe(
  v.array(
    v.object({
      name: v.pipe(v.string(), v.maxLength(200)),
      description: v.pipe(v.string(), v.maxLength(1000)),
      payload: v.custom<JsonSchema>((value) => typeof value === 'object' && value !== null),
      extension: v.optional(v.pipe(v.string(), v.maxLength(64)))
    })
  ),
  v.maxLength(1000)
)

/**
 * Die Anfragen und Nachrichten des Vertrags, die ein Haupt-Teil im Erweiterungs-Host erreicht (API v1, Q21), nach
 * Kanal. Die Ereignisse stehen in `list_events`.
 */
export function describeApi(): { readonly entries: readonly ApiEntry[] } {
  const manifest = contractManifest()
  const entries = contractEntries
    .filter((entry) => entry.kind !== 'event' && entry.clients.includes('extension-host'))
    .flatMap(({ channel }) => {
      const described = manifest[channel]
      return described ? [{ channel, ...described }] : []
    })
  return { entries }
}

/** Die Ereignisse des Kerns: Name, Satz und Nutzlast aus dem Manifest des Vertrags. */
export function coreEventCatalog(): EventDescription[] {
  const manifest = contractManifest()
  return coreEvents.map(({ name }) => {
    const output = manifest[name]?.output
    const payload = output?.properties?.['payload']
    return { name, description: output?.description ?? '', payload: typeof payload === 'object' ? payload : {} }
  })
}

/** Die eigenen Ereignisse aus Manifesten: `ext.<id>.<was-geschah>`, Titel auf Englisch, Nutzlast als JSON Schema. */
export function ownEventCatalog(manifests: readonly ExtensionManifest[]): EventDescription[] {
  return manifests.flatMap((manifest) =>
    Object.entries(manifest.events).map(([event, spec]) => ({
      name: `ext.${manifest.id}.${event}`,
      description: manifest.messages.en[spec.title] ?? spec.title,
      payload: toJson(ownEventPayloadOf(spec)),
      extension: manifest.id
    }))
  )
}
