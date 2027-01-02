/** Prüft die Release-Kennung im gebauten Archiv und den Feed daneben (updates/02). */
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import * as v from 'valibot'
import { parse } from 'yaml'

// Denselben Archivleser nehmen, mit dem electron-builder das Paket gebaut hat.
const require = createRequire(import.meta.url)
const fromBuilder = createRequire(require.resolve('electron-builder'))
const fromLibrary = createRequire(fromBuilder.resolve('app-builder-lib'))
const { extractFile, uncache } = fromLibrary('@electron/asar')
const feed = v.object({
  provider: v.literal('github'),
  owner: v.literal('MichaelKayos'),
  repo: v.literal('Minimap'),
  host: v.optional(v.literal('github.com')),
  protocol: v.optional(v.literal('https'))
})

function markerProblem(archive, release) {
  try {
    const metadata = JSON.parse(extractFile(archive, 'package.json').toString('utf8'))
    if (!v.is(v.record(v.string(), v.unknown()), metadata)) return 'Ungültige package.json in app.asar'
    if (release && metadata.minimapRelease !== 'github')
      return 'In app.asar/package.json fehlt minimapRelease mit dem Wert github'
    if (!release && Object.hasOwn(metadata, 'minimapRelease')) return 'Lokales Paket enthält die Kennung minimapRelease'
  } catch {
    return 'app.asar/package.json fehlt oder ist nicht lesbar'
  } finally {
    uncache(archive)
  }
}

function feedProblem(file, release) {
  if (!release) return existsSync(file) ? 'Lokales Paket enthält app-update.yml' : undefined
  try {
    if (!v.is(feed, parse(readFileSync(file, 'utf8'))))
      return 'app-update.yml verweist nicht auf GitHub MichaelKayos/Minimap'
  } catch {
    return 'app-update.yml fehlt oder ist nicht lesbar'
  }
}

/** Der Auftrag des Paketbaus bestimmt die Erwartung unabhängig vom Inhalt des Pakets. */
export function updateFeedProblems(resources, release = process.env.MINIMAP_RELEASE_BUILD === 'github') {
  const marker = markerProblem(join(resources, 'app.asar'), release)
  const config = feedProblem(join(resources, 'app-update.yml'), release)
  return [marker, config].filter((problem) => problem !== undefined)
}
