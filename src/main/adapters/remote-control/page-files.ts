/**
 * Die gebaute Handyseite (`out/phone`, vite.config.phone.ts). Der Server liefert nur, was beim Start in diesem Ordner
 * liegt, als feste Liste von Adressen: Aus einer Anfrage entsteht nie ein Pfad.
 */
import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import type { Language } from '../../../shared/i18n'

const kinds: Record<string, string> = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp'
}

interface PageFile {
  data: string | Buffer
  kind: string
}
export type PageFiles = ReadonlyMap<string, PageFile>

/** Liest `index.html` und die Dateien unter `assets/`. Nichts, wenn die Seite oder ihr Skript fehlt. */
export async function pageFiles(folder: string): Promise<PageFiles | undefined> {
  const files = new Map<string, PageFile>()
  const html = await readFile(join(folder, 'index.html'), 'utf8').catch(() => undefined)
  if (html === undefined) return
  files.set('/', { data: html, kind: 'text/html' })
  for (const name of await readdir(join(folder, 'assets')).catch(() => [])) {
    const kind = kinds[extname(name)]
    if (kind) files.set('/assets/' + name, { data: await readFile(join(folder, 'assets', name)), kind })
  }
  return [...files.values()].some(({ kind }) => kind === 'text/javascript') ? files : undefined
}

/** Die Fassung der gebauten Seite: gleich, solange sich keine ihrer Dateien ändert (remote-control/123). */
export function pageVersion(files: PageFiles): string {
  const hash = createHash('sha256')
  for (const [path, { data }] of [...files].sort(([a], [b]) => (a < b ? -1 : 1))) hash.update(path + '\0').update(data)
  return hash.digest('hex').slice(0, 16)
}

/**
 * Setzt Sprache, Kennung der Freigabe und Fassung in den Kopf der Seite. Was sie dort sonst trägt, bleibt, etwa ihr
 * Thema. Unter der Kennung merkt sich das Handy seinen Zugang; an der Fassung erkennt eine offene Seite, dass der Rechner
 * inzwischen eine neuere hat.
 */
export function personalized({ data }: PageFile, language: Language, scope: string, version: string): string {
  return String(data).replace(
    /<html([^>]*)>/,
    (_tag, own: string) =>
      `<html${own.replaceAll(/ (?:lang|data-scope)="[^"]*"/g, '')} lang="${language}" data-scope="${scope}" data-version="${version}">`
  )
}
