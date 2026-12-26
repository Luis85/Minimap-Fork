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
import {
  edit,
  escapeRegExp,
  fieldReader,
  frontmatterField,
  hasField,
  isBraced,
  normalize,
  readable,
  readList,
  removeField,
  setField,
  splitMarkdown,
  textOf,
  type HeadEdit
} from './head'
import { criterionMarkdown, headingText } from './new-markdown'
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

/** `NN-slug.md` im Ordner `issues/`. */
export const ISSUE_FILE = /^(\d+)-[^/\\]+\.md$/i

/** `**Label:** Wert` oder `Label: Wert` im Text eines Tickets, etwa für eine Zeile, die nicht zum Board gehört. */
export function legacyField(body: string, label: string): string | undefined {
  return new RegExp(`^(?:\\*\\*)?${escapeRegExp(label)}:(?:\\*\\*)?[ \\t]*([^\\n]+)`, 'mi')
    .exec(ticketPart(body))?.[1]
    ?.trim()
}

/** Höchstens so viele Nummern ergibt ein Bereich. */
const MAX_RANGE = 200

const pad = (number: string | number): string => String(number).padStart(2, '0')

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

/** Zerlegt eine ID aus `blockerId` in Feature (fehlt im selben Feature) und Nummer. */
export function splitBlockerId(id: string): { feature?: string | undefined; number: string } {
  const slash = id.lastIndexOf('/')
  return slash < 0 ? { number: id } : { feature: id.slice(0, slash), number: id.slice(slash + 1) }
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

/** Das Statuswort vorn, ohne Formatierung: „resolved — siehe unten“ ergibt `resolved`. */
export function statusLineWord(text: string): string {
  return /^[`*_]*([\w-]+)/.exec(text)?.[1]?.toLowerCase() ?? ''
}

/** Der Teil eines Pfads nach `<root>/<feature>/issues/`. */
export function ticketLocation(path: string): { feature: string; file: string; number: string } | undefined {
  const parts = path.split('/')
  const file = parts.at(-1) ?? ''
  const issues = parts.at(-2)
  const feature = parts.at(-3)
  const number = ISSUE_FILE.exec(file)?.[1]
  if (!feature || issues !== 'issues' || number === undefined) return undefined
  return { feature, file, number: pad(number) }
}

/** Eine Kennung, kein Link, Pfad oder Befehl. Unbekannte Ziele löst erst die Bibliothek auf. */
function studioLink(value: string) {
  const studio = value.trim()
  return /^[\w.-]{1,100}(?::[\w.-]{1,120})?$/.test(studio) ? { studio } : {}
}

/** Liest ein Ticket. `path` relativ zur Umgebung, `hash` vom Leser. */
export function readTicket(path: Ticket['path'], text: string, hash: string): Ticket | undefined {
  const location = ticketLocation(path)
  if (!location) return undefined
  const markdown = normalize(text)
  const { frontmatter, body } = splitMarkdown(markdown)
  const field = (key: string): string => textOf(frontmatterField(frontmatter, key))
  // Was Minimap selbst schreibt, liest es in jeder Form des Kopfs; daraus entstehen neue Werte.
  const own = fieldReader(frontmatter)
  const statusText = textOf(own('status')) || legacyField(body, 'Status') || ''
  const blockedByField = frontmatterField(frontmatter, 'blocked_by')
  return {
    path,
    feature: location.feature,
    number: location.number,
    title: field('title') || /^#[ \t]+(?:#?\d+:[ \t]*)?(.+)$/m.exec(body)?.[1]?.trim() || location.file.slice(0, -3),
    description: field('description') || legacyField(body, 'What to build') || '',
    type: (field('type') || legacyField(body, 'Type') || 'task').toLowerCase(),
    status: statusLineWord(statusText),
    statusText,
    stage: textOf(own('stage')),
    ...studioLink(field('studio')),
    blockedBy:
      blockedByField === undefined
        ? legacyBlockers(legacyField(body, 'Blocked by'))
        : readList(blockedByField).map((value) => blockerId(value) ?? pad(value.replace(/^#/, ''))),
    criteria: criteriaOf(body),
    references: [...new Set(readList(own('references')))],
    sessions: sessionIdsIn(readList(own('sessions'))),
    archivedFrom: textOf(own('archived_from')),
    resolvedFrom: textOf(own('resolved_from')),
    sunsetFrom: textOf(own('sunset_from')),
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

/** Roh gelesen, damit `"true"` als Text aus bleibt. */
function hasMark(own: ReturnType<typeof fieldReader>, mark: FeatureMark): boolean {
  const raw = own(mark)
  return typeof raw === 'string' && MARK_ON.test(raw)
}

/** Name und Beschreibung, wie das Board sie zeigt: Was hinter ` #` steht, gehört dort wie bisher zum Text. */
function shownText(frontmatter: string | undefined, own: ReturnType<typeof fieldReader>, key: string): string {
  const value = own(key)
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
  const own = fieldReader(frontmatter)
  const sunset = statusLineWord(textOf(own('status')) || legacyField(body, 'Status') || '') === 'sunset'
  const sunsetReason = sunset ? textOf(own('sunset_reason')) || legacyField(body, 'Sunset reason') || '' : ''
  const title =
    shownText(frontmatter, own, 'title').replace(/\s*\n\s*/g, ' ') || /^#[ \t]+(.+)$/m.exec(body)?.[1]?.trim()
  const fallback = id.replace(/[-_]+/g, ' ').replace(/^./u, (letter) => letter.toUpperCase())
  // Die Beschreibung steht nur im Frontmatter, nie im Text.
  const description = shownText(frontmatter, own, 'description')
  // Das Epic steht nur im Frontmatter (workflow-board/48).
  const epic = textOf(own('epic')).trim()
  const ideas = [
    ...new Set(readList(frontmatterField(frontmatter, 'ideas')).filter((id) => /^ideen\/\d{2,}$/.test(id)))
  ]
  // Sessions am Feature selbst (sessions/54), wie `sessions:` im Ticket.
  const sessions = sessionIdsIn(readList(own('sessions')))
  return {
    title: title || fallback,
    description,
    sunset,
    sunsetReason,
    epic,
    ...(ideas.length && { ideas }),
    ...studioLink(textOf(frontmatterField(frontmatter, 'studio'))),
    ...bucketMark(textOf(frontmatterField(frontmatter, IMPORTED_BUCKET))),
    sessions,
    autopilot: hasMark(own, 'autopilot'),
    fastlane: hasMark(own, 'fastlane')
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

/**
 * Setzt den Tracker-Status dort, wo er steht: im Frontmatter oder in der
 * Zeile `**Status:**`. Ein Kommentar hinter dem alten Statuswort entfällt.
 * Ohne beides kommt die Zeile unter die Überschrift.
 */
export function setStatus(markdown: HeadEdit, status: string): HeadEdit {
  const checked = readable(markdown, 'status')
  if (typeof checked !== 'string') return checked
  // Ein gemerkter Status aus einem Blocktext kann mehrere Zeilen haben.
  const line = status.replace(/\s*\n\s*/g, ' ')
  if (hasField(checked, 'status')) {
    const next = setField(checked, 'status', status)
    // Bei einem Kopf in Klammern schrieb Minimap den Status früher in den Text; beide nennen danach denselben.
    return isBraced(checked) ? editBody(next, (body, head) => head + (withStatusLine(body, line) ?? body)) : next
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
  return removeField(setStatus(markdown, line), 'stage')
}

/** Archiviert ein Ticket. `previous`: die bisherige Statuszeile, für `restoreTicket`. */
export function archiveTicket(markdown: HeadEdit, previous: string): HeadEdit {
  const next = setStatus(markdown, 'archived')
  return previous ? setField(next, 'archived_from', previous) : next
}

/** Holt ein Ticket aus dem Archiv: mit dem gemerkten Status, sonst `needs-triage`. */
export function restoreTicket(markdown: HeadEdit, previous: string): HeadEdit {
  return removeField(setStatus(readable(markdown, 'archived_from'), previous || 'needs-triage'), 'archived_from')
}

/** Schließt ein Ticket. `previous`: die bisherige Statuszeile, für `reopenTicket`. */
export function resolveTicket(markdown: HeadEdit, previous: string): HeadEdit {
  const next = setStatus(markdown, 'resolved')
  return previous && statusLineWord(previous) !== 'resolved' ? setField(next, 'resolved_from', previous) : next
}

/**
 * Öffnet ein geschlossenes Ticket wieder: mit dem gemerkten Status, sonst
 * `needs-triage`. Ohne Erinnerung entscheidet so wieder ein Mensch, was mit
 * dem Ticket geschieht, statt dass ein Agent es ungeprüft umsetzt.
 */
export function reopenTicket(markdown: HeadEdit, previous: string): HeadEdit {
  return removeField(setStatus(readable(markdown, 'resolved_from'), previous || 'needs-triage'), 'resolved_from')
}

/** Setzt ein Ticket beim Einstellen des Features auf `wontfix`, mit Vermerk und dem bisherigen Status in `sunset_from`. */
export function sunsetTicket(markdown: HeadEdit, previous: string, note: string): HeadEdit {
  const next = appendComment(setStatus(markdown, 'wontfix'), note)
  return previous ? setField(next, 'sunset_from', previous) : next
}

/** Holt ein Ticket beim Wiederbeleben zurück: Status aus `sunset_from`, mit Vermerk. */
export function reviveTicket(markdown: HeadEdit, previous: string, note: string): HeadEdit {
  return appendComment(removeField(setStatus(readable(markdown, 'sunset_from'), previous), 'sunset_from'), note)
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
  return reason === undefined ? next : FEATURE_MARKS.reduce<HeadEdit>(removeField, next)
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
  const own = fieldReader(frontmatter)
  if (shownText(frontmatter, own, 'title') !== title) next = setField(next, 'title', title)
  if (!description) return removeField(next, 'description')
  const isSame = shownText(frontmatter, own, 'description').trim() === description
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
