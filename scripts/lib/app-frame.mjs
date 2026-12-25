// Die Grenze des App-Rahmens (oberflaechen-architektur/17): baut aus `.fallowrc.frame.jsonc` (Ordner), der Liste
// `scripts/quality/app-frame/classes.json` (einzelne Dateien) und den Ausgangslisten daneben die Zonen für fallow und
// vergleicht die gefundenen Importe des Rahmens in Bereiche mit den Ausgangslisten. `scripts/quality/quality.mjs` wendet
// das auf den Bericht von fallow an, `tests/lint/rahmen-liste.test.ts` auf den eigenen Importgraph.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path/posix'

const CONFIG = '.fallowrc.frame.jsonc'
const CLASSES = 'scripts/quality/app-frame/classes.json'
const LISTS = 'scripts/quality/app-frame/imports'
const ARROW = ' → '

/**
 * Die Ausgangslisten je Zielbereich: Name der Datei ohne Endung → ihre Zeilen. `<von> → <nach>` ist ein Import des Rahmens
 * in den Bereich, eine Zeile ohne Pfeil eine Fachdatei des Bereichs, die noch im Ordner des Rahmens liegt.
 */
export function readFrameLists() {
  return new Map(
    readdirSync(LISTS)
      .filter((name) => name.endsWith('.txt'))
      .map((name) => [
        name.slice(0, -'.txt'.length),
        readFileSync(join(LISTS, name), 'utf8')
          .split(/\r?\n/)
          .filter((line) => line !== '')
      ])
  )
}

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

/**
 * Vergleicht die gefundenen Importe (`<von> → <nach>`) mit den Ausgangslisten: `added` sind Importe ohne Zeile, `orphaned`
 * Zeilen ohne Import, mit der Datei, in der sie stehen. `message` nennt beides auf Deutsch, `exit` ist dann 1.
 */
export function judgeFrameImports(found, lists) {
  const now = new Set(found)
  const entries = [...lists].flatMap(([area, lines]) =>
    lines.filter((line) => line.includes(ARROW)).map((line) => ({ file: `${LISTS}/${area}.txt`, line }))
  )
  const listed = new Set(entries.map(({ line }) => line))
  const added = [...now].filter((line) => !listed.has(line)).sort()
  const orphaned = entries.filter(({ line }) => !now.has(line))
  const message = [
    ...(added.length > 0
      ? [
          `Neuer Import des App-Rahmens in einen Bereich (${added.length}); der Rahmen kennt keinen Bereich (docs/architecture.md, „Rahmen, gemeinsam, Bereich“):`,
          ...added.map((line) => `  ${line}`)
        ]
      : []),
    ...(orphaned.length > 0
      ? [
          `Diesen Import gibt es nicht mehr, die Zeile streichen (${orphaned.length}):`,
          ...orphaned.map(({ file, line }) => `  ${file}: ${line}`)
        ]
      : []),
    `Importe des App-Rahmens in Bereiche: ${now.size}, auf den Ausgangslisten: ${entries.length}.`
  ].join('\n')
  return { exit: added.length + orphaned.length > 0 ? 1 : 0, added, orphaned, message }
}
