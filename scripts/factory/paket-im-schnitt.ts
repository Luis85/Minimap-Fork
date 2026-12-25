/** Ob ein Paket der Laufdateien in einem Commit steckt, und wenn ja, ob sein Review ihn freigibt. */
import type { Finding } from './ci.ts'
import { type Git, short } from './git.ts'
import type { RunState } from './laufdateien.ts'
import type { Evidence, Trace } from './tickets-im-schnitt.ts'

export const passed = (text: string): Finding => ({ state: 'bestanden', text })
export const failed = (text: string): Finding => ({ state: 'nicht bestanden', text })
export const unknown = (text: string): Finding => ({ state: 'nicht geprüft', text })

type Pack = RunState['state']['packages'][number]
const FULL = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/

/** Die Namen der Tickets eines Pakets. */
export const ticketsOf = ({ tickets }: Pack): string[] =>
  (tickets ?? []).map((one) => (typeof one === 'string' ? one : one.id))

/** Jeder Commit, den die Laufdateien zu einem Paket nennen. */
const commitsOf = ({ commit, review, release, delivered, tickets }: Pack): string[] => [
  ...[commit, review?.commit, release?.commit, delivered].flatMap((one) => one ?? []),
  ...(tickets ?? []).flatMap((one) => (typeof one === 'string' ? [] : one.merges))
]

/**
 * Welche Commits eines Pakets im Schnitt stecken; `undefined`, wenn Git einen davon nicht kennt. Auch Urteil und Freigabe nennen einen:
 * Ist nur der geprüfte Stand darin und der letzte Merge nicht, steckt das Paket in altem Stand im Schnitt.
 */
function mergesIn(git: Git, commit: string, pack: Pack): { all: boolean; some: boolean } | undefined {
  const known = commitsOf(pack).map((one) => git.commit(one))
  if (known.includes(undefined)) return undefined
  const inside = known.map((one) => one !== undefined && git.contains(commit, one))
  return { all: !!pack.commit && inside.every(Boolean), some: inside.some(Boolean) }
}

/** Ob das Urteil des Reviews genau den letzten Merge des Pakets meint. */
function reviewOf(git: Git, { review, commit }: Pack): Finding {
  if (!review?.verdict) return failed('ohne Urteil des Reviews')
  if (review.verdict !== 'frei') return failed('das Review hält es')
  if (!FULL.test(review.commit)) return failed(`„frei“ ohne vollen Hash (${review.commit})`)
  const last = git.commit(commit ?? '') ?? ''
  if (review.commit === last) return passed(`frei für ${short(last)}`)
  return failed(`„frei“ gilt ${short(review.commit)}, der letzte Merge ist ${short(last)}`)
}

/** Ob ein Paket im Schnitt steckt, soweit es sich belegen lässt, und was dann dafür oder dagegen spricht. */
interface Placed extends Finding {
  place: 'im Schnitt' | 'nicht im Schnitt' | 'unbekannt'
}
const unplaced = (text: string): Placed => ({ place: 'unbekannt', ...unknown(text) })

/** Die Befunde an einem Paket. */
export interface Findings {
  /** Die Kennungen der offenen P0 und P1. */
  held: readonly string[]
  /** Ob es einen gibt oder gab, gleich wie schwer und ob erledigt. */
  isExamined: boolean
}

/**
 * Ob schon jemand an dem Paket gearbeitet hat. `started` fehlt auch, wenn der Bau es zu setzen vergaß; dann verraten es Urteil,
 * Befunde, Freigabe und Übertragung, die erst nach dem Bau kommen.
 */
const hasBegun = ({ started, review, release, delivered }: Pack, { isExamined }: Findings): boolean =>
  isExamined || !!(started || review || release || delivered)

/**
 * Ein Paket ohne Ticket braucht einen Eintrag von Hand. Er ist nur eine Aussage: Gegen einen offenen P0 oder P1 (`held`) zählt er
 * nicht. „Ohne Ticket“ sagt nichts darüber, wo das Paket steckt, und gilt darum nur vor seinem Beginn.
 */
function doubtAboutNote(pack: Pack, found: Findings): string | undefined {
  const { tickets, cutNote } = pack
  if (tickets?.length) return undefined
  if (!cutNote)
    return 'ohne Commit und ohne Ticket; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag'
  if (found.held.length)
    return `der Eintrag „${cutNote}“ zählt nicht, solange ein P0 oder P1 offen ist (${found.held.join(', ')}); ob es im Schnitt steckt, ist nicht zu sehen`
  if (cutNote === 'außerhalb' || !hasBegun(pack, found)) return undefined
  return `der Eintrag „${cutNote}“ zählt nicht mehr, das Paket ist begonnen; ob es im Schnitt steckt, ist nicht zu sehen. Trag seinen Commit ein, oder setz „paket --schnitt außerhalb“, wenn es nicht in diesem Schnitt steckt`
}

/** Was ohne einen Commit in der Laufdatei fehlt, um das Paket in Git zu suchen. */
function doubtByEntry(pack: Pack, strange: string, found: Findings): string | undefined {
  if (pack.commit) return undefined
  return strange ? `kein Name eines Tickets: ${strange}` : doubtAboutNote(pack, found)
}

/** Ob eine Spur seines Namens genügt: Ohne Ticket gibt es keine andere, und ein offener P0 oder P1 verlangt jede. */
const needsName = ({ tickets, cutNote }: Pack, isHeld: boolean): boolean => isHeld || !!cutNote || !tickets?.length

/**
 * Ein Ticket aus einem Bereich, der wie das Paket heißt, nennt das Paket nicht. Weiß aber niemand, welche Tickets es hat, könnte es
 * eines davon sein, außer jemand setzt es für diesen Schnitt „außerhalb“; gegen einen offenen P0 oder P1 zählt auch das nicht.
 */
function doubtByArea({ id, tickets, cutNote }: Pack, evidence: Evidence, isHeld: boolean): string | undefined {
  if (tickets?.length || (cutNote === 'außerhalb' && !isHeld) || !evidence.namesArea(id)) return undefined
  const way = isHeld ? '' : ', oder setz „paket --schnitt außerhalb“'
  return `ein Commit im Schnitt nennt Tickets aus ${id}; ob sie zum Paket gehören, ist nicht zu sehen. Trag seine Tickets ein${way}`
}

/**
 * Spuren in Git, die auf das Paket deuten, ohne eines seiner Tickets zu nennen. Sie zählen auch, wenn die Laufdatei einen Commit
 * außerhalb des Schnitts nennt: Nach einem Squash oder Rebase ist das der alte.
 */
function doubtByGit(pack: Pack, evidence: Evidence, isHeld: boolean): string | undefined {
  const { id } = pack
  if (needsName(pack, isHeld) && evidence.namesPackage(id, isHeld))
    return `ein Commit im Schnitt nennt ${id}; ob das Paket darin steckt, ist nicht zu sehen`
  const byArea = doubtByArea(pack, evidence, isHeld)
  if (byArea) return byArea
  const nameless = isHeld ? evidence.nameless() : undefined
  return (
    nameless &&
    `${short(nameless)} bringt einen Pull Request, der kein Ticket nennt; ob es dieses Paket ist, ist nicht zu sehen`
  )
}

/** Warum sich nicht glauben lässt, dass das Paket außerhalb des Schnitts liegt; ohne Zweifel `undefined`. */
function doubtOf(
  pack: Pack,
  having: (which: Trace) => string,
  evidence: Evidence,
  found: Findings
): string | undefined {
  const unclear = having('unklar')
  if (unclear)
    return `ob ${unclear} im Schnitt steckt, ist nicht zu sehen: Mehrere Tickets kommen für die Nummer infrage`
  const beside = [having('genannt'), ...found.held.filter(evidence.namesFinding)].filter(Boolean).join(', ')
  if (beside && found.held.length)
    return `Commits im Schnitt nennen ${beside}; ob es damit gebaut ist, ist nicht zu sehen`
  return doubtByEntry(pack, having('kein Ticket'), found) ?? doubtByGit(pack, evidence, found.held.length > 0)
}

/** Der Eintrag trägt nur, wo Ticket und Commit fehlen; sonst steht dabei, dass er nichts zur Sache tut. */
function noteText({ cutNote, commit, tickets }: Pack): string | undefined {
  if (!cutNote) return undefined
  if (!commit && !tickets?.length)
    return `laut Eintrag ${cutNote}${cutNote === 'ohne Ticket' ? '; laut Laufdatei nicht begonnen' : ''}`
  return `der Eintrag „${cutNote}“ zählt nicht, das Paket hat ${commit ? 'einen Commit' : 'Tickets'}`
}

/**
 * Die Laufdatei nennt keinen Commit des Pakets, der im Schnitt steckt. Das glaubt der Befehl nur, wenn auch Git nichts findet.
 * Wird ein Ticket nur nebenbei genannt, genügt ein Hinweis, außer an dem Paket hängt ein offener P0 oder P1 (`held`).
 */
function byTickets(pack: Pack, evidence: Evidence, found: Findings): Placed {
  const traces = ticketsOf(pack).map((name) => ({ name, trace: evidence.traceOf(name) }))
  const having = (which: Trace): string =>
    traces.flatMap(({ name, trace }) => (trace === which ? [name] : [])).join(', ')
  const inside = having('gebaut')
  if (inside) {
    const why = pack.commit ? 'sein Commit in der Laufdatei nicht' : 'die Laufdatei nennt keinen Commit des Pakets'
    return { place: 'im Schnitt', ...failed(`${inside} steckt im Schnitt, ${why}`) }
  }
  const doubt = doubtOf(pack, having, evidence, found)
  if (doubt) return unplaced(doubt)
  const beside = having('genannt')
  const notes = [beside && `Commits im Schnitt nennen ${beside}`, noteText(pack)]
  return { place: 'nicht im Schnitt', ...passed(notes.filter(Boolean).join('; ')) }
}

/** Das Urteil über ein Paket. */
export function packCheck(git: Git, commit: string, pack: Pack, evidence: Evidence, found: Findings): Placed {
  const merged = mergesIn(git, commit, pack)
  if (!merged) return unplaced('Git kennt einen seiner Commits nicht. Erst git fetch')
  if (!merged.some) return byTickets(pack, evidence, found)
  return { place: 'im Schnitt', ...(merged.all ? reviewOf(git, pack) : failed('steckt nur zum Teil im Schnitt')) }
}
