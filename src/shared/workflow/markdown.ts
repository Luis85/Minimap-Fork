/**
 * Liest und ändert Ticket- und Feature-Dateien. Bestehende Tickets ohne
 * Frontmatter (`**Status:** …`, `**Blocked by:** …`) bleiben lesbar;
 * optionales Frontmatter ergänzt sie (.scratch/workflow-board/specs/ai-workflow.md, Abschnitt
 * „Markdown als Arbeitsstand“). Beim Schreiben bleiben Zeilenenden, unbekannte
 * Felder und der übrige Text erhalten.
 */
import { singleLine } from '../text-shape'
import { FEATURE_MARKS, sessionIdsIn, type Feature, type FeatureMark, type Ticket } from './model'
import type { CheckPlan } from './check-plan'
import { IMPORTED_BUCKET, WITHOUT_FEATURE_BUCKET } from './import/bucket'
import { edit, escapeRegExp, frontmatterField, normalize, readList, splitMarkdown, type HeadEdit } from './head-lines'
import { fieldReader, hasField, isForeign, readable, removeField, setField, textOf, type FieldReader } from './head'
import { criterionMarkdown, headingText } from './new-markdown'
import { pad, statusLineWord, ticketLocation, UNREAD_BLOCKER } from './ticket-names'
import {
  COMMENTS_HEADING,
  criteriaOf,
  criterionBlock,
  criterionMatches,
  replacePlan,
  replaceCriterion,
  sectionsOf,
  ticketPart
} from './ticket-body'

export { ISSUE_FILE, splitBlockerId, ticketLocation } from './ticket-names'

/** `**Label:** Wert` oder `Label: Wert` im Text eines Tickets, etwa für eine Zeile, die nicht zum Board gehört. */
export function legacyField(body: string, label: string): string | undefined {
  return new RegExp(`^(?:\\*\\*)?${escapeRegExp(label)}:(?:\\*\\*)?[ \\t]*([^\\n]+)`, 'mi')
    .exec(ticketPart(body))?.[1]
    ?.trim()
}

/** Höchstens so viele Nummern ergibt ein Bereich. */
const MAX_RANGE = 200

/** Ein Feature-Ordner vor der Nummer, wie in `sessions/28`. */
const FEATURE_PREFIX = String.raw`[a-z0-9][a-z0-9._-]*`
const BLOCKER = new RegExp(String.raw`^#?(?:(${FEATURE_PREFIX})\/#?)?(\d+)$`, 'i')

/**
 * Eine Abhängigkeit als ID: `04` im selben Feature, `sessions/28` in einem anderen.
 * `undefined`, wenn der Text keine ist.
 */
function blockerId(raw: string): string | undefined {
  const match = BLOCKER.exec(raw.trim())
  if (!match?.[2]) return undefined
  return match[1] ? `${match[1]}/${pad(match[2])}` : pad(match[2])
}

const BLOCKER_LINK = new RegExp(String.raw`\[(#?(?:${FEATURE_PREFIX}\/#?)?\d+)\]\([^)]*\)`, 'gi')

/**
 * Ersetzt `pattern`, dessen Treffer alle mit `)` enden. Hinter der letzten `)` kann keiner liegen; dort sucht der
 * Ausdruck nicht erst, sonst liefe er von jeder offenen Klammer bis ans Ende.
 */
function replaceClosed(text: string, pattern: RegExp, replacement: string): string {
  const end = text.lastIndexOf(')') + 1
  return text.slice(0, end).replace(pattern, replacement) + text.slice(end)
}

/**
 * Die Abhängigkeiten aus `**Blocked by:** 02, 03` und ähnlichem: auch Links wie
 * `[02](…)`, Kommentare in Klammern oder hinter `;`, Bereiche wie `05 bis 09`
 * und Tickets anderer Features als `sessions/28` (auch verlinkt oder in Backticks).
 */
export function legacyBlockers(line = ''): string[] {
  const ids = new Set<string>()
  const plain = replaceClosed(replaceClosed(line, BLOCKER_LINK, '$1'), /\([^)]*\)/g, '').split(';')[0] ?? ''
  const range = /^\s*#?(\d+)\s*(?:bis|to|-|–)\s*#?(\d+)\s*$/i.exec(plain)
  if (range) {
    const first = Number(range[1])
    const last = Number(range[2])
    if (last >= first && last - first < MAX_RANGE) {
      for (let id = first; id <= last; id++) ids.add(pad(id))
    }
    return [...ids]
  }
  for (const token of plain.split(',')) {
    const id = blockerId(token.replace(/`/g, ''))
    if (id) ids.add(id)
  }
  return [...ids]
}

function studioLink(value: string) {
  const studio = value.trim()
  return /^[\w.-]{1,100}(?::[\w.-]{1,120})?$/.test(studio) ? { studio } : {}
}

/** Woran hängt, ob ein Ticket starten und schließen darf (`holdReason`, `closeRefusal`, `ticketClaim`). */
const GATES = { texts: ['status', 'type', 'stage'], lists: ['blocked_by', 'sessions'] }

/** Die Abhängigkeiten eines Tickets; lässt sich eines der Felder aus `GATES` nicht sicher lesen, dazu `UNREAD_BLOCKER`. */
function blockersOf(head: FieldReader, body: string): string[] {
  const value = head.field('blocked_by')
  const ids =
    value === undefined
      ? legacyBlockers(legacyField(body, 'Blocked by'))
      : readList(value).map((id) => blockerId(id) ?? pad(id.replace(/^#/, '')))
  return head.isCertain(GATES) ? ids : [...ids, UNREAD_BLOCKER]
}

/** Liest ein Ticket. `path` relativ zur Umgebung, `hash` vom Leser. */
export function readTicket(path: Ticket['path'], text: string, hash: string): Ticket | undefined {
  const location = ticketLocation(path)
  if (!location) return undefined
  const markdown = normalize(text)
  const { frontmatter, body } = splitMarkdown(markdown)
  const head = fieldReader(frontmatter)
  const field = (key: string): string => textOf(head.field(key))
  const statusText = field('status') || legacyField(body, 'Status') || ''
  return {
    path,
    feature: location.feature,
    number: location.number,
    title:
      oneLine(shownText(frontmatter, head, 'title')) ||
      /^#[ \t]+(?:#?\d+:[ \t]*)?(.+)$/m.exec(body)?.[1]?.trim() ||
      location.file.slice(0, -3),
    description: shownText(frontmatter, head, 'description') || legacyField(body, 'What to build') || '',
    type: (field('type') || legacyField(body, 'Type') || 'task').toLowerCase(),
    status: statusLineWord(statusText),
    statusText,
    stage: field('stage'),
    ...studioLink(field('studio')),
    blockedBy: blockersOf(head, body),
    criteria: criteriaOf(body),
    references: [...new Set(readList(head.field('references')))],
    sessions: sessionIdsIn(readList(head.field('sessions'))),
    archivedFrom: field('archived_from'),
    resolvedFrom: field('resolved_from'),
    sunsetFrom: field('sunset_from'),
    ...(field('review_origin') && { reviewOrigin: field('review_origin') }),
    ...sectionsOf(body),
    markdown,
    hash
  }
}

/** Ist es das Feature „Ohne Feature“ (releases/09)? Der Wert von `imported_bucket` sagt es, nicht der Titel. */
const bucketMark = (value: string) => (value.trim() === WITHOUT_FEATURE_BUCKET ? { withoutFeature: true as const } : {})

/**
 * `true` in YAML (Kernschema), auch mit einem YAML-Kommentar dahinter (`#` nach Leerraum); alles andere, auch `"true"`,
 * `yes` oder eine Liste, ist aus. Am Anfang verankert, damit viele Leerzeichen den Ausdruck nicht quadratisch bremsen.
 */
const MARK_ON = /^(?:true|True|TRUE)(?:[ \t]+#.*)?$/

/**
 * Roh gelesen, damit `"true"` als Text aus bleibt. Lässt sich die Markierung oder der Status (`sunset`) nicht sicher
 * lesen, ist sie aus: Aus dem Feature startet dann nichts.
 */
function hasMark(head: FieldReader, mark: FeatureMark): boolean {
  const raw = head.field(mark)
  return typeof raw === 'string' && MARK_ON.test(raw) && head.isCertain({ texts: ['status', mark], lists: [] })
}

/** Ein Text in einer Zeile: Ein Umbruch wird samt dem Leerraum um ihn zu einem Leerzeichen. */
const oneLine = (text: string): string => text.replace(/\s+/g, (space) => (space.includes('\n') ? ' ' : space))

/** Name und Beschreibung, wie das Board sie zeigt: Was hinter ` #` steht, gehört dort wie bisher zum Text. */
function shownText(frontmatter: string | undefined, head: FieldReader, key: string): string {
  const value = head.field(key)
  const line = frontmatterField(frontmatter, key)
  const isNoted = typeof line === 'string' && !!value && typeof value === 'string' && line.startsWith(value)
  return textOf(isNoted && /^[ \t]+#/.test(line.slice(value.length)) ? line : value)
}

/**
 * Titel, Beschreibung, ob es eingestellt ist und sein Epic: aus `spec.md`,
 * der Titel ersatzweise aus dem Ordnernamen.
 */
export function featureInfo(
  id: string,
  spec: string | undefined
): Pick<
  Feature,
  | 'title'
  | 'description'
  | 'sunset'
  | 'sunsetReason'
  | 'epic'
  | 'ideas'
  | 'studio'
  | 'withoutFeature'
  | 'sessions'
  | FeatureMark
> {
  const { frontmatter, body } = splitMarkdown(normalize(spec ?? ''))
  const head = fieldReader(frontmatter)
  const field = (key: string): string => textOf(head.field(key))
  const sunset = statusLineWord(field('status') || legacyField(body, 'Status') || '') === 'sunset'
  const sunsetReason = sunset ? field('sunset_reason') || legacyField(body, 'Sunset reason') || '' : ''
  const title = oneLine(shownText(frontmatter, head, 'title')) || /^#[ \t]+(.+)$/m.exec(body)?.[1]?.trim()
  const fallback = id.replace(/[-_]+/g, ' ').replace(/^./u, (letter) => letter.toUpperCase())
  // Die Beschreibung steht nur im Frontmatter, nie im Text.
  const description = shownText(frontmatter, head, 'description')
  // Das Epic steht nur im Frontmatter (workflow-board/48).
  const epic = field('epic').trim()
  const ideas = [...new Set(readList(head.field('ideas')).filter((id) => /^ideen\/\d{2,}$/.test(id)))]
  // Sessions am Feature selbst (sessions/54), wie `sessions:` im Ticket.
  const sessions = sessionIdsIn(readList(head.field('sessions')))
  return {
    title: title || fallback,
    description,
    sunset,
    sunsetReason,
    epic,
    ...(ideas.length && { ideas }),
    ...studioLink(field('studio')),
    ...bucketMark(field(IMPORTED_BUCKET)),
    sessions,
    autopilot: hasMark(head, 'autopilot'),
    fastlane: hasMark(head, 'fastlane')
  }
}

/** Hakt das Kriterium an der Stelle `index` an oder ab. */
export function setCriterion(markdown: string, index: number, checked: boolean): string {
  return edit(markdown, (text) => {
    const { body } = splitMarkdown(text)
    const changed = replaceCriterion(body, index, (match) => `${match[1]}${checked ? 'x' : ' '}${match[3]}${match[4]}`)
    return text.slice(0, text.length - body.length) + changed
  })
}

export function setCriterionPlan(markdown: string, index: number, plan: CheckPlan | null): string {
  return editBody(markdown, (body, head) => head + replacePlan(body, index, plan))
}

/** Entfernt das Kriterium an der Stelle `index`. */
export function removeCriterion(markdown: string, index: number): string {
  return edit(markdown, (text) => {
    const { body } = splitMarkdown(text)
    const match = criterionMatches(body)[index]
    if (match?.index === undefined) return text
    // Mit dem Zeilenende dahinter.
    const { end } = criterionBlock(body, match)
    return text.slice(0, text.length - body.length) + body.slice(0, match.index) + body.slice(end + 1)
  })
}

/** Wie `edit`, aber die Änderung bekommt den Text nach dem Frontmatter und davor `head` (Frontmatter samt Zeilenende). */
function editBody(markdown: string, change: (body: string, head: string) => string): string
function editBody(markdown: HeadEdit, change: (body: string, head: string) => string): HeadEdit
function editBody(markdown: HeadEdit, change: (body: string, head: string) => string): HeadEdit {
  return edit(markdown, (text) => {
    const { body } = splitMarkdown(text)
    return change(body, text.slice(0, text.length - body.length))
  })
}

/** Die Überschrift „Comments“ im Text, wenn es sie gibt. */
function commentsHeading(body: string): RegExpExecArray | null {
  return new RegExp(COMMENTS_HEADING.source, 'mi').exec(body)
}

/**
 * Hängt ein Kriterium an die letzte Checkliste an. Ohne Checkliste entsteht
 * der Abschnitt `heading` vor „## Comments“ oder am Ende.
 */
export function addCriterion(markdown: string, label: string, heading: string, plan?: CheckPlan): string {
  const line = criterionMarkdown({ label, plan })
  return editBody(markdown, (body, head) => {
    const last = criterionMatches(body).at(-1)
    if (last?.index !== undefined) {
      const { end } = criterionBlock(body, last)
      return head + body.slice(0, end) + `\n${line}` + body.slice(end)
    }
    const section = `## ${heading}\n\n${line}\n\n`
    const comments = commentsHeading(body)
    if (comments) return head + body.slice(0, comments.index) + section + body.slice(comments.index)
    return head + body.replace(/\n*$/, '\n\n') + section.replace(/\n+$/, '\n')
  })
}

const LEGACY_STATUS = /^((?:\*\*)?Status:(?:\*\*)?[ \t]*)([^\n]*)$/im

/** Setzt das Statuswort in der Zeile `**Status:**`; ein Kommentar dahinter entfällt. `undefined` ohne die Zeile. */
function withStatusLine(body: string, status: string): string | undefined {
  const found = LEGACY_STATUS.exec(ticketPart(body))
  if (!found) return undefined
  return body.slice(0, found.index) + `${found[1]}${status}` + body.slice(found.index + found[0].length)
}

/** Der Text ohne die Zeile `**Status:**` und die Leerzeile dahinter, wenn davor schon eine steht. */
function withoutStatusLine(body: string): string {
  const found = LEGACY_STATUS.exec(ticketPart(body))
  if (!found) return body
  const before = body.slice(0, found.index)
  const after = body.slice(found.index + found[0].length).replace(/^\n/, '')
  return before + (/(?:^|\n)\n$/.test(before) ? after.replace(/^\n/, '') : after)
}

/**
 * Nach einer Änderung des Status oder der Spalte: Steht der Kopf erst jetzt in der eigenen Form, fällt die Statuszeile im Text weg. Dort
 * ändert `setStatus` nur den Kopf, und mit der nächsten Änderung nennten beide verschiedene.
 */
export function withOneStatus(before: HeadEdit, after: HeadEdit): HeadEdit {
  if (typeof before !== 'string' || typeof after !== 'string') return after
  if (!isForeign(before) || isForeign(after) || !hasField(after, 'status')) return after
  return editBody(after, (body, head) => head + withoutStatusLine(body))
}

/**
 * Setzt den Tracker-Status dort, wo er steht: im Frontmatter oder in der
 * Zeile `**Status:**`. Ein Kommentar hinter dem alten Statuswort entfällt.
 * Ohne beides kommt die Zeile unter die Überschrift.
 */
export function setStatus(markdown: HeadEdit, status: string): HeadEdit {
  const checked = readable(markdown, 'status')
  if (typeof checked !== 'string') return checked
  // Ein gemerkter Status aus einem Blocktext kann mehrere Zeilen haben.
  const line = oneLine(status)
  if (hasField(checked, 'status')) {
    const next = setField(checked, 'status', status)
    // Bei einem Kopf, den es nicht las, schrieb Minimap den Status früher in den Text; beide nennen danach denselben.
    return isForeign(checked) ? editBody(next, (body, head) => head + (withStatusLine(body, line) ?? body)) : next
  }
  return editBody(checked, (body, head) => {
    const changed = withStatusLine(body, line)
    if (changed !== undefined) return head + changed
    // Eine Überschrift in einem Code-Block zählt nicht: Dort läse der Leser die Zeile nicht.
    const heading = /^#[ \t]+[^\n]*\n/m.exec(ticketPart(body))
    const at = heading ? heading.index + heading[0].length : 0
    return head + body.slice(0, at) + `\n**Status:** ${line}\n` + (heading ? '' : '\n') + body.slice(at)
  })
}

/**
 * Setzt den Status von Hand (workflow-board/43): Nur das Statuswort wechselt, ein
 * Kommentar dahinter bleibt („ready-for-human — wartet auf einen Mac“).
 * `current`: die bisherige Statuszeile. `stage` entfällt, damit die Karte
 * dem neuen Status in seine Spalte folgt.
 */
export function changeStatus(markdown: HeadEdit, current: string, status: string): HeadEdit {
  const rest = /^[`*_]*[\w-]+[`*_]*(.*)$/s.exec(current.trim())?.[1] ?? ''
  const line = `${status}${rest.trimEnd()}`
  return withOneStatus(markdown, removeField(setStatus(markdown, line), 'stage'))
}

/** Archiviert ein Ticket. `previous`: die bisherige Statuszeile, für `restoreTicket`. */
export function archiveTicket(markdown: HeadEdit, previous: string): HeadEdit {
  const next = setStatus(markdown, 'archived')
  return withOneStatus(markdown, previous ? setField(next, 'archived_from', previous) : next)
}

/** Holt ein Ticket aus dem Archiv: mit dem gemerkten Status, sonst `needs-triage`. */
export function restoreTicket(markdown: HeadEdit, previous: string): HeadEdit {
  const next = setStatus(readable(markdown, 'archived_from'), previous || 'needs-triage')
  return withOneStatus(markdown, removeField(next, 'archived_from'))
}

/** Schließt ein Ticket. `previous`: die bisherige Statuszeile, für `reopenTicket`. */
export function resolveTicket(markdown: HeadEdit, previous: string): HeadEdit {
  const next = setStatus(markdown, 'resolved')
  const isKept = previous && statusLineWord(previous) !== 'resolved'
  return withOneStatus(markdown, isKept ? setField(next, 'resolved_from', previous) : next)
}

/**
 * Öffnet ein geschlossenes Ticket wieder: mit dem gemerkten Status, sonst
 * `needs-triage`. Ohne Erinnerung entscheidet so wieder ein Mensch, was mit
 * dem Ticket geschieht, statt dass ein Agent es ungeprüft umsetzt.
 */
export function reopenTicket(markdown: HeadEdit, previous: string): HeadEdit {
  const next = setStatus(readable(markdown, 'resolved_from'), previous || 'needs-triage')
  return withOneStatus(markdown, removeField(next, 'resolved_from'))
}

/** Setzt ein Ticket beim Einstellen des Features auf `wontfix`, mit Vermerk und dem bisherigen Status in `sunset_from`. */
export function sunsetTicket(markdown: HeadEdit, previous: string, note: string): HeadEdit {
  const next = appendComment(setStatus(markdown, 'wontfix'), note)
  return withOneStatus(markdown, previous ? setField(next, 'sunset_from', previous) : next)
}

/** Holt ein Ticket beim Wiederbeleben zurück: Status aus `sunset_from`, mit Vermerk. */
export function reviveTicket(markdown: HeadEdit, previous: string, note: string): HeadEdit {
  const next = removeField(setStatus(readable(markdown, 'sunset_from'), previous), 'sunset_from')
  return appendComment(withOneStatus(markdown, next), note)
}

const LEGACY_SUNSET_REASON = /^(?:\*\*)?Sunset reason:(?:\*\*)?[^\n]*\n?/im

/**
 * Stellt ein Feature ein (`reason` gesetzt, auch leer) oder belebt es wieder
 * (`undefined`): Status `sunset` oder `active` in `spec.md`, der Grund daneben.
 * Beim Einstellen fallen die Markierungen (`FEATURE_MARKS`) weg (workflow-board/62):
 * Wiederbelebt gelten sie erst wieder, wenn jemand sie setzt.
 */
export function setSunset(markdown: HeadEdit, reason: string | undefined): HeadEdit {
  const next = withSunset(markdown, reason)
  return withOneStatus(markdown, reason === undefined ? next : FEATURE_MARKS.reduce<HeadEdit>(removeField, next))
}

function withSunset(markdown: HeadEdit, reason: string | undefined): HeadEdit {
  const text = reason === undefined ? undefined : singleLine(reason)
  const next = setStatus(markdown, reason === undefined ? 'active' : 'sunset')
  if (typeof next !== 'string') return next
  if (hasField(next, 'status')) {
    return text ? setField(next, 'sunset_reason', text) : removeField(next, 'sunset_reason')
  }
  return edit(next, (whole) => {
    const parts = splitMarkdown(whole)
    const head = whole.slice(0, whole.length - parts.body.length)
    let body = parts.body
    const old = LEGACY_SUNSET_REASON.exec(ticketPart(body))
    if (old) body = body.slice(0, old.index) + body.slice(old.index + old[0].length)
    const status = text ? LEGACY_STATUS.exec(ticketPart(body)) : undefined
    if (status) {
      const end = status.index + status[0].length
      body = body.slice(0, end) + `\n**Sunset reason:** ${text}` + body.slice(end)
    }
    return head + body
  })
}

/**
 * Neuer Name und neue Beschreibung eines Features in `spec.md`. Beide stehen
 * im Frontmatter, die Beschreibung nur dort. Die Überschrift ändert sich mit,
 * solange sie noch den alten Namen zeigt; der übrige Text bleibt.
 */
export function editFeatureSpec(
  markdown: string,
  before: { title: string },
  after: { title: string; description: string }
): HeadEdit {
  const title = after.title.replace(/\s+/g, ' ').trim()
  const description = after.description.trim()
  const same = (a: string, b: string): boolean => a.replace(/\s+/g, ' ').trim() === b.replace(/\s+/g, ' ').trim()
  const checked = readable(markdown, 'title', 'description')
  if (typeof checked !== 'string') return checked
  let next: HeadEdit = edit(checked, (text) => {
    const parts = splitMarkdown(text)
    const head = text.slice(0, text.length - parts.body.length)
    const heading = /^#[ \t]+(.+)$/m.exec(parts.body)
    const shown = heading?.[1]?.replace(/\\([\\`*_[\]<>!#])/g, '$1') ?? ''
    if (!heading || !same(shown, before.title)) return text
    return (
      head +
      parts.body.slice(0, heading.index) +
      `# ${headingText(title)}` +
      parts.body.slice(heading.index + heading[0].length)
    )
  })
  // Unverändertes bleibt, wie es geschrieben steht.
  const { frontmatter } = splitMarkdown(normalize(checked))
  const head = fieldReader(frontmatter)
  if (shownText(frontmatter, head, 'title') !== title) next = setField(next, 'title', title)
  if (!description) return removeField(next, 'description')
  const isSame = shownText(frontmatter, head, 'description').trim() === description
  return isSame ? next : setField(next, 'description', description)
}

/** Hängt eine Zeile an den Abschnitt „Comments“ an; ohne ihn entsteht er am Ende. */
export function appendComment(markdown: string, note: string): string
export function appendComment(markdown: HeadEdit, note: string): HeadEdit
export function appendComment(markdown: HeadEdit, note: string): HeadEdit {
  const line = `- ${singleLine(note)}`
  return editBody(markdown, (body, head) => {
    const comments = commentsHeading(body)
    if (!comments) return head + body.replace(/\n*$/, '\n\n') + `## Comments\n\n${line}\n`
    const start = comments.index + comments[0].length
    const following = /\n#{1,2}[ \t]/.exec(body.slice(start))
    const end = following ? start + following.index : body.length
    const before = body.slice(0, end).replace(/\s*$/, '')
    const after = body.slice(end).replace(/^\n+/, '')
    const gap = before.length === start ? '\n\n' : '\n'
    return head + before + gap + line + '\n' + (after ? `\n${after}` : '')
  })
}
