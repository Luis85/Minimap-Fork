/**
 * Liest die Schnappschüsse der Laufdateien aus Git, nur lesend und ohne Netz: ein `git log` je Datei, alle Inhalte
 * gebündelt mit `git cat-file --batch`. Was ein Commit auf einem fremden Branch enthält, ist hier nur Text.
 */
import { execFileSync } from 'node:child_process'
import { safePath, safeRef } from './git.ts'
import type { HistoryReader, Snapshot } from './verlauf.ts'

/** So viele Inhalte je Prozess; mehr auf einmal sprengten bei einem langen Vorhaben die Ausgabe. */
const BATCH = 400
const MOST_BYTES = 2 ** 28
/** So viel später als geschrieben darf ein Commit stehen, bevor er als umgeschrieben gilt. */
const AMENDED_MS = 600_000
const NEWLINE = 10

/** Zerlegt die Ausgabe von `git cat-file --batch`; `undefined` steht für einen Inhalt, den es dort nicht gibt. */
export function parseBatch(output: Buffer): (string | undefined)[] {
  const texts: (string | undefined)[] = []
  let at = 0
  while (at < output.length) {
    const end = output.indexOf(NEWLINE, at)
    if (end < 0) break
    const size = / blob (\d+)$/.exec(output.toString('utf8', at, end))?.[1]
    const from = end + 1
    texts.push(size === undefined ? undefined : output.toString('utf8', from, from + Number(size)))
    // Nach jedem Inhalt folgt noch ein Zeilenumbruch, nach „missing“ nicht.
    at = size === undefined ? from : from + Number(size) + 1
  }
  return texts
}

interface Commit extends Omit<Snapshot, 'text'> {
  /** Unter diesem Namen kennt Git den Inhalt: Commit und Pfad. */
  name: string
}

/** Die Zeilen von `git log`, die ältesten zuerst; ein Commit steht nie vor seinem Vorgänger, auch wenn eine Uhr falsch ging. */
function commitsOf(log: string, file: string): Commit[] {
  let latest = 0
  return log
    .split('\n')
    .filter(Boolean)
    .toReversed()
    .map((line) => {
      const [hash = '', committed, written] = line.split(' ')
      latest = Math.max(latest, Number(committed) * 1000)
      return { name: `${hash}:${file}`, at: latest, rewritten: latest - Number(written) * 1000 > AMENDED_MS }
    })
}

export function historyAt(folder: string): HistoryReader {
  const git = (args: string[], input = ''): Buffer | undefined => {
    try {
      return execFileSync('git', args, {
        cwd: folder,
        input,
        stdio: ['pipe', 'pipe', 'ignore'],
        maxBuffer: MOST_BYTES,
        windowsHide: true
      })
    } catch {
      return undefined
    }
  }
  /** Nur der eigene Weg des Branches: Was ein Merge mitbringt, gilt dort erst ab dem Merge. */
  const log = (ref: string, file: string): Commit[] | undefined => {
    if (!safeRef(ref) || !safePath(file)) return undefined
    const format = '--format=%H %ct %at'
    const lines = git([
      '-c',
      'log.showSignature=false',
      'log',
      '--first-parent',
      format,
      ref,
      '--',
      `:(top,literal)${file}`
    ])
    return lines && commitsOf(lines.toString('utf8'), file)
  }
  const contents = (names: readonly string[]): (string | undefined)[] =>
    Array.from({ length: Math.ceil(names.length / BATCH) }, (_, part) => {
      const some = names.slice(part * BATCH, (part + 1) * BATCH)
      const output = git(['cat-file', '--batch'], `${some.join('\n')}\n`)
      const texts = output ? parseBatch(output) : []
      return some.map((_name, at) => texts[at])
    }).flat()
  return {
    isShallow: () => git(['rev-parse', '--is-shallow-repository'])?.toString('utf8').trim() === 'true',
    read(places) {
      const logs = places.map(({ ref, file }) => log(ref, file))
      const texts = contents(logs.flatMap((commits) => commits ?? []).map(({ name }) => name)).values()
      return logs.map((commits) => commits?.map(({ at, rewritten }) => ({ at, rewritten, text: texts.next().value })))
    }
  }
}
