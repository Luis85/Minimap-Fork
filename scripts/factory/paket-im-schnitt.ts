/** Ob ein Paket der Laufdateien in einem Commit steckt, und wenn ja, ob sein Review ihn freigibt. */
import type { Finding } from './ci.ts'
import { type Git, short } from './git.ts'
import type { Evidence, Trace } from './tickets-im-schnitt.ts'
import {
  failed,
  commitsOf,
  mergesIn,
  namedIn,
  ONLY_NAMED,
  type RunPack,
  passed,
  shorts,
  soughtTickets,
  unknown,
  verdictOf
} from './urteil-im-schnitt.ts'

/** Ob ein Paket im Schnitt steckt, soweit es sich belegen lässt, und was dann dafür oder dagegen spricht. */
interface Placed extends Finding {
  place: 'im Schnitt' | 'nicht im Schnitt' | 'unbekannt'
}
const unplaced = (text: string): Placed => ({ place: 'unbekannt', ...unknown(text) })

/** Die Befunde an einem Paket. */
interface Findings {
  /** Die Kennungen der P0 und P1, die am Schnitt offen sind oder sein könnten. */
  held: readonly string[]
  /** Die Kennungen aller, gleich wie schwer und ob erledigt. */
  all: readonly string[]
}

/**
 * Ob schon jemand an dem Paket gearbeitet hat. `started` fehlt auch, wenn der Bau es zu setzen vergaß; dann verraten es Urteil,
 * Befunde, Freigabe und Übertragung, die erst nach dem Bau kommen.
 */
const hasBegun = ({ started, review, release, delivered }: RunPack, { all }: Findings): boolean =>
  all.length > 0 || !!(started || review || release || delivered)

/** Was die Laufdateien zu einem Paket ohne Ticket und letzten Merge sagen; ein Urteil nennt oft doch einen Commit. */
function withoutEntry(pack: RunPack): string {
  const judged = [...new Set(commitsOf(pack))]
  if (!judged.length) return 'ohne Commit und ohne Ticket'
  return `ohne Ticket und letzten Merge (commit); sein Urteil nennt ${shorts(judged)}, nicht im Schnitt`
}

/**
 * Ein Paket ohne Ticket braucht einen Eintrag von Hand. Er ist nur eine Aussage: Gegen einen offenen P0 oder P1 (`held`) zählt er
 * nicht. „Ohne Ticket“ sagt nichts darüber, wo das Paket steckt, und gilt darum nur vor seinem Beginn.
 */
function doubtAboutNote(pack: RunPack, found: Findings): string | undefined {
  const { tickets, cutNote } = pack
  if (tickets?.length) return undefined
  if (found.held.length) {
    const why = cutNote ? `der Eintrag „${cutNote}“ zählt nicht` : `${withoutEntry(pack)}, und ein Eintrag zählte nicht`
    return `${why}, solange ein P0 oder P1 offen oder unklar ist (${found.held.join(', ')}); ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein oder seinen Commit (commit), auch einen außerhalb des Schnitts`
  }
  if (!cutNote)
    return `${withoutEntry(pack)}; ob es im Schnitt steckt, ist nicht zu sehen. Trag seine Tickets ein, oder setz mit „paket --schnitt“ einen Eintrag`
  if (cutNote === 'außerhalb' || !hasBegun(pack, found)) return undefined
  return `der Eintrag „${cutNote}“ zählt nicht mehr, das Paket ist begonnen; ob es im Schnitt steckt, ist nicht zu sehen. Trag seinen Commit ein, oder setz „paket --schnitt außerhalb“, wenn es nicht in diesem Schnitt steckt`
}

/** Was ohne einen Commit in der Laufdatei fehlt, um das Paket in Git zu suchen. */
function doubtByEntry(pack: RunPack, strange: string, found: Findings): string | undefined {
  if (pack.commit) return undefined
  return strange ? `kein Name eines Tickets: ${strange}` : doubtAboutNote(pack, found)
}

/** Ob eine Spur seines Namens genügt: Ohne Ticket gibt es keine andere, und ein offener P0 oder P1 verlangt jede. */
const needsName = ({ tickets, cutNote }: RunPack, isHeld: boolean): boolean => isHeld || !!cutNote || !tickets?.length

/**
 * Ein Ticket aus einem Bereich, der wie das Paket heißt, nennt das Paket nicht. Weiß aber niemand, welche Tickets es hat, könnte es
 * eines davon sein, außer jemand setzt es für diesen Schnitt „außerhalb“; gegen einen offenen P0 oder P1 zählt auch das nicht.
 */
function doubtByArea({ id, tickets, cutNote }: RunPack, evidence: Evidence, isHeld: boolean): string | undefined {
  if (tickets?.length || (cutNote === 'außerhalb' && !isHeld) || !evidence.namesArea(id)) return undefined
  const way = isHeld ? '' : ', oder setz „paket --schnitt außerhalb“'
  return `ein Commit im Schnitt nennt Tickets aus ${id}; ob sie zum Paket gehören, ist nicht zu sehen. Trag seine Tickets ein${way}`
}

/**
 * Spuren in Git, die auf das Paket deuten, ohne eines seiner Tickets zu nennen. Sie zählen auch, wenn die Laufdatei einen Commit
 * außerhalb des Schnitts nennt: Nach einem Squash oder Rebase ist das der alte.
 */
function doubtByGit(pack: RunPack, evidence: Evidence, isHeld: boolean): string | undefined {
  const { id } = pack
  const naming = needsName(pack, isHeld) ? evidence.packageIn(id, isHeld) : []
  if (naming.length)
    return `ein Commit im Schnitt nennt ${id}; ob das Paket darin steckt, ist nicht zu sehen; Commits: ${shorts(naming)}. ${ONLY_NAMED}, sonst seinen Commit`
  const byArea = doubtByArea(pack, evidence, isHeld)
  if (byArea) return byArea
  const nameless = isHeld ? evidence.nameless() : undefined
  return (
    nameless &&
    `${short(nameless)} bringt einen Pull Request, der kein Ticket nennt; ob es dieses Paket ist, ist nicht zu sehen. Ist er es nicht, trag ihn am Paket unter namedOnly ein, sonst als seinen Commit`
  )
}

/** Warum sich nicht glauben lässt, dass das Paket außerhalb des Schnitts liegt; ohne Zweifel `undefined`. */
function doubtOf(
  pack: RunPack,
  { having, through }: { having: (which: Trace) => string; through: (which: Trace, more: readonly string[]) => string },
  evidence: Evidence,
  found: Findings
): string | undefined {
  const unclear = having('unklar')
  if (unclear)
    return `ob ${unclear} im Schnitt steckt, ist nicht zu sehen: Mehrere Tickets kommen für die Nummer infrage`
  const findings = found.held.flatMap((id) => {
    const { commits } = evidence.findingIn(id)
    return commits.length ? [{ id, commits }] : []
  })
  const beside = [having('genannt'), ...findings.map(({ id }) => id)].filter(Boolean).join(', ')
  if (beside && found.held.length) {
    const commits = through(
      'genannt',
      findings.flatMap((one) => one.commits)
    )
    return `Commits im Schnitt nennen ${beside}; ob es damit gebaut ist, ist nicht zu sehen${commits}`
  }
  return doubtByEntry(pack, having('kein Ticket'), found) ?? doubtByGit(pack, evidence, found.held.length > 0)
}

/** Der Eintrag trägt nur, wo Ticket und Commit fehlen; sonst steht dabei, dass er nichts zur Sache tut. */
function noteText({ cutNote, commit, tickets }: RunPack): string | undefined {
  if (!cutNote) return undefined
  if (!commit && !tickets?.length)
    return `laut Eintrag ${cutNote}${cutNote === 'ohne Ticket' ? '; laut Laufdatei nicht begonnen' : ''}`
  return `der Eintrag „${cutNote}“ zählt nicht, das Paket hat ${commit ? 'einen Commit' : 'Tickets'}`
}

function namedText(git: Git, pack: RunPack): string {
  const commits = namedIn(git, pack)
  return commits.length ? `laut Eintrag nur genannt in ${shorts(commits)}` : ''
}

/**
 * Die Laufdatei nennt keinen Commit des Pakets, der im Schnitt steckt. Das glaubt der Befehl nur, wenn auch Git nichts findet.
 * Wird ein Ticket nur nebenbei genannt, genügt ein Hinweis, außer an dem Paket hängt ein offener P0 oder P1 (`held`).
 */
function byTickets(git: Git, pack: RunPack, evidence: Evidence, found: Findings): Placed {
  const traces = soughtTickets(pack).map((name) => ({ name, ...evidence.traceOf(name) }))
  const having = (which: Trace): string =>
    traces.flatMap(({ name, trace }) => (trace === which ? [name] : [])).join(', ')
  /** Die Commits dahinter und der Ausweg, wenn sie das Ticket nur nennen; sagt es allein die Stufe, bleibt der Satz weg. */
  const through = (which: Trace, more: readonly string[] = []): string => {
    const commits = [...new Set([...traces.flatMap((one) => (one.trace === which ? one.commits : [])), ...more])]
    return commits.length ? `; Commits: ${shorts(commits)}. ${ONLY_NAMED}` : ''
  }
  const inside = having('gebaut')
  if (inside) {
    const why = pack.commit ? 'sein Commit in der Laufdatei nicht' : 'die Laufdatei nennt keinen Commit des Pakets'
    return { place: 'im Schnitt', ...failed(`${inside} steckt im Schnitt, ${why}${through('gebaut')}`) }
  }
  const doubt = doubtOf(pack, { having, through }, evidence, found)
  if (doubt) return unplaced(doubt)
  const beside = [having('genannt'), having('nur im Text')].filter(Boolean).join(', ')
  const notes = [beside && `Commits im Schnitt nennen ${beside}`, noteText(pack), namedText(git, pack)]
  return { place: 'nicht im Schnitt', ...passed(notes.filter(Boolean).join('; ')) }
}

interface Cut {
  git: Git
  commit: string
  evidence: Evidence
}

/** Das Urteil über ein Paket. */
export function packCheck({ git, commit, evidence: all }: Cut, pack: RunPack, found: Findings): Placed {
  const merges = mergesIn(git, commit, pack)
  // Über genau diesen Schnitt hat das Review geurteilt, gleich was sonst am Paket steht.
  if (merges.strange.length && git.commit(pack.cutReview?.commit ?? '') !== commit)
    return unplaced(
      `Git kennt nicht: ${shorts(merges.strange)}. Erst git fetch; fehlt er dann noch, berichtige den Eintrag, oder das Review prüft genau diesen Schnitt (cutReview)`
    )
  const evidence = all.without(namedIn(git, pack))
  if (!merges.inside.length) return byTickets(git, pack, evidence, found)
  const { state, text } = verdictOf({ git, pack, merges, evidence, findings: found.all })
  return { place: 'im Schnitt', state, text: [text, namedText(git, pack)].filter(Boolean).join('; ') }
}
