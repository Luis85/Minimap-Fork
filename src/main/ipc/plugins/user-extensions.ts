/**
 * Der Lader der Nutzer-Erweiterungen im Hauptprozess (erweiterungen/10, Q16, Architektur §7): findet je Ort die
 * Ordner mit `extension.json` (Nutzerdaten `userData/extensions/<id>/`, im Ordner `.minimap/extensions/<id>/`), liest
 * die Manifeste und entscheidet mit `resolveExtensions` über Vorrang, reservierte IDs und `minAppVersion`. Code der
 * Erweiterungen läuft hier nicht (Q17).
 *
 * Aus einem Ordner startet eine Erweiterung erst, wenn ihm vertraut wird, gebunden an den Hash über ihren Inhalt
 * (erweiterungen/11, Q7, `./extension-trust.ts`): Sonst steht sie als „nicht vertraut“, mit „neu“ oder „geändert“,
 * wenn dem Ordner schon vertraut wurde. Eine vertraute bekommt die Kennung ihrer Umgebung (`scope`) für ihre Adressen.
 *
 * Das Protokoll `minimap-extension:` (`respond`) liefert Dateien nur von Erweiterungen, die bereit sind, aus der
 * letzten Lesung: aus den Nutzerdaten (`<id>`) und aus vertrauten Ordnern (`<id>.<scope>`), dort nur Dateien, deren
 * Bytes noch den Hash der Lesung haben. In Bündeln biegt es die Importe von `vue`, `pinia` und
 * `@minimap/extension-api` auf die Module des Hosts um (Q14).
 *
 * Den Haupt-Teil (`main` im Manifest) startet erst der Erweiterungs-Host-Prozess (erweiterungen/12); `mainEntries`
 * nennt ihm, was bereit ist.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../../shared/brands'
import { resolveExtensions, type ExtensionPlace, type UserExtension } from '../../../shared/extension-api/discover'
import { hostedImports, SHARED_HOST, sharedModuleSource, targetOf } from '../../../shared/extension-api/hosting'
import { trustState, type TrustedHashes } from '../../../shared/extension-api/trust'
import { parsedJson } from '../../../shared/workflow/repo-config'
import type { AppData } from '../../ports/app-data'
import type { SchemeResponse } from '../../ports/app-shell'
import type { EnvironmentFiles } from '../../ports/environment-files'
import { createExtensionTrust, digestOf, FILE_BYTES, type ExtensionContent, type SaveResult } from './extension-trust'

/** So groß darf ein Manifest sein. */
const MANIFEST_BYTES = 256_000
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
  /** Wo das Vertrauen je Ordner steht (erweiterungen/11). */
  data: Pick<AppData, 'read' | 'setKey'>
}

export interface UserExtensions {
  /** Liest beide Orte neu, ohne `environment` nur die Nutzerdaten. Code läuft dafür nicht. */
  list(environment?: AbsolutePath): Promise<UserExtension[]>
  /** Die Antwort des Schemas `minimap-extension:`. */
  respond(url: string): Promise<SchemeResponse>
  /** Vertraut dem Ordner `environment` mit den bestätigten Hashes der Liste (erweiterungen/11). */
  trust(environment: AbsolutePath, confirmed: TrustedHashes): SaveResult
  /** Nimmt das Vertrauen für den Ordner zurück; seine Dateien liefert das Protokoll sofort nicht mehr. */
  revokeTrust(environment: AbsolutePath): SaveResult
  /** Die Haupt-Teile der bereiten Erweiterungen aus den Nutzerdaten, für den Erweiterungs-Host-Prozess (erweiterungen/12). */
  mainEntries(): readonly { readonly id: string; readonly folder: AbsolutePath; readonly entry: string }[]
}

export function createUserExtensions({ files, userFolder, appVersion, reserved, data }: Options): UserExtensions {
  const trust = createExtensionTrust({ files, data })
  /** Die bereiten Erweiterungen der letzten Lesung aus den Nutzerdaten, je `id`. */
  let ready = new Map<string, UserExtension>()
  /** Je Umgebung ihre Kennung in den Adressen, vergeben beim ersten Lesen. */
  const scopes = new Map<AbsolutePath, string>()
  /** Je Kennung die Umgebung, ihre vertrauten Erweiterungen der letzten Lesung und alle Erweiterungen dort. */
  const folders = new Map<
    string,
    { root: AbsolutePath; ready: ReadonlyMap<string, ExtensionContent>; present: readonly string[] }
  >()

  const scopeOf = (environment: AbsolutePath): string => {
    const known = scopes.get(environment) ?? `f${scopes.size + 1}`
    scopes.set(environment, known)
    return known
  }

  /** Die Erweiterungen des Ordners nach dem Vertrauen: bereit nur mit vertrautem Hash (Q7). */
  async function withTrust(environment: AbsolutePath, resolved: readonly UserExtension[]): Promise<UserExtension[]> {
    const trusted = trust.trusted(environment)
    const scope = scopeOf(environment)
    const served = new Map<string, ExtensionContent>()
    const listed = await Promise.all(
      resolved.map(async (one): Promise<UserExtension> => {
        if (one.place !== 'folder' || one.state.kind !== 'untrusted') return one
        const folder = childEntry(IN_FOLDER, one.id)
        const content = folder && (await trust.contentOf(environment, folder))
        if (!content) return { ...one, state: { kind: 'failed', reason: 'load-failed' } }
        const state = trustState(one.id, content.hash, trusted)
        if (state.kind === 'ready') served.set(one.id, content)
        return { ...one, state, hash: content.hash, ...(state.kind === 'ready' && { scope }) }
      })
    )
    const present = listed.filter(({ place }) => place === 'folder').map(({ id }) => id)
    folders.set(scope, { root: environment, ready: served, present })
    return listed
  }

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

  /** Eine Datei aus einem vertrauten Ordner: nur, wenn ihre Bytes noch den Hash der Lesung haben. */
  async function readTrusted(scope: string, id: string, entry: string) {
    const folder = folders.get(scope)
    const digest = folder?.ready.get(id)?.digests.get(entry)
    const path = digest && childEntry(IN_FOLDER, id, ...entry.split('/'))
    const read = folder && path && (await files.readBytes(folder.root, path, FILE_BYTES))
    return read && !('reason' in read) && (await digestOf(read.data)) === digest ? read : undefined
  }

  async function readOwn(id: string, entry: string) {
    const path = ready.has(id) ? childEntry(ROOT_ENTRY, id, ...entry.split('/')) : undefined
    const read = path && (await files.readBytes(userFolder, path, FILE_BYTES))
    return read && !('reason' in read) ? read : undefined
  }

  async function serve(id: string, entry: string, scope: string | undefined): Promise<SchemeResponse> {
    const read = scope ? await readTrusted(scope, id, entry) : await readOwn(id, entry)
    if (!read) return missing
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
      return environment ? withTrust(environment, resolved) : resolved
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
      return serve(target.id, target.entry, target.scope)
    },
    trust: (environment, confirmed) =>
      trust.trust(environment, confirmed, folders.get(scopeOf(environment))?.present ?? []),
    revokeTrust(environment) {
      folders.delete(scopeOf(environment))
      return trust.revoke(environment)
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
