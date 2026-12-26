/**
 * Welches Ticket eine Nummer meint, wenn im Lauf eines Schnitts mehrere sie trugen. Das steht nicht nur im letzten Stand: Wird
 * `05-rabatt.md` nach seinem Merge zu `08-rabatt.md`, sähe `kasse/05` danach eindeutig aus.
 */
import { ticketLocation } from '../../src/shared/workflow/markdown.ts'
import { repositoryAt } from '../leitstand/git.ts'
import { grouped } from '../leitstand/vereinen.ts'
import type { Git } from './git.ts'

/** `gebaut`: gemeint ist dieses Ticket. `unklar`: Mehrere kommen infrage. `nicht zu finden`: Gemeint ist ein anderes. */
type Match = 'gebaut' | 'unklar' | 'nicht zu finden'

/** Trägt nur ein Ticket die Nummer, genügt sie: Branches heißen oft anders als die Datei (`kasse-05-befunde`). */
const meansOnly = (title: string | undefined, only: string): Match => (!title || title === only ? 'gebaut' : 'unklar')

/** Tragen mehrere Tickets die Nummer, schließt ein Name nur dann das andere aus, wenn es beide gibt. */
function meansOneOf(named: string | undefined, title: string | undefined, titles: readonly string[]): Match {
  const areKnown = [named, title].every((one) => one !== undefined && titles.includes(one))
  return areKnown ? 'nicht zu finden' : 'unklar'
}

/** Ob ein Commit, der das Ticket mit `named` nennt, `title` meint, wenn die Dateien `titles` seine Nummer tragen. */
export function meansSame(named: string | undefined, title: string | undefined, titles: readonly string[]): Match {
  if (title && named === title) return 'gebaut'
  const [first, ...others] = titles
  if (first === undefined) return named && title ? 'unklar' : 'gebaut'
  return others.length ? meansOneOf(named, title, titles) : meansOnly(title, first)
}

/** Der Name einer Ticketdatei ohne Endung, wie ihn Betreff und Laufdatei nennen. */
export const titleOf = (file: string): string => file.replace(/\.md$/iu, '').toLowerCase()

/** Ein Ticket, wie es eine Zeit lang hieß. */
interface Numbered {
  /** `kasse/05` */
  id: string
  /** `05-bon` */
  title: string
}
function numberedAt(path: string): Numbered | undefined {
  const at = ticketLocation(path)
  return at && { id: `${at.feature}/${at.number}`.toLowerCase(), title: titleOf(at.file) }
}

/** Was ein Commit an Ticketdateien änderte. */
interface Step {
  isMerge: boolean
  /** Jede Datei, die er nennt. */
  named: Numbered[]
  /** Dieselbe Datei unter neuem Namen. */
  moved: { from: Numbered; to: Numbered }[]
}

/** Trennt Commits und ihre Teile; in Dateinamen kommen sie nicht vor. */
const [COMMIT, PART] = ['\u0001', '\u0002']

/** Wo eine geänderte Datei liegt; `to` nur, wenn sie umbenannt wurde. */
interface FileChange {
  from: Numbered | undefined
  to: Numbered | undefined
}
function filesIn(text: string): FileChange[] {
  const words = text
    .split('\0')
    .map((word) => word.trim())
    .filter(Boolean)
  const all: FileChange[] = []
  while (words.length) {
    const kind = words.shift() ?? ''
    const [from, to] = words.splice(0, kind.startsWith('R') ? 2 : 1).map(numberedAt)
    all.push({ from, to })
  }
  return all
}

function stepIn(block: string): Step {
  const [parents = '', text = ''] = block.split(PART)
  const files = filesIn(text)
  return {
    isMerge: parents.includes(' '),
    named: files.flatMap(({ from, to }) => [from ?? [], to ?? []].flat()),
    moved: files.flatMap(({ from, to }) => (from && to ? { from, to } : []))
  }
}

/** Ab so viel gleichem Inhalt ist eine umbenannte Datei dasselbe Ticket und nicht ein anderes, das seine Nummer bekam. */
const SAME = '-M90%'

/**
 * Gegenüber jedem Vorgänger, auch bei Merges: Was dort anders heißt, hat es auf einem der Branches gegeben. Git darf keinen Commit
 * auslassen; sonst fehlte ein Branch, dessen Tickets beim Mergen wieder verschwunden waren.
 */
const stepsIn = (git: Git, range: string): Step[] =>
  git
    .text(
      ...['log', '-z', '--no-show-signature', '--full-history', '--diff-merges=separate', SAME, '-l0', '--name-status'],
      ...['--format=%x01%P%x02', range, '--', '.scratch']
    )
    .split(COMMIT)
    .slice(1)
    .map(stepIn)

const keyOf = ({ id, title }: Numbered): string => `${id} ${title}`

/** Die Namen aller Tickets, die für eine Nummer infrage kommen, wenn ein Commit sie nennt. */
export type TitlesOf = (id: string) => string[]

/**
 * Sammelt zu jeder Nummer die Tickets, die sie zwischen `base` und `commit` trugen. Bekam ein Ticket nur einen neuen Namen, zählt der
 * alte nicht. Zog es unter eine andere Nummer, verschwand es oder löste ein anderes es ab, zählt es immer: Sein Branch kann älter sein
 * und noch die alte Nummer im Namen tragen.
 */
export function titlesSince(root: string, git: Git, { base, commit }: { base: string; commit: string }): TitlesOf {
  const steps = stepsIn(git, `${base}..${commit}`)
  const now = repositoryAt(root)
    .files(commit, '.scratch')
    .flatMap((path) => numberedAt(path) ?? [])
  const isNow = new Set(now.map(keyOf))
  const renamed = new Set(
    steps
      // Ein Merge stellt zwei Stände nebeneinander; umbenannt hat, wer in seinem Branch umbenannte.
      .flatMap(({ isMerge, moved }) => (isMerge ? [] : moved))
      .flatMap(({ from, to }) => (from.id === to.id && !isNow.has(keyOf(from)) ? keyOf(from) : []))
  )
  const all = new Map([...now, ...steps.flatMap(({ named }) => named)].map((one) => [keyOf(one), one]))
  const byId = grouped(
    [...all].flatMap(([key, one]) => (renamed.has(key) ? [] : one)),
    ({ id }) => id
  )
  return (id) => (byId.get(id) ?? []).map(({ title }) => title)
}
