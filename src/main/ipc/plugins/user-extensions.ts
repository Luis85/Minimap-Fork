/**
 * Der Lader der Nutzer-Erweiterungen im Hauptprozess (erweiterungen/10, Q16, Architektur §7): findet je Ort die
 * Ordner mit `extension.json` (Nutzerdaten `userData/extensions/<id>/`, im Ordner `.minimap/extensions/<id>/`), liest
 * die Manifeste und entscheidet mit `resolveExtensions` über Vorrang, reservierte IDs und `minAppVersion`. Code der
 * Erweiterungen läuft hier nicht (Q17).
 *
 * Das Protokoll `minimap-extension:` (`respond`) liefert Dateien nur von Erweiterungen, die bereit sind, aus der
 * letzten Lesung: aus den Nutzerdaten. Aus einem Ordner liefert es bis zur Vertrauensfrage (erweiterungen/11) nichts.
 * In Bündeln biegt es die Importe von `vue`, `pinia` und `@minimap/extension-api` auf die Module des Hosts um (Q14).
 *
 * Den Haupt-Teil (`main` im Manifest) startet erst der Erweiterungs-Host-Prozess (erweiterungen/12); `mainEntries`
 * nennt ihm, was bereit ist.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../../shared/brands'
import { resolveExtensions, type ExtensionPlace, type UserExtension } from '../../../shared/extension-api/discover'
import { hostedImports, SHARED_HOST, sharedModuleSource, targetOf } from '../../../shared/extension-api/hosting'
import { parsedJson } from '../../../shared/workflow/repo-config'
import type { SchemeResponse } from '../../ports/app-shell'
import type { EnvironmentFiles } from '../../ports/environment-files'

/** So groß darf ein Manifest sein. */
const MANIFEST_BYTES = 256_000
/** So groß darf eine ausgelieferte Datei sein. */
const FILE_BYTES = 20_000_000
/** Der Ort der Erweiterungen im Ordner einer Umgebung. */
const IN_FOLDER = childEntry(ROOT_ENTRY, '.minimap', 'extensions')

const TYPES: Readonly<Record<string, string>> = {
  js: 'text/javascript',
  mjs: 'text/javascript',
  css: 'text/css',
  json: 'application/json',
  svg: 'image/svg+xml',
  png: 'image/png'
}

const missing: SchemeResponse = { status: 404 }

interface Options {
  files: Pick<EnvironmentFiles, 'list' | 'readText' | 'readBytes'>
  /** `userData/extensions`. */
  userFolder: AbsolutePath
  appVersion: string
  /** Die IDs der Kern-Erweiterungen. */
  reserved: readonly string[]
}

export interface UserExtensions {
  /** Liest beide Orte neu, ohne `environment` nur die Nutzerdaten. Code läuft dafür nicht. */
  list(environment?: AbsolutePath): Promise<UserExtension[]>
  /** Die Antwort des Schemas `minimap-extension:`. */
  respond(url: string): Promise<SchemeResponse>
  /** Die Haupt-Teile der bereiten Erweiterungen, für den Erweiterungs-Host-Prozess (erweiterungen/12). */
  mainEntries(): readonly { readonly id: string; readonly folder: AbsolutePath; readonly entry: string }[]
}

export function createUserExtensions({ files, userFolder, appVersion, reserved }: Options): UserExtensions {
  /** Die bereiten Erweiterungen der letzten Lesung, je `id`: nur aus den Nutzerdaten. */
  let ready = new Map<string, UserExtension>()

  async function scan(root: AbsolutePath, folder: EntryPath, place: ExtensionPlace) {
    const listed = await files.list(root, folder)
    if ('reason' in listed) return []
    const folders = listed.filter(({ kind }) => kind === 'folder').toSorted((a, b) => a.name.localeCompare(b.name))
    return Promise.all(
      folders.map(async ({ name }) => {
        const entry = childEntry(folder, name, 'extension.json')
        const read = entry && (await files.readText(root, entry, { maxBytes: MANIFEST_BYTES }))
        return { place, folder: name, json: read && 'text' in read ? parsedJson(read.text) : undefined }
      })
    )
  }

  async function serve(id: string, entry: string): Promise<SchemeResponse> {
    const path = ready.has(id) ? childEntry(ROOT_ENTRY, id, ...entry.split('/')) : undefined
    const read = path && (await files.readBytes(userFolder, path, FILE_BYTES))
    if (!read || 'reason' in read) return missing
    const type = TYPES[entry.split('.').at(-1) ?? ''] ?? 'application/octet-stream'
    const body =
      type === 'text/javascript'
        ? new TextEncoder().encode(hostedImports(new TextDecoder().decode(read.data)))
        : read.data
    return { status: 200, headers: headersOf(type), body }
  }

  return {
    async list(environment) {
      const found = [
        ...(await scan(userFolder, ROOT_ENTRY, 'user')),
        ...(environment ? await scan(environment, IN_FOLDER, 'folder') : [])
      ]
      const resolved = resolveExtensions(found, { reserved: [...reserved, SHARED_HOST], appVersion })
      ready = new Map(
        resolved.filter(({ place, state }) => place === 'user' && state.kind === 'ready').map((one) => [one.id, one])
      )
      return resolved
    },
    async respond(url) {
      const target = targetOf(url)
      if (!target) return missing
      if (target.kind === 'shared')
        return {
          status: 200,
          headers: headersOf('text/javascript'),
          body: new TextEncoder().encode(sharedModuleSource(target.name))
        }
      return serve(target.id, target.entry)
    },
    mainEntries: () =>
      [...ready.values()].flatMap(({ id, manifest }) =>
        manifest?.main ? [{ id, folder: userFolder, entry: `${id}/${manifest.main}` }] : []
      )
  }
}

/** Ein Bündel lädt als Modul aus einem fremden Ursprung (`app://minimap`, beim Entwickeln der Dev-Server): mit CORS. */
const headersOf = (type: string) => ({
  'Content-Type': type,
  'Access-Control-Allow-Origin': '*',
  'Cache-Control': 'no-cache'
})
