// Die Grenze des App-Rahmens (oberflaechen-architektur/17): baut aus `.fallowrc.frame.jsonc` (Ordner), der Liste
// `scripts/quality/app-frame/classes.json` (einzelne Dateien) und den Ausgangslisten daneben die Zonen für fallow und
// vergleicht die gefundenen Importe des Rahmens in Bereiche mit den Ausgangslisten. `scripts/quality/quality.mjs` wendet
// das auf den Bericht von fallow an, `tests/lint/rahmen-liste.test.ts` auf den eigenen Importgraph. Dazu die Gegenrichtung
// (oberflaechen-architektur/18): die Listen der Dateien außerhalb des Rahmens, die einen Rahmen-Store importieren, geprüft
// in `tests/lint/importeure-der-rahmen-stores.test.ts`.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path/posix'

const CONFIG = '.fallowrc.frame.jsonc'
const CLASSES = 'scripts/quality/app-frame/classes.json'
const LISTS = 'scripts/quality/app-frame/imports'
const STORE_LISTS = 'scripts/quality/app-frame/store-importers'
const ARROW = ' → '

/**
 * Ob ein neuer Importeur eines Rahmen-Stores den Test scheitern lässt. In Stufe 0 des Plans meldet er ihn nur; scharf
 * stellt ihn oberflaechen-architektur/25, sobald es die schmale API des Rahmens gibt.
 */
const STORE_IMPORTERS_ENFORCED = false

/** Die Listen eines Ordners: Name der Datei ohne Endung → ihre Zeilen. */
function readLists(folder) {
  return new Map(
    readdirSync(folder)
      .filter((name) => name.endsWith('.txt'))
      .map((name) => [
        name.slice(0, -'.txt'.length),
        readFileSync(join(folder, name), 'utf8')
          .split(/\r?\n/)
          .filter((line) => line !== '')
      ])
  )
}

/**
 * Die Ausgangslisten je Zielbereich: Name der Datei ohne Endung → ihre Zeilen. `<von> → <nach>` ist ein Import des Rahmens
 * in den Bereich, eine Zeile ohne Pfeil eine Fachdatei des Bereichs, die noch im Ordner des Rahmens liegt.
 */
export const readFrameLists = () => readLists(LISTS)

/**
 * Die Importeure der Rahmen-Stores je Bereich der importierenden Datei (A17): Name der Datei ohne Endung → ihre Zeilen
 * `<von> → <store>`.
 */
export const readStoreImporterLists = () => readLists(STORE_LISTS)

/** Die Fachdateien im Ordner des Rahmens, die die Ausgangslisten nennen. */
export const areaFilesOf = (lists) => [...lists.values()].flat().filter((line) => !line.includes(ARROW))

const readConfig = () => JSON.parse(readFileSync(CONFIG, 'utf8').replace(/^\s*\/\/.*$/gm, ''))

/** Die Zonen aus `.fallowrc.frame.jsonc`, ergänzt um die einzelnen Dateien aus `classes` und `areaFiles`. */
export function frameZones(classes, areaFiles) {
  const files = {
    'frame-area-files': areaFiles,
    frame: classes.frame,
    neutral: [...classes.common, ...classes.neutralShared.map((entry) => entry.replace(/\/$/, '/**'))]
  }
  return readConfig().boundaries.zones.map(({ name, patterns }) => ({
    name,
    patterns: [...patterns, ...(files[name] ?? [])]
  }))
}

/** Wo die erzeugte Konfiguration liegt: im Ordner von fallow, den Git nicht sieht. */
export const FRAME_CONFIG = '.fallow/app-frame.json'

/** Die vollständige Konfiguration für fallow als Text, bestimmt für `FRAME_CONFIG`. */
export function frameConfig() {
  const { boundaries, extends: parents, rules } = readConfig()
  const classes = JSON.parse(readFileSync(CLASSES, 'utf8'))
  return JSON.stringify({
    // fallow nimmt hier nur Pfade relativ zur Konfiguration.
    extends: parents.map((parent) => join('..', parent)),
    rules,
    boundaries: { ...boundaries, zones: frameZones(classes, areaFilesOf(readFrameLists())) }
  })
}

/** `added` sind Importe ohne Zeile, `orphaned` Zeilen ohne Import, mit der Datei in `folder`, in der sie stehen. */
function compareImports(found, lists, folder) {
  const now = new Set(found)
  const entries = [...lists].flatMap(([area, lines]) =>
    lines.filter((line) => line.includes(ARROW)).map((line) => ({ file: `${folder}/${area}.txt`, line }))
  )
  const listed = new Set(entries.map(({ line }) => line))
  return {
    added: [...now].filter((line) => !listed.has(line)).sort(),
    orphaned: entries.filter(({ line }) => !now.has(line)),
    counts: `${now.size}, auf den Ausgangslisten: ${entries.length}.`
  }
}

/** Die Zeilen der Meldung: Importe ohne Zeile unter `heading`, dann Zeilen ohne Import mit ihrer Datei. */
const report = (heading, { added, orphaned }) => [
  ...(added.length > 0 ? [heading, ...added.map((line) => `  ${line}`)] : []),
  ...(orphaned.length > 0
    ? [
        `Diesen Import gibt es nicht mehr, die Zeile streichen (${orphaned.length}); ist die Datei umgezogen, stattdessen ihren Pfad in der Zeile ändern:`,
        ...orphaned.map(({ file, line }) => `  ${file}: ${line}`)
      ]
    : [])
]

/**
 * Vergleicht die gefundenen Importe (`<von> → <nach>`) mit den Ausgangslisten: `added` sind Importe ohne Zeile, `orphaned`
 * Zeilen ohne Import, mit der Datei, in der sie stehen. `message` nennt beides auf Deutsch, `exit` ist dann 1.
 */
export function judgeFrameImports(found, lists) {
  const result = compareImports(found, lists, LISTS)
  const { added, orphaned, counts } = result
  const heading = `Neuer Import des App-Rahmens in einen Bereich (${added.length}); der Rahmen kennt keinen Bereich (docs/architecture.md, „Rahmen, gemeinsam, Bereich“):`
  const message = [...report(heading, result), `Importe des App-Rahmens in Bereiche: ${counts}`].join('\n')
  return { exit: added.length + orphaned.length > 0 ? 1 : 0, added, orphaned, message }
}

/**
 * Wie `judgeFrameImports` für die Importe von außerhalb des Rahmens in seine Stores (`<von> → <store>`). Eine Zeile ohne
 * Import ergibt `exit` 1; ein Import ohne Zeile steht in `message`, zählt für `exit` aber nur mit `enforced`.
 */
export function judgeStoreImporters(found, lists, enforced = STORE_IMPORTERS_ENFORCED) {
  const result = compareImports(found, lists, STORE_LISTS)
  const { added, orphaned, counts } = result
  const heading = `Neuer Import eines Rahmen-Stores von außerhalb des Rahmens (${added.length})${enforced ? '' : ', nur gemeldet'}; die Listen sollen schrumpfen (docs/architecture.md, „Rahmen, gemeinsam, Bereich“):`
  const message = [...report(heading, result), `Importe von Rahmen-Stores außerhalb des Rahmens: ${counts}`].join('\n')
  return { exit: orphaned.length > 0 || (enforced && added.length > 0) ? 1 : 0, added, orphaned, message }
}
