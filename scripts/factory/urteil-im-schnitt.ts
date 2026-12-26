/**
 * Ob ein Paket, von dem etwas im Schnitt steckt, freigegeben ist: durch das Review seines letzten Merges oder durch das Review genau
 * dessen, was darin steckt. Beide nennen einen vollen Commit und gehen durch dieselbe Prüfung, was am Paket danach noch kam.
 */
import type { Finding } from './ci.ts'
import { type Git, short } from './git.ts'
import type { RunState } from './laufdateien.ts'
import type { Evidence } from './tickets-im-schnitt.ts'

export const passed = (text: string): Finding => ({ state: 'bestanden', text })
export const failed = (text: string): Finding => ({ state: 'nicht bestanden', text })
export const unknown = (text: string): Finding => ({ state: 'nicht geprüft', text })

export type RunPack = RunState['state']['packages'][number]
const FULL = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/

const LIKE_TICKET = /^(.+)-(\d{1,4})$/u

/** Die Namen der Tickets eines Pakets. */
export const ticketsOf = ({ tickets }: RunPack): string[] =>
  (tickets ?? []).map((one) => (typeof one === 'string' ? one : one.id))

/**
 * Wonach in Git gesucht wird: Hat das Paket keine Tickets, heißt es aber wie eines (`kasse-06`), ist wohl dieses gemeint; so nennt der
 * Bau Pakete aus einem einzigen Ticket.
 */
export function soughtTickets(pack: RunPack): string[] {
  const own = ticketsOf(pack)
  return own.length ? own : [pack.id].filter((id) => LIKE_TICKET.test(id)).map((id) => id.replace(LIKE_TICKET, '$1/$2'))
}

export const shorts = (commits: readonly string[]): string => commits.map(short).join(', ')

/** Der Ausweg zu Commits, die laut Betreff etwas bringen; danach steht, an welchem Paket. */
export const HARMLESS = 'Ändern sie nur Markdown und Tests, trag sie'
export const ONLY_NAMED = 'Nennen sie es nur, trag sie am Paket unter namedOnly ein'

/** Die Commits, die das Paket laut Eintrag nur nennen, soweit Git sie kennt. */
export const namedIn = (git: Git, { namedOnly }: RunPack): string[] =>
  (namedOnly ?? []).flatMap((one) => git.commit(one) ?? [])

/** Die Commits, die laut Eintrag zu einem Paket gehören. */
export const enteredIn = ({ commit, tickets }: RunPack): string[] => [
  ...(commit ? [commit] : []),
  ...(tickets ?? []).flatMap((one) => (typeof one === 'string' ? [] : one.merges))
]

/** Jeder Commit, den die Laufdateien zu einem Paket nennen, auch die, über die nur jemand urteilt. */
export const commitsOf = (pack: RunPack): string[] => [
  ...[pack.review?.commit, pack.cutReview?.commit, pack.release?.commit, pack.delivered].flatMap((one) => one ?? []),
  ...enteredIn(pack)
]

/** Die Commits eines Pakets, voll und je einmal, danach geteilt, ob sie im Schnitt stecken. */
interface Merges {
  inside: string[]
  outside: string[]
  /** So stehen sie in der Laufdatei, aber Git kennt sie nicht. */
  strange: string[]
}

/**
 * Welche Commits eines Pakets im Schnitt stecken. Auch Urteil und Freigabe nennen einen:
 * Ist nur der geprüfte Stand darin und der letzte Merge nicht, steckt das Paket in altem Stand im Schnitt.
 */
export function mergesIn(git: Git, commit: string, pack: RunPack): Merges {
  const known = [...new Set(commitsOf(pack))].map((name) => ({ name, hash: git.commit(name) }))
  const all = [...new Set(known.flatMap(({ hash }) => hash ?? []))]
  const inside = all.filter((one) => git.contains(commit, one))
  return {
    inside,
    outside: all.filter((one) => !inside.includes(one)),
    strange: known.flatMap(({ name, hash }) => (hash ? [] : name))
  }
}

/** Der volle Commit, den ein „frei“ nennt; sonst, was daran fehlt. */
function freeFor(verdict: RunPack['review']): { free: string } | { why: string } {
  if (verdict?.verdict !== 'frei') return { why: 'ohne Urteil des Reviews' }
  return FULL.test(verdict.commit) ? { free: verdict.commit } : { why: `„frei“ ohne vollen Hash (${verdict.commit})` }
}

const freeCommit = (verdict: RunPack['review']): string[] => {
  const judged = freeFor(verdict)
  return 'free' in judged ? [judged.free] : []
}
/** Jeder Commit, für den ein „frei“ am Paket gilt. */
export const freeIn = ({ review, cutReview }: RunPack): string[] => [review, cutReview].flatMap(freeCommit)

/** So heißt ein Paket, dessen Urteil ausdrücklich einem ganzen Schnitt gilt: `schnitt-m1`, `schnitt-m1-rahmen`. */
const WHOLE_CUT = /^schnitt-m\d+(?:-|$)/u

/** Bis zu welchen Commits im Schnitt ein „frei“ alles deckt; ein „hält“ daneben oder ein Ticket am Paket hebt es auf. */
export function freeCuts(git: Git, commit: string, pack: RunPack): string[] {
  const isHeld = [pack.review, pack.cutReview].some((one) => one?.verdict === 'hält')
  if (!WHOLE_CUT.test(pack.id) || ticketsOf(pack).length || isHeld) return []
  return freeIn(pack).filter((one) => git.commit(one) && git.contains(commit, one))
}

interface Question {
  /** Die Kennungen der Befunde am Paket, auch der erledigten. */
  findings: readonly string[]
  git: Git
  pack: RunPack
  merges: Merges
  evidence: Evidence
}

/** Was fehlt, damit das Paket fertig ist: Merges außerhalb des Schnitts, solche, die Git nicht kennt, oder die Angabe seines letzten. */
function missingIn({ pack, merges: { outside, strange } }: Question): string | undefined {
  if (strange.length) return `Git kennt nicht: ${shorts(strange)}`
  if (!outside.length) return pack.commit ? undefined : 'sein letzter Merge ist nicht eingetragen (commit)'
  // Ein „hält“ zu einem Commit im Schnitt hat `refusedIn` schon abgewiesen; dieses gilt einem anderen Stand.
  const held =
    pack.review?.verdict === 'hält' ? `; das Review hält das Paket im Stand ${short(pack.review.commit)}` : ''
  return `steckt nur zum Teil im Schnitt, nicht darin: ${shorts(outside)}${held}`
}

const WAY = 'Sonst prüft das Review genau diesen Schnitt (cutReview)'

/**
 * Die eine Prüfung hinter jedem „frei“: Es gilt für den Stand `until`; was am Paket danach noch in den Schnitt kam, deckt es nicht. Das
 * sind eingetragene Merges und Commits, die es laut Betreff bringen. Ob einer, der es nur lose nennt, daran etwas ändert, ist nicht zu
 * sehen. Code, den kein Paket nennt, fragt der Schnitt als Ganzes ab (`code-ohne-paket.ts`).
 */
function covered(question: Question, until: string, text: string): Finding {
  const { pack, merges, evidence, findings } = question
  if (!merges.inside.includes(until)) return failed(`${text}; dieser Commit steckt nicht im Schnitt`)
  const sought = { id: pack.id, tickets: soughtTickets(pack), findings, merges: merges.inside }
  const later = evidence.laterThan(until, sought)
  const after = [...new Set([...later.entered, ...later.brought])]
  if (after.length) {
    const way = later.brought.length ? `${HARMLESS} am Paket unter namedOnly ein. ` : ''
    return failed(`${text}; danach kam vom Paket noch ${shorts(after)}, ungeprüft. ${way}${WAY}`)
  }
  const named = later.named.filter((one) => !merges.inside.includes(one))
  if (named.length)
    return unknown(
      `${text}; danach nennen es noch ${shorts(named)}, ob sie es ändern, ist nicht zu sehen. ${ONLY_NAMED}. ${WAY}`
    )
  return passed(later.text.length ? `${text}; danach nur Text, der es nennt: ${shorts(later.text)}` : text)
}

/** Nennt die Tickets, zu denen kein Merge eingetragen ist: Ob das Urteil sie meint, sieht nur das Review. */
function unmerged({ tickets }: RunPack): string {
  const open = (tickets ?? []).flatMap((one) => {
    if (typeof one === 'string') return [one]
    return one.merges.length ? [] : [one.id]
  })
  return open.length ? `; ohne eingetragenen Merge: ${open.join(', ')}` : ''
}

/** Das „frei“ für den letzten Merge. Es zählt nur, wenn das Paket fertig ist. */
function byReview(question: Question): Finding {
  const { git, pack } = question
  const judged = freeFor(pack.review)
  const missing = missingIn(question)
  if (missing) return failed(`${missing}; dafür prüft das Review genau diesen Teil (cutReview)`)
  if ('why' in judged) return failed(judged.why)
  const last = git.commit(pack.commit ?? '') ?? ''
  if (judged.free !== last)
    return failed(`„frei“ gilt ${short(judged.free)}, der letzte Merge ist ${short(last)}. ${WAY}`)
  return covered(question, last, `frei für ${short(last)}${unmerged(pack)}`)
}

/** Das eigene Urteil des Reviews über das, was vom Paket im Schnitt steckt; es genügt immer, auch wenn sonst Angaben fehlen. */
function byCutReview(question: Question): Finding {
  const { pack } = question
  const judged = freeFor(pack.cutReview)
  const missing = missingIn(question)
  const text = missing ? `${missing}; ` : ''
  if ('why' in judged) return failed(`${text}cutReview: ${judged.why}`)
  return covered(question, judged.free, `${text}der Teil ist frei für ${short(judged.free)}${unmerged(pack)}`)
}

/** Ob das Review einen Stand hält, der im Schnitt steckt: Dagegen hilft kein anderes „frei“, bis es dieses Urteil ändert. */
function refusedIn({ git, pack: { review, cutReview }, merges }: Question): string | undefined {
  const holds = (one: RunPack['review']): boolean =>
    one?.verdict === 'hält' && merges.inside.includes(git.commit(one.commit) ?? '')
  if (holds(review)) return 'das Review hält es'
  return holds(cutReview)
    ? `das Review hält den Teil im Schnitt (cutReview ${short(cutReview?.commit ?? '')})`
    : undefined
}

const RANKS: readonly Finding['state'][] = ['bestanden', 'nicht geprüft', 'nicht bestanden']

/** Das Urteil über ein Paket, von dem mindestens ein Commit im Schnitt steckt: Es genügt eines der beiden Urteile des Reviews. */
export function verdictOf(question: Question): Finding {
  const refused = refusedIn(question)
  if (refused) return failed(refused)
  const whole = byReview(question)
  if (whole.state === 'bestanden' || !question.pack.cutReview) return whole
  const part = byCutReview(question)
  const isCloser = RANKS.indexOf(part.state) <= RANKS.indexOf(whole.state)
  return isCloser ? part : whole
}
