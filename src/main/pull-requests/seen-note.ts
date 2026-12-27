/**
 * Eine Notiz, wie ein anderer als der Besitzer sie sieht (git/14). Das Fenster schreibt Pfade hinein: in `excerpt` die
 * Datei über dem zitierten Diff (`PrExcerpt.vue`), in `text` das Ticket des geprüften Kriteriums und die Stelle
 * (`PrFinding.vue`). Die Notiz selbst bleibt, denn Antworten zählen nach ihrer Folge.
 */
import { unquoted } from '../../shared/git/quoted-path'
import type { PullRequest } from '../../shared/pull-requests'
import { textSeen, type Shut, type ShutRow } from './named-paths'

type Note = PullRequest['notes'][number]

export interface NoteRules {
  /** Nennt eine Zeile etwas, das zu ist? */
  row: ShutRow
  /** Ist diese Datei zu, wie Git sie im Checkout des Pull Requests nennt? */
  file: Shut
  /** Steht dieser Name in der Liste der Zugangsdaten? Dann fehlt, was die Notiz daraus zitiert (agenten-zugriff/73). */
  credential: (path: string) => boolean
}

/** Die Datei aus der ersten Zeile `+++ b/<pfad> · <zeile>`; bei einer Liste von GitHub steht dort keine. */
function quotedFile(head: string): string | undefined {
  const name = /^\+\+\+ (.+) · \d+$/.exec(head)?.[1]
  const path = name && unquoted(name)
  return path?.startsWith('b/') ? path.slice(2) : undefined
}

/**
 * Ob alle Zeilen aus den Abschnitten der genannten Datei stammen. Eine Auswahl kann in die nächste Datei reichen oder in
 * deren Kopf beginnen; dann nennt die erste Zeile die falsche. Was sich nicht unterscheiden lässt, zählt als fremd.
 */
function insideFile(rows: readonly string[]): boolean {
  const [first = '', second = ''] = rows
  if (second.startsWith('@@ ') && !first.startsWith('@@ ')) return false
  return rows.every((row) => /^(?:[ +\\-]|@@ |$)/.test(row) && !/^(?:\+\+\+|---) /.test(row))
}

async function excerptOpen(excerpt: string, { row, file }: NoteRules): Promise<boolean> {
  const [head = '', ...rows] = excerpt.split('\n')
  const path = quotedFile(head)
  if (path === undefined || !insideFile(rows) || (await file(path))) return false
  return !(await Promise.all(rows.map(row))).includes(true)
}

/** Der Text ohne Zeilen, die etwas Gesperrtes nennen; nach dem Ticket einer Prüfung folgt der Wortlaut des Kriteriums. */
async function findingSeen({ text, verdict }: Note, { row, credential }: NoteRules): Promise<string> {
  const rows = text.split('\n')
  const closed = await Promise.all(rows.map(row))
  const isCited = closed[1] === true || credential(rows[1] ?? '')
  const label = verdict !== undefined && isCited ? 2 : -1
  if (!closed.includes(true) && label < 0) return text
  return rows.filter((_, index) => !closed[index] && index !== label).join('\n')
}

export async function noteSeen({ excerpt, replies, ...note }: Note, rules: NoteRules): Promise<Note> {
  return {
    ...note,
    text: await findingSeen(note, rules),
    ...(excerpt !== undefined && (await excerptOpen(excerpt, rules)) && { excerpt }),
    ...(replies && {
      replies: await Promise.all(
        replies.map(async (reply) => ({ ...reply, text: await textSeen(reply.text, rules.row) }))
      )
    })
  }
}
