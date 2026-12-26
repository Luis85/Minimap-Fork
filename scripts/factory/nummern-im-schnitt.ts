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
  hash: string
  isMerge: boolean
  /** Jede Datei, die er nennt. */
  named: Numbered[]
  gone: Numbered[]
  /** Neu oder unter diesem Namen neu. */
  come: Numbered[]
  /** Dieselbe Datei unter neuem Namen. */
  moved: { from: Numbered; to: Numbered }[]
}

/** Trennt Commits und ihre Teile; in Dateinamen kommen sie nicht vor. */
const [COMMIT, PART] = ['\u0001', '\u0002']

/** Was mit einer Datei geschah (`A`, `D`, `M`, `R093`), und wo sie liegt; `to` nur, wenn sie umbenannt wurde. */
interface FileChange {
  kind: string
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
    all.push({ kind, from, to })
  }
  return all
}

function stepIn(block: string): Step {
  const [hash = '', parents = '', text = ''] = block.split(PART)
  const files = filesIn(text)
  return {
    hash,
    isMerge: parents.includes(' '),
    named: files.flatMap(({ from, to }) => [from ?? [], to ?? []].flat()),
    gone: files.flatMap(({ kind, from, to }) => (from && !to && /^[DR]/u.test(kind) ? from : [])),
    come: files.flatMap(({ kind, from, to }) => to ?? (kind === 'A' && from ? from : [])),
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
      ...['--format=%x01%H%x02%P%x02', range, '--', '.scratch']
    )
    .split(COMMIT)
    .slice(1)
    .map(stepIn)

/** Zu welcher Nummer, unter welchem Namen und mit welchen Commits ein anderes Ticket sie übernahm. */
interface Known extends Numbered {
  replacedBy: string[]
  /** Es heißt heute nur anders. */
  isRenamed: boolean
}
const keyOf = ({ id, title }: Numbered): string => `${id} ${title}`

/** Trägt ein, welche Tickets ihre Nummer behielten und anders heißen, und welche sie an ein anderes abgaben. */
function markPast(all: ReadonlyMap<string, Known>, { hash, isMerge, gone, come, moved }: Step): void {
  // Ein Merge stellt zwei Stände nebeneinander; umbenannt hat, wer in seinem Branch umbenannte.
  if (isMerge) return
  for (const { from, to } of moved) {
    const old = all.get(keyOf(from))
    if (old && from.id === to.id) old.isRenamed = true
  }
  const taken = new Set(come.map(({ id }) => id))
  for (const one of gone) if (taken.has(one.id)) all.get(keyOf(one))?.replacedBy.push(hash)
}

/** Die Namen aller Tickets, die für eine Nummer infrage kommen, wenn der Commit `hash` sie nennt. */
export type TitlesAt = (id: string, hash: string) => string[]

/**
 * Sammelt zu jeder Nummer die Tickets, die sie zwischen `base` und `commit` trugen. Bekam ein Ticket nur einen neuen Namen, zählt der
 * alte nicht. Löste in einem Commit ein anderes es unter derselben Nummer ab, zählt es für alles davor, danach nicht mehr. Zog es unter
 * eine andere Nummer oder verschwand es, zählt es immer: Sein Branch kann noch die alte Nummer im Namen tragen.
 */
export function titlesSince(root: string, git: Git, { base, commit }: { base: string; commit: string }): TitlesAt {
  const steps = stepsIn(git, `${base}..${commit}`)
  const now = repositoryAt(root)
    .files(commit, '.scratch')
    .flatMap((path) => numberedAt(path) ?? [])
  const all = new Map(
    [...now, ...steps.flatMap(({ named }) => named)].map((one): [string, Known] => [
      keyOf(one),
      { ...one, replacedBy: [], isRenamed: false }
    ])
  )
  for (const step of steps) markPast(all, step)
  const isNow = new Set(now.map(keyOf))
  const byId = grouped([...all.values()], ({ id }) => id)
  const isPast = (one: Known, hash: string): boolean =>
    !isNow.has(keyOf(one)) && (one.isRenamed || one.replacedBy.some((by) => git.contains(hash, by)))
  return (id, hash) => (byId.get(id) ?? []).flatMap((one) => (isPast(one, hash) ? [] : one.title))
}
