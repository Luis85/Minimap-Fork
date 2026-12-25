/**
 * Was ein Diff an Tests und Regeln abschwächen könnte: entfernte und geänderte Zusicherungen, übersprungene Tests,
 * verlängerte Ausnahmen. Ob das berechtigt ist, entscheidet ein Mensch oder das Review; hier wird nichts verschwiegen.
 */
import type { Git } from './git.ts'

/** Eine Zeile mit ihrem Ort; bei Entferntem zählt die alte Datei. */
interface Place {
  file: string
  line: number
  text: string
}

interface Expectation extends Place {
  /** Die Zusicherung, die im selben Abschnitt an ihre Stelle trat; ohne sie ist die alte ersatzlos fort. */
  now?: string
  /** Dieselbe Zeile steht an anderer Stelle derselben Datei neu; ob sie noch dasselbe prüft, sagt der Diff nicht. */
  moved?: true
}

export interface Weakenings {
  expects: Expectation[]
  skips: Place[]
  exceptions: Place[]
}

interface Hunk {
  oldFile: string
  newFile: string
  removed: Place[]
  added: Place[]
}

const HUNK = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/
const countOf = (text: string | undefined): number => (text === undefined ? 1 : Number(text))

/** Liest `git diff -U0`. Die Zahlen im Kopf jedes Abschnitts sagen, wie viele Zeilen folgen: Auch „--- x“ ist Inhalt. */
function hunksIn(diff: string): Hunk[] {
  const lines = diff.split('\n')
  const hunks: Hunk[] = []
  let [oldFile, newFile] = ['', '']
  for (let at = 0; at < lines.length; at += 1) {
    const line = lines[at] ?? ''
    // Git hängt an Namen mit Leerzeichen einen Tabulator.
    if (line.startsWith('--- ')) oldFile = line.slice(6).replace(/\t$/, '')
    if (line.startsWith('+++ ')) newFile = line.slice(6).replace(/\t$/, '')
    const head = HUNK.exec(line)
    if (!head) continue
    const take = (file: string, start: string | undefined, count: string | undefined): Place[] => {
      const places = Array.from({ length: countOf(count) }, (_, index) => ({
        file,
        line: Number(start) + index,
        text: (lines[at + 1 + index] ?? '').slice(1).replace(/\r$/, '')
      }))
      at += places.length
      if (lines[at + 1]?.startsWith('\\ ')) at += 1
      return places
    }
    hunks.push({
      oldFile,
      newFile,
      removed: take(oldFile, head[1], head[2]),
      added: take(newFile, head[3], head[4])
    })
  }
  return hunks
}

/** Dateien, die ein Lauf an ihrem Namen findet. */
const RUNS = /\.(?:test|spec|e2e|web)\.[cm]?[jt]sx?$/
const TEST = /^tests\/|\.(?:test|spec|e2e|web)\.[cm]?[jt]sx?$/
/** `expect(…)`, `expect.soft(…)`, `expectTypeOf<…>`, auch eigene Helfer wie `expectClosed(…)`. */
const EXPECT = /\bexpect\w*\s*(?:\.\s*\w+\s*)?[(<]/
/** Die Tabelle von `it.each([…])`: Dort stehen die Fälle und oft auch das Erwartete. */
const EACH = /\.\s*each\s*(?:<[^(]*>\s*)?\(/
const MOST_LINES = 200

const withoutTexts = (line: string): string =>
  line.replaceAll(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g, '')

/** Wie viele Klammern die Zeile offen lässt, ohne die in einfachen Texten. */
const openIn = (line: string): number => {
  const bare = withoutTexts(line)
  return (bare.match(/[([{]/g)?.length ?? 0) - (bare.match(/[)\]}]/g)?.length ?? 0)
}

/** Die Zeile (ab 0), mit der die Zusicherung aus `start` endet: Ihre Klammern sind zu, und es folgt kein `.toBe(…)`. */
function endOf(lines: readonly string[], start: number): number {
  const last = Math.min(lines.length, start + MOST_LINES) - 1
  let open = 0
  for (let at = start; at < last; at += 1) {
    const line = lines[at] ?? ''
    // Vor `expect` offene Klammern (`it('…', () => {`) gehören nicht dazu.
    open += openIn(at === start ? line.slice(line.search(EXPECT)) : line)
    if (open <= 0 && !/^\s*\./.test(lines[at + 1] ?? '')) return at
  }
  return last
}

/** Die Zeile (ab 0), in der sich die Klammer der Tabelle aus `start` schließt; der Test dahinter gehört nicht dazu. */
function endOfTable(lines: readonly string[], start: number): number {
  const last = Math.min(lines.length, start + MOST_LINES) - 1
  let open = 0
  for (let at = start; at < last; at += 1) {
    const line = lines[at] ?? ''
    const signs = withoutTexts(at === start ? line.slice(line.search(EACH)) : line).match(/[()[\]{}]/g) ?? []
    for (const sign of signs) {
      open += '([{'.includes(sign) ? 1 : -1
      if (!open) return at
    }
  }
  return last
}

/** Die Nummern aller Zeilen, die zu einer Zusicherung oder Tabelle gehören, auch die erwarteten Werte in den Zeilen darunter. */
function expectLines(text: string): Set<number> {
  const lines = text.split('\n')
  const found = new Set<number>()
  const add = (start: number, end: number): void => {
    for (let at = start; at <= end; at += 1) found.add(at + 1)
  }
  for (const [start, line] of lines.entries()) {
    if (EACH.test(line)) add(start, endOfTable(lines, start))
    if (!found.has(start + 1) && EXPECT.test(line)) add(start, endOf(lines, start))
  }
  return found
}

const SKIP = [
  /\.\s*(?:skip|only|todo|fixme|fails|skipIf|runIf)\s*[.(<`]/,
  /\b(?:skip|only|todo|fails)\s*:\s*true\b/,
  /\b(?:xit|xtest|xdescribe|fit|fdescribe)\s*\(/
]
/** Abschaltungen im Quelltext: ESLint, oxlint, TypeScript, fallow, Coverage und Mutationstests. */
const DISABLE =
  /\b(?:eslint|oxlint)-disable|@ts-(?:ignore|expect-error|nocheck)|\bfallow-ignore|\b(?:v8|c8|istanbul) ignore|\bStryker disable/
/** Dateien, die Regeln, Schwellen oder Ausnahmen führen: Jede neue Zeile darin zählt. */
const RULE_FILES =
  /^(?:eslint-suppressions\.json|eslint\.config\.js|\.ox(?:lint|fmt)rc\.json|\.fallowrc(?:\.\w+)?\.jsonc|stryker\.config\.mjs|vitest(?:\.\w+)?\.config\.ts|(?:.*\/)?tsconfig[^/]*\.json|scripts\/quality\/(?:[^/]+\.json|quality\.mjs))$/
/** In den Regeltests stehen Listen des Erlaubten: ein neuer Eintrag ist eine Zeile, die mit einem Text beginnt. */
const LISTED = /^\s*(?:[[{(]\s*)*(?:\w+:\s*)?(?:[[{(]\s*)*(?:['"`]|\/\^)/

function isException({ file, text }: Place): boolean {
  if (!text.trim()) return false
  return DISABLE.test(text) || RULE_FILES.test(file) || (file.startsWith('tests/lint/') && LISTED.test(text))
}

/** `expect` in einem Kommentar oder Import prüft nichts. */
const isCode = ({ text }: Place): boolean => !/^\s*(?:\/\/|\*|\/\*|import\b)/.test(text) && text.trim() !== ''

const trimmed = ({ text }: Place): string => text.trim()

/** Entfernte Zeilen, die zu einer Zusicherung gehörten; `read` liefert den alten Text der Datei. */
function lostExpectations(hunks: readonly Hunk[], read: (file: string) => string): Expectation[] {
  const tests = hunks.filter(({ oldFile }) => TEST.test(oldFile))
  const known = new Map<string, Set<number>>()
  const partOfExpect = (place: Place): boolean => {
    const lines = known.get(place.file) ?? expectLines(read(place.file))
    known.set(place.file, lines)
    return lines.has(place.line) && isCode(place)
  }
  const added = new Set(tests.flatMap((one) => one.added.map((place) => `${one.oldFile}\0${trimmed(place)}`)))
  return tests.flatMap((hunk) => {
    const replacements = hunk.added.filter((place) => EXPECT.test(place.text) && isCode(place))
    return hunk.removed.filter(partOfExpect).map((place, index): Expectation => {
      if (added.has(`${place.file}\0${trimmed(place)}`)) return { ...place, text: trimmed(place), moved: true }
      const now = replacements[index]
      return { ...place, text: trimmed(place), ...(now && { now: trimmed(now) }) }
    })
  })
}

/** Was in einer Regeldatei fehlt, war vielleicht die Regel selbst; aus der Liste der Unterdrückungen zu fallen ist ein Gewinn. */
const isLostRule = ({ file, text }: Place): boolean =>
  RULE_FILES.test(file) && file !== 'eslint-suppressions.json' && /\w/.test(text) && !/^\s*(?:\/\/|\*|\/\*)/.test(text)

/** Tests, die nur ihren Namen verloren: Der Diff hat dafür keine Zeile, und kein Lauf findet sie mehr. */
function renamedAway(git: Git, base: string, commit: string): Place[] {
  const parts = git.text('diff', '--name-status', '-z', '-M', '--diff-filter=R', base, commit, '--').split('\0')
  return parts.flatMap((_, at) => {
    const [status, from = '', to = ''] = at % 3 ? [] : parts.slice(at, at + 3)
    if (!status || !RUNS.test(from) || RUNS.test(to)) return []
    return [{ file: to, line: 1, text: `läuft nicht mehr als Test, hieß ${from}` }]
  })
}

export function weakenings(git: Git, base: string, commit: string): Weakenings {
  const hunks = hunksIn(
    git.text(
      'diff',
      '--no-color',
      '--no-ext-diff',
      '--src-prefix=a/',
      '--dst-prefix=b/',
      '-U0',
      '-M',
      base,
      commit,
      '--'
    )
  )
  const added = hunks.flatMap((hunk) => hunk.added)
  const lost = hunks.flatMap((hunk) => hunk.removed).filter(isLostRule)
  const clean = (place: Place): Place => ({ ...place, text: trimmed(place) })
  return {
    expects: lostExpectations(hunks, (file) => git.run(['cat-file', 'blob', `${base}:${file}`]).stdout),
    skips: [
      ...renamedAway(git, base, commit),
      ...added
        .filter((place) => TEST.test(place.file) && isCode(place) && SKIP.some((one) => one.test(place.text)))
        .map(clean)
    ],
    exceptions: [
      ...added.filter(isException).map(clean),
      ...lost.map((place) => ({ ...place, text: `entfernt: ${trimmed(place)}` }))
    ]
  }
}
