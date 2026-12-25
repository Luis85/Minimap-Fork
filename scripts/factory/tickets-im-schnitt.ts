/**
 * Welche Tickets in einem Commit stecken, gelesen aus Git statt aus den Laufdateien: Ein Paket, dessen Merge dort noch niemand
 * eingetragen hat, steckte sonst unbemerkt im Schnitt, samt seinen offenen Befunden.
 */
import { repositoryAt } from '../leitstand/git.ts'
import { isDocumentTicket, namedTickets, ticketId } from '../leitstand/zaehlen.ts'
import { readTicket, splitBlockerId, ticketLocation } from '../../src/shared/workflow/markdown.ts'
import type { Ticket } from '../../src/shared/workflow/model.ts'
import type { Git } from './git.ts'

const MARK = '\u0001'
/** So trägt der Merge ein gemergtes Ticket ein; danach kommt die Prüfspalte. */
const MERGED_STAGES: ReadonlySet<string> = new Set(['build', 'verify'])

/** Die Tickets, die ein Commit seit `base` im Betreff oder im Namen seines Branches nennt, geteilt nach Code und nur Text. */
function namedSince(git: Git, base: string, commit: string): Record<'code' | 'text', Set<string>> {
  const named = { code: new Set<string>(), text: new Set<string>() }
  // Alle Commits, nicht nur Merges: Ein Ticket kommt auch als ein einzelner Commit oder ohne eigenen Merge an.
  const log = git.text(
    'log',
    '--no-show-signature',
    '--diff-merges=first-parent',
    '--no-renames',
    '--name-only',
    '--format=%x01%s',
    `${base}..${commit}`,
    '--'
  )
  for (const block of log.split(MARK).slice(1)) {
    const [subject = '', ...files] = block.split('\n')
    const changed = files.filter(Boolean)
    const isText = changed.length > 0 && changed.every((file) => /\.md"?$/iu.test(file))
    for (const id of namedTickets(subject)) named[isText ? 'text' : 'code'].add(id)
  }
  return named
}

/** Sagt zu einem Ticket, ob es seit `base` in `commit` kam; `undefined` bei einem Namen, der kein Ticket ist. */
export function ticketsIn(root: string, git: Git, base: string, commit: string): (text: string) => boolean | undefined {
  const { code, text } = namedSince(git, base, commit)
  const repository = repositoryAt(root)
  const ticketsAt = (id: string): Ticket[] => {
    const { feature = '', number } = splitBlockerId(id)
    return repository
      .files(commit, `.scratch/${feature}/issues`)
      .filter((file) => ticketLocation(file)?.number === number)
      .flatMap((file) => readTicket(file as Ticket['path'], repository.read(commit, file) ?? '', '') ?? [])
  }
  return (name) => {
    const id = ticketId(name)
    if (!id) return undefined
    if (code.has(id)) return true
    const tickets = ticketsAt(id)
    // Ein Merge, der nur Text ändert, trägt meist das Ticket selbst nach; gebaut ist damit nur, was Text bringen soll.
    return tickets.some((one) => MERGED_STAGES.has(one.stage) || (text.has(id) && isDocumentTicket(one)))
  }
}
