/**
 * Welche Tickets in einem Commit stecken, gelesen aus Git statt aus den Laufdateien: Ein Paket, dessen Merge dort noch niemand
 * eingetragen hat, steckte sonst unbemerkt im Schnitt, samt seinen offenen Befunden.
 */
import { repositoryAt } from '../leitstand/git.ts'
import { isDocumentTicket, isProven, nameOf } from '../leitstand/zaehlen.ts'
import { readTicket, splitBlockerId, ticketLocation } from '../../src/shared/workflow/markdown.ts'
import type { Ticket } from '../../src/shared/workflow/model.ts'
import type { Git } from './git.ts'
import { type Named, namedTickets } from './tickets-im-betreff.ts'

/**
 * `gebaut`: ein Commit bringt es, oder seine Stufe sagt es. `unklar`: Etwas mit seiner Nummer steckt darin, aber mehrere Tickets
 * kommen dafür infrage. `genannt`: Ein Commit mit Code nennt es nur nebenbei. `kein Ticket`: Der Name ist keines.
 */
export type Trace = 'gebaut' | 'unklar' | 'genannt' | 'nicht zu finden' | 'kein Ticket'

interface Mention extends Named {
  /** Der Commit ändert nur Markdown. */
  isText: boolean
}

/** Trennen Commits und die Teile eines Commits; in Betreff, Text und Dateinamen kommen sie nicht vor. */
const [COMMIT, PART] = ['\u0001', '\u0002']

/** Was die Commits seit `base` an Tickets nennen. Alle Commits, nicht nur Merges: Ein Ticket kommt auch ohne eigenen Merge an. */
function mentionsSince(git: Git, base: string, commit: string): Mention[] {
  const log = git.text(
    'log',
    '--no-show-signature',
    '--diff-merges=first-parent',
    '--no-renames',
    '--name-only',
    '--format=%x01%s%x02%b%x02',
    `${base}..${commit}`,
    '--'
  )
  return log
    .split(COMMIT)
    .slice(1)
    .flatMap((block) => {
      const [subject = '', body = '', files = ''] = block.split(PART)
      const changed = files.split('\n').filter(Boolean)
      const isText = changed.length > 0 && changed.every((file) => /\.md"?$/iu.test(file))
      return namedTickets(subject, body).map((one) => ({ ...one, isText }))
    })
}

interface TicketFile {
  /** Der Dateiname ohne Endung, `05-bon`. */
  title: string
  ticket: Ticket | undefined
}

/** Ein geschlossenes Ticket heißt auf dem Board `resolved`; diese Worte schreibt man leicht von Hand und meint dasselbe. */
const CLOSED: ReadonlySet<string> = new Set(['done', 'closed', 'verify', 'build'])
const isBuilt = ({ ticket }: TicketFile): boolean =>
  !!ticket && (isProven(ticket) || CLOSED.has(ticket.stage) || CLOSED.has(ticket.status))

/** Was die Stufen sagen: gelesen aus der gemeinten Datei; steht nicht fest, welche es ist, zählen alle mit der Nummer. */
function byStage(files: readonly TicketFile[], title: string | undefined): Trace {
  const own = files.filter((one) => one.title === title)
  const meant = own.length ? own : files
  if (!meant.some(isBuilt)) return 'nicht zu finden'
  return meant.every(isBuilt) && (own.length || !title) ? 'gebaut' : 'unklar'
}

/** Trägt nur ein Ticket die Nummer, genügt sie: Branches heißen oft anders als die Datei (`kasse-05-befunde`). */
const meansOnly = (title: string | undefined, only: string): Trace => (!title || title === only ? 'gebaut' : 'unklar')

/** Tragen mehrere Tickets die Nummer, schließt ein Name nur dann das andere aus, wenn es beide gibt. */
function meansOneOf(named: string | undefined, title: string | undefined, titles: readonly string[]): Trace {
  const areKnown = [named, title].every((one) => one !== undefined && titles.includes(one))
  return areKnown ? 'nicht zu finden' : 'unklar'
}

/** Ob ein Commit, der das Ticket mit `named` nennt, `title` meint, wenn im Stand die Dateien `titles` seine Nummer tragen. */
function meansSame(named: string | undefined, title: string | undefined, titles: readonly string[]): Trace {
  if (title && named === title) return 'gebaut'
  const [first, ...others] = titles
  if (first === undefined) return named && title ? 'unklar' : 'gebaut'
  return others.length ? meansOneOf(named, title, titles) : meansOnly(title, first)
}

/** Sagt zu dem Namen eines Tickets, ob und wie es seit `base` in `commit` kam. */
export function ticketsIn(root: string, git: Git, base: string, commit: string): (text: string) => Trace {
  const mentions = mentionsSince(git, base, commit)
  const repository = repositoryAt(root)
  const filesIn = (area: string): string[] => repository.files(commit, `.scratch/${area}/issues`)
  const filesOf = (id: string): TicketFile[] => {
    const { feature = '', number } = splitBlockerId(id)
    return filesIn(feature).flatMap((path) => {
      const at = ticketLocation(path)
      if (at?.number !== number) return []
      const ticket = readTicket(path as Ticket['path'], repository.read(commit, path) ?? '', '')
      return [{ title: at.file.replace(/\.md$/iu, ''), ticket }]
    })
  }
  /** `befunde-kasse-05` nennt `kasse/05`, solange es keinen Bereich `befunde-kasse` gibt; das zählt nur als nebenbei. */
  const isBeside = (one: Mention, id: string): boolean => {
    const { feature = '' } = splitBlockerId(one.id)
    return one.isBranch && one.id.endsWith(`-${id}`) && !filesIn(feature).length
  }
  return (text) => {
    const name = nameOf(text)
    if (!name) return 'kein Ticket'
    const { id } = name
    const title = name.file?.replace(/\.md$/u, '')
    const files = filesOf(id)
    const titles = files.map((one) => one.title)
    const meant = files.filter((one) => !title || one.title === title)
    // Ein Commit, der nur Text ändert, trägt meist das Ticket selbst nach; gebaut ist damit nur, was Text bringen soll.
    const isDocument = meant.some(({ ticket }) => ticket && isDocumentTicket(ticket))
    const counting = mentions.filter(({ isText }) => !isText || isDocument)
    const traces = counting.flatMap((one): Trace[] => {
      if (one.id !== id) return isBeside(one, id) ? ['genannt'] : []
      const same = meansSame(one.title, title, titles)
      return [one.brings || same === 'nicht zu finden' ? same : 'genannt']
    })
    const found = new Set([byStage(files, title), ...traces])
    return (['gebaut', 'unklar', 'genannt'] as const).find((one) => found.has(one)) ?? 'nicht zu finden'
  }
}
