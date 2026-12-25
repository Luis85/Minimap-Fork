/**
 * Ob ein Paket, von dem etwas im Schnitt steckt, freigegeben ist: durch das Review seines letzten Merges, durch das Review genau des
 * Teils, der darin steckt, oder weil es mit allen Freigaben schon übertragen ist. Jeder dieser Wege nennt einen vollen Commit; was am
 * Paket danach noch kam, deckt er nicht.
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

/** Die Namen der Tickets eines Pakets. */
export const ticketsOf = ({ tickets }: RunPack): string[] =>
  (tickets ?? []).map((one) => (typeof one === 'string' ? one : one.id))

export const shorts = (commits: readonly string[]): string => commits.map(short).join(', ')

export const ONLY_NAMED = 'Nennen sie es nur, trag sie am Paket unter namedOnly ein'

/** Jeder Commit, den die Laufdateien zu einem Paket nennen. */
const commitsOf = ({ commit, review, cutReview, release, delivered, tickets }: RunPack): string[] => [
  ...[commit, review?.commit, cutReview?.commit, release?.commit, delivered].flatMap((one) => one ?? []),
  ...(tickets ?? []).flatMap((one) => (typeof one === 'string' ? [] : one.merges))
]

/** Die Commits eines Pakets, voll und je einmal, danach geteilt, ob sie im Schnitt stecken. */
interface Merges {
  inside: string[]
  outside: string[]
}

/**
 * Welche Commits eines Pakets im Schnitt stecken; `undefined`, wenn Git einen davon nicht kennt. Auch Urteil und Freigabe nennen einen:
 * Ist nur der geprüfte Stand darin und der letzte Merge nicht, steckt das Paket in altem Stand im Schnitt.
 */
export function mergesIn(git: Git, commit: string, pack: RunPack): Merges | undefined {
  const known = commitsOf(pack).map((one) => git.commit(one))
  if (known.includes(undefined)) return undefined
  const all = [...new Set(known.flatMap((one) => one ?? []))]
  const inside = all.filter((one) => git.contains(commit, one))
  return { inside, outside: all.filter((one) => !inside.includes(one)) }
}

/** Ob das Urteil des Reviews genau den letzten Merge des Pakets meint. */
function reviewOf(git: Git, { review, commit }: RunPack): Finding {
  if (!review?.verdict) return failed('ohne Urteil des Reviews')
  if (review.verdict !== 'frei') return failed('das Review hält es')
  if (!FULL.test(review.commit)) return failed(`„frei“ ohne vollen Hash (${review.commit})`)
  const last = git.commit(commit ?? '') ?? ''
  if (review.commit === last) return passed(`frei für ${short(last)}`)
  return failed(`„frei“ gilt ${short(review.commit)}, der letzte Merge ist ${short(last)}`)
}

/** Der volle Commit, den ein „frei“ nennt. */
const freeFor = (verdict: RunPack['review']): string | undefined =>
  verdict?.verdict === 'frei' && FULL.test(verdict.commit) ? verdict.commit : undefined

/** Der Commit, mit dem das Paket übertragen ist, wenn alle drei Freigaben genau ihn nennen. */
function deliveredWith({ delivered, release }: RunPack): string | undefined {
  const isReleased = [release?.product, release?.ux, release?.architecture].every((one) => one === 'frei')
  return isReleased && delivered && FULL.test(delivered) && release?.commit === delivered ? delivered : undefined
}

interface Question {
  /** Die Kennungen der Befunde am Paket, auch der erledigten. */
  findings: readonly string[]
  /** Die Kennungen aller Pakete. */
  packages: readonly string[]
  git: Git
  pack: RunPack
  merges: Merges
  evidence: Evidence
}

/**
 * Das Urteil gilt für den Stand `until`; was am Paket danach noch in den Schnitt kam, deckt es nicht: eingetragene Merges und Commits,
 * die es laut Betreff bringen. Ob einer, der es nur lose nennt, daran etwas ändert, ist nicht zu sehen.
 */
function covered({ git, pack, merges, evidence, findings, packages }: Question, until: string, text: string): Finding {
  if (!merges.inside.includes(until)) return failed(`${text}; dieser Commit steckt nicht im Schnitt`)
  const entered = merges.inside.filter((one) => !git.contains(until, one))
  const later = evidence.laterThan(until, { id: pack.id, tickets: ticketsOf(pack), findings, packages })
  const after = [...new Set([...entered, ...later.brought])]
  if (after.length) {
    const way = later.brought.length ? `. Ändern sie nur Markdown und Tests, trag sie am Paket unter namedOnly ein` : ''
    return failed(`${text}; danach kam vom Paket noch ${shorts(after)}, ungeprüft${way}`)
  }
  const named = later.named.filter((one) => !merges.inside.includes(one))
  if (named.length)
    return unknown(
      `${text}; danach nennen es noch ${shorts(named)}, ob sie es ändern, ist nicht zu sehen. ${ONLY_NAMED}, sonst prüft das Review sie`
    )
  return passed(later.text.length ? `${text}; danach nur Text, der es nennt: ${shorts(later.text)}` : text)
}

/** Tickets, zu denen noch kein Merge eingetragen ist: Dann ist das Paket nicht fertig. */
const unmerged = ({ tickets }: RunPack): string[] =>
  (tickets ?? []).flatMap((one) => {
    if (typeof one === 'string') return [one]
    return one.merges.length ? [] : [one.id]
  })

/** Ohne eingetragenen letzten Merge zählt das „frei“ für den Commit, den es nennt, solange jedes Ticket einen Merge hat. */
function withoutCommit(question: Question): Finding {
  const { pack } = question
  const free = freeFor(pack.review)
  const missing = 'sein letzter Merge ist nicht eingetragen (commit)'
  if (!free) return failed(`ohne „frei“ mit vollem Hash, ${missing}`)
  const open = unmerged(pack)
  if (open.length) return failed(`${missing}; ohne Merge: ${open.join(', ')}`)
  return covered(question, free, `frei für ${short(free)}, ${missing}`)
}

/** Das „frei“ für den letzten Merge, solange danach nichts mehr vom Paket kam. */
function byReview(question: Question): Finding {
  const { git, pack } = question
  if (!pack.commit) return withoutCommit(question)
  const judged = reviewOf(git, pack)
  return judged.state === 'bestanden' ? covered(question, git.commit(pack.commit) ?? '', judged.text) : judged
}

/** Alles, was die Laufdateien vom Paket nennen, steckt im Schnitt. */
function whole(question: Question): Finding {
  const { pack } = question
  const judged = byReview(question)
  if (judged.state === 'bestanden' || pack.review?.verdict === 'hält') return judged
  const delivered = deliveredWith(pack)
  if (!delivered) return judged
  const text = `mit allen drei Freigaben übertragen (${short(delivered)}), ohne Urteil des Reviews dazu`
  const byDelivery = covered(question, delivered, text)
  // Kommt keines von beiden durch, gilt der Weg, dem weniger fehlt: Das Review kann jünger sein als die Übertragung.
  return judged.state === 'nicht geprüft' && byDelivery.state !== 'bestanden' ? judged : byDelivery
}

const WAY = 'dafür prüft das Review genau diesen Teil (cutReview)'

/** Ein Teil steckt im Schnitt, der Rest nicht: Dafür braucht es ein eigenes Urteil des Reviews. */
function part(question: Question): Finding {
  const { pack, merges } = question
  const missing = merges.outside.length
    ? `nicht darin: ${shorts(merges.outside)}`
    : 'sein letzter Merge ist nicht eingetragen'
  // `verdictOf` hat ein „hält“ zu einem Commit im Schnitt schon abgewiesen; dieses gilt einem anderen Stand.
  const refused =
    pack.review?.verdict === 'hält' ? `; das Review hält das Paket im Stand ${short(pack.review.commit)}` : ''
  const text = `steckt nur zum Teil im Schnitt, ${missing}${refused}`
  if (!pack.cutReview?.verdict) return failed(`${text}; ${WAY}`)
  if (pack.cutReview.verdict !== 'frei') return failed(`${text}; das Review hält den Teil`)
  const free = freeFor(pack.cutReview)
  if (!free) return failed(`${text}; „frei“ für den Teil ohne vollen Hash (${pack.cutReview.commit})`)
  return covered(question, free, `${text}; der Teil ist frei für ${short(free)}`)
}

/** Ob das Review einen Stand hält, der im Schnitt steckt: Dagegen hilft kein Urteil über den Teil. */
const isRefused = ({ git, pack: { review }, merges }: Question): boolean =>
  review?.verdict === 'hält' && merges.inside.includes(git.commit(review.commit) ?? '')

/** Das Urteil über ein Paket, von dem mindestens ein Commit im Schnitt steckt. */
export function verdictOf(question: Question): Finding {
  const { pack, merges } = question
  if (isRefused(question)) return failed('das Review hält es')
  if (merges.outside.length || (!pack.commit && pack.cutReview)) return part(question)
  return whole(question)
}
