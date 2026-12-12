/**
 * Bildadressen gehören dem Fenster-Bereich, der sie ausgestellt hat (technik/87).
 * Wie bei der HTML-Vorschau bekommt das Schema nur die Adresse. Sie enthält
 * weder einen Pfad noch einen Ordner, nur 32 zufällige Bytes. Gemerkt wird das
 * Ziel, die Bilddaten liest erst der Abruf über den Datei-Port.
 */
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import { PREVIEW_IMAGE_BYTES, previewClassOf } from '../../shared/explorer'
import { MAX_TICKET_IMAGE_BYTES } from '../../shared/workflow/model'
import { imageTypeOfPath, sniffImageType } from '../../shared/workflow/images'
import type { SchemeResponse } from '../ports/app-shell'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Page } from '../ports/page'
import type { WindowRegistry } from '../ports/window-registry'
import { WindowPart, type ScopeOf } from './window-scope'

export const IMAGE_SCHEME = 'minimap-image'
/** Grenzen auch für eine Seite, die ihre Adressen nie zurückgibt. */
const MAX_PER_WINDOW = 4096
const missing: SchemeResponse = { status: 404 }

interface ImageTarget {
  root: AbsolutePath
  entry: EntryPath
  /** Nur Ticketbilder: Welcher Ordner enthält die jetzt geltende Fassung? */
  ticketRoot?: () => Promise<AbsolutePath>
}

interface ImageParts {
  files: EnvironmentFiles
  registry: Pick<WindowRegistry, 'environmentOf'>
  scopeOf: ScopeOf
  rootsOf(environment: string): readonly string[]
}

function imageUrl(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  const id = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return IMAGE_SCHEME + '://' + id + '/'
}

function isSvg(bytes: Uint8Array): boolean {
  const encoding = bytes[0] === 255 ? 'utf-16le' : bytes[0] === 254 ? 'utf-16be' : 'utf-8'
  let start = new TextDecoder(encoding).decode(bytes.subarray(0, 64 * 1024)).trimStart()
  // Nur den Vorspann überspringen, kein eingebettetes SVG in einer HTML-Datei.
  for (;;) {
    const prefix = /^(?:<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE\s+svg[^>]*>)/.exec(start)
    if (!prefix) return /^<svg(?:\s|\/?>)/.test(start)
    start = start.slice(prefix[0].length).trimStart()
  }
}

async function readImage(files: EnvironmentFiles, { root, entry, ticketRoot }: ImageTarget): Promise<SchemeResponse> {
  const type = previewClassOf(entry)
  if (type.kind !== 'image' || (ticketRoot && !imageTypeOfPath(entry))) return missing
  const read = await files.readBytes(root, entry, ticketRoot ? MAX_TICKET_IMAGE_BYTES : PREVIEW_IMAGE_BYTES)
  if ('reason' in read) return missing
  const mimeType = type.mimeType === 'image/svg+xml' && isSvg(read.data) ? type.mimeType : sniffImageType(read.data)
  if (!mimeType) return missing
  return {
    status: 200,
    body: read.data,
    headers: {
      'Content-Type': mimeType,
      'Content-Security-Policy':
        "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store'
    }
  }
}

/** Bei einem Wechsel während der Prüfung oder des Lesens erlischt die Adresse. */
async function allowed(target: ImageTarget, valid: () => boolean): Promise<boolean> {
  if (!valid()) return false
  if (!target.ticketRoot) return true
  return (await target.ticketRoot()) === target.root && valid()
}

export function createImageResources({ files, registry, scopeOf, rootsOf }: ImageParts) {
  const readers = new Map<string, () => Promise<SchemeResponse>>()
  const windows = new WindowPart<ReturnType<typeof createOwner>>()

  function createOwner() {
    const urls = new Set<string>()
    function revoke(url: string): void {
      if (urls.delete(url)) readers.delete(url)
    }
    return { urls, revoke, dispose: () => urls.forEach(revoke) }
  }

  return {
    forPage(page: Page) {
      const scope = scopeOf(page)
      const { urls, revoke } = windows.of(scope, createOwner)
      const environment = registry.environmentOf(page)?.path
      function issue(target: ImageTarget): string | undefined {
        const current = () =>
          scope.alive &&
          !page.isDestroyed() &&
          environment !== undefined &&
          registry.environmentOf(page)?.path === environment &&
          (target.root === environment || rootsOf(environment).includes(target.root))
        if (!current() || urls.size >= MAX_PER_WINDOW) return undefined
        const url = imageUrl()
        urls.add(url)
        readers.set(url, async () => {
          const valid = () => urls.has(url) && current()
          if (await allowed(target, valid)) {
            const response = await readImage(files, target)
            if (await allowed(target, valid)) return response
          }
          revoke(url)
          return missing
        })
        return url
      }
      return { issue, revoke }
    },
    respond: async (url: string): Promise<SchemeResponse> => readers.get(url)?.() ?? missing
  }
}

export type ImageResources = ReturnType<typeof createImageResources>
export type ImageOwner = ReturnType<ImageResources['forPage']>
