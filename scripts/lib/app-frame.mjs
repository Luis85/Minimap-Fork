// Die Grenze des App-Rahmens (oberflaechen-architektur/17): baut aus `.fallowrc.frame.jsonc` (Ordner), der Liste
// `scripts/quality/app-frame/classes.json` (einzelne Dateien) und den Ausgangslisten daneben die Zonen für fallow und
// vergleicht die gefundenen Importe des Rahmens in Bereiche mit den Ausgangslisten. `scripts/quality/quality.mjs` wendet
// das auf den Bericht von fallow an, `tests/lint/rahmen-liste.test.ts` auf den eigenen Importgraph. Dazu die Gegenrichtung
// (oberflaechen-architektur/18): die Listen der Dateien außerhalb des Rahmens, die einen Rahmen-Store importieren, geprüft
// in `tests/lint/importeure-der-rahmen-stores.test.ts`. Jede Liste nennt in ihrer ersten Zeile selbst, wie viele Einträge
// folgen (`Zeilen: <n>`), damit Umzüge verschiedener Bereiche nie dieselbe Datei ändern; `miscounted` prüft das für beide
// Ordner.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path/posix'
import { readBoundaryReport } from './app-frame-report.mjs'

const CONFIG = '.fallowrc.frame.jsonc'
const CLASSES = 'scripts/quality/app-frame/classes.json'
const LISTS = 'scripts/quality/app-frame/imports'
const STORE_LISTS = 'scripts/quality/app-frame/store-importers'
const ARROW = ' → '
const COUNT = /^Zeilen: (\d+)$/

/**
 * Ob ein neuer Importeur eines Rahmen-Stores den Test scheitern lässt. In Stufe 0 des Plans meldet er ihn nur; scharf
 * stellt ihn oberflaechen-architektur/25, sobald es die schmale API des Rahmens gibt.
 */
const STORE_IMPORTERS_ENFORCED = false

/**
 * Eine Liste aus ihrem Text: `count` ist die Zahl aus der ersten Zeile (`Zeilen: <n>`), `lines` sind die Einträge danach.
 * Ohne lesbare Zahl ist `count` null; ein Eintrag in der ersten Zeile zählt dann trotzdem zu `lines`.
 */
export function parseList(text) {
  const [first = '', ...rest] = text.split(/\r?\n/).filter((line) => line !== '')
  const count = COUNT.exec(first)
  return { count: count ? Number(count[1]) : null, lines: first.startsWith('src/') ? [first, ...rest] : rest }
}

/** Die Listen eines Ordners: Name der Datei ohne Endung → ihre Zahl und ihre Einträge. */
function readLists(folder) {
  return new Map(
    readdirSync(folder)
      .filter((name) => name.endsWith('.txt'))
      .map((name) => [name.slice(0, -'.txt'.length), parseList(readFileSync(join(folder, name), 'utf8'))])
  )
}

/**
 * Die Ausgangslisten je Zielbereich: Name der Datei ohne Endung → ihre Zahl und ihre Einträge. `<von> → <nach>` ist ein
 * Import des Rahmens in den Bereich, eine Zeile ohne Pfeil eine Fachdatei des Bereichs, die noch im Ordner des Rahmens liegt.
 */
export const readFrameLists = () => readLists(LISTS)

/**
 * Die Importeure der Rahmen-Stores je Bereich der importierenden Datei (A17): Name der Datei ohne Endung → ihre Zahl und
 * ihre Einträge `<von> → <store>`.
 */
export const readStoreImporterLists = () => readLists(STORE_LISTS)

/** Die Fachdateien im Ordner des Rahmens, die die Ausgangslisten nennen. */
export const areaFilesOf = (lists) =>
  [...lists.values()].flatMap(({ lines }) => lines).filter((line) => !line.includes(ARROW))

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

/** Was an der Zahl einer Liste zu tun ist; null, wenn sie stimmt. Eine Liste ohne Einträge gibt es nicht. */
function countAdvice({ count, lines }) {
  const now = lines.length
  if (now === 0) return 'Die Liste ist leer: die Datei löschen.'
  if (count === null) return `Die Zahl fehlt oder ist unlesbar: „Zeilen: ${now}“ als erste Zeile schreiben.`
  if (now > count)
    return `${now} statt ${count} Zeilen. Die Listen werden nur kürzer: die neue Zeile streichen und ihren Import lösen, nicht die Zahl erhöhen.`
  if (now < count)
    return `${now} statt ${count} Zeilen, also gestrichen: die Zahl in der ersten Zeile auf ${now} senken.`
  return null
}

/** Die Listen in `folder`, deren Zahl fehlt oder nicht zu ihren Zeilen passt, als `<Datei>: <was zu tun ist>`. */
const miscounted = (lists, folder) =>
  [...lists].flatMap(([area, list]) => {
    const advice = countAdvice(list)
    return advice ? [`${folder}/${area}.txt: ${advice}`] : []
  })

/**
 * `added` sind Importe ohne Zeile, `orphaned` Zeilen ohne Import, mit der Datei in `folder`, in der sie stehen, `miscounts`
 * die Listen mit falscher Zahl.
 */
function compareImports(found, lists, folder) {
  const now = new Set(found)
  const entries = [...lists].flatMap(([area, { lines }]) =>
    lines.filter((line) => line.includes(ARROW)).map((line) => ({ file: `${folder}/${area}.txt`, line }))
  )
  const listed = new Set(entries.map(({ line }) => line))
  return {
    added: [...now].filter((line) => !listed.has(line)).sort(),
    orphaned: entries.filter(({ line }) => !now.has(line)),
    miscounts: miscounted(lists, folder),
    counts: `${now.size}, auf den Ausgangslisten: ${entries.length}.`
  }
}

/** Die Zeilen der Meldung: Importe ohne Zeile unter `heading`, Zeilen ohne Import mit ihrer Datei, Listen mit falscher Zahl. */
const report = (heading, { added, orphaned, miscounts }) => [
  ...(added.length > 0 ? [heading, ...added.map((line) => `  ${line}`)] : []),
  ...(orphaned.length > 0
    ? [
        `Diesen Import gibt es nicht mehr, die Zeile streichen (${orphaned.length}) und die Zahl in der ersten Zeile senken; ist die Datei umgezogen, stattdessen ihren Pfad in der Zeile ändern:`,
        ...orphaned.map(({ file, line }) => `  ${file}: ${line}`)
      ]
    : []),
  ...(miscounts.length > 0
    ? [
        `Die Zahl in der ersten Zeile passt nicht zur Liste (${miscounts.length}):`,
        ...miscounts.map((line) => `  ${line}`)
      ]
    : [])
]

/**
 * Vergleicht die gefundenen Importe (`<von> → <nach>`) mit den Ausgangslisten: `added` sind Importe ohne Zeile, `orphaned`
 * Zeilen ohne Import, mit der Datei, in der sie stehen, `miscounts` die Listen, deren Zahl nicht stimmt. `message` nennt
 * alles auf Deutsch, `exit` ist dann 1.
 */
export function judgeFrameImports(found, lists) {
  const result = compareImports(found, lists, LISTS)
  const { added, orphaned, miscounts, counts } = result
  const heading = `Neuer Import des App-Rahmens in einen Bereich (${added.length}); der Rahmen kennt keinen Bereich (docs/architecture.md, „Rahmen, gemeinsam, Bereich“):`
  const message = [...report(heading, result), `Importe des App-Rahmens in Bereiche: ${counts}`].join('\n')
  const wrong = added.length + orphaned.length + miscounts.length
  return { exit: wrong > 0 ? 1 : 0, added, orphaned, miscounts, message }
}

/**
 * Urteil über den Lauf von `fallow architecture --boundaries --format json` mit `FRAME_CONFIG`. Ein gescheiterter Lauf oder
 * ein unlesbarer Bericht ergibt `exit` 2, sonst gilt `judgeFrameImports` für die gemeldeten Importe.
 */
export function judgeFrameRun({ status, stdout }, lists) {
  if (status !== 0 && status !== 1) {
    return { exit: 2, message: `fallow architecture ist gescheitert (Exit ${status ?? 'keiner'}): ${stdout}` }
  }
  const { found, message } = readBoundaryReport(stdout)
  return found ? judgeFrameImports(found, lists) : { exit: 2, message }
}

/**
 * Wie `judgeFrameImports` für die Importe von außerhalb des Rahmens in seine Stores (`<von> → <store>`). Eine Zeile ohne
 * Import und eine falsche Zahl ergeben `exit` 1; ein Import ohne Zeile steht in `message`, zählt für `exit` aber nur mit `enforced`.
 */
export function judgeStoreImporters(found, lists, enforced = STORE_IMPORTERS_ENFORCED) {
  const result = compareImports(found, lists, STORE_LISTS)
  const { added, orphaned, miscounts, counts } = result
  const heading = `Neuer Import eines Rahmen-Stores von außerhalb des Rahmens (${added.length})${enforced ? '' : ', nur gemeldet'}; die Listen sollen schrumpfen (docs/architecture.md, „Rahmen, gemeinsam, Bereich“):`
  const message = [...report(heading, result), `Importe von Rahmen-Stores außerhalb des Rahmens: ${counts}`].join('\n')
  const wrong = orphaned.length + miscounts.length + (enforced ? added.length : 0)
  return { exit: wrong > 0 ? 1 : 0, added, orphaned, miscounts, message }
}
