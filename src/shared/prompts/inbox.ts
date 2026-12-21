/**
 * Der Prompt der Inbox (cli-aufrufe/18, ADR 0046): Rahmen und Abschnittsnamen kommen aus dem Katalog (`inbox.*`) in
 * der Sprache, die der Aufrufer als `PromptText` gibt. Rolle des Profils, Vorlage, Auftrag und Verlauf sind Inhalte
 * des Nutzers: Sie stehen hinter den Namen und werden nie nach Platzhaltern gelesen.
 *
 * Jeder Abschnitt wird für sich gekürzt (`clip`: Kopf, `[…]`, Ende, in UTF-8-Bytes), mit den Grenzen von heute. Der
 * alte Weg (ohne `schemaVersion: 2`) behielt beim Verlauf nur das Ende; jetzt bleibt auch der Kopf.
 */
import { clip, measure } from './clip'
import type { PromptText } from './compose'
import type { PromptInput } from './input'

/** Eine Nachricht im Verlauf: Absender und Text. */
interface InboxEntry {
  from: string
  body: string
}

export interface InboxPrompt {
  /** `profile.body`. */
  role: string
  /** Der Text der Vorlage des Profils. */
  template?: string | undefined
  recipients: readonly string[]
  /** Absender des Auftrags. */
  from: string
  /** Text und Verweise des Auftrags (`assignmentInput`). */
  assignment: PromptInput
  history: readonly InboxEntry[]
}

export interface ManagedInboxPrompt extends InboxPrompt {
  thread: string
  message: string
  actor: string
  /** Die Nachricht erlaubt parallele Delegation (`continuation`). */
  delegation: boolean
  /** Anforderungen und Verweise als JSON. */
  requirements: string
  parent?: { id: string; body: string } | undefined
}

/** Der Auftrag als Eingabe: Verweise mit Pfad oder Kennung, ohne Inhalt, denn Pfade werden für den Turn nicht gelesen. */
export function assignmentInput(text: string, references: readonly ({ path: string } | { id: string })[]): PromptInput {
  const path = (reference: { path: string } | { id: string }) => ('path' in reference ? reference.path : reference.id)
  return { text, references: references.map((item) => ({ path: path(item), content: '' })), images: [], skills: [] }
}

/** Setzt die Werte in einem Durchgang ein: Ein `{{…}}` oder `$&` in einem Wert bleibt, wie es ist. */
function fill(text: string, values: Readonly<Record<string, string>>): string {
  return text.replace(/\{\{([^{}]+)\}\}/g, (whole, name: string) =>
    Object.hasOwn(values, name) ? values[name]! : whole
  )
}

const bytes = (text: string, limit: number) => clip(text, limit, 'bytes')
const LEGACY_LIMIT = 64 * 1024

/** Der alte Weg: Rolle mit Vorlage und Empfängern, Auftrag mit Verweisen, Verlauf; zusammen höchstens 64 KiB. */
export function legacyInboxPrompt(parts: InboxPrompt, text: PromptText): string {
  const recipients = text('inbox.section.recipients') + ' ' + parts.recipients.join(', ')
  const role = bytes([parts.role, parts.template, recipients].filter(Boolean).join('\n\n'), LEGACY_LIMIT / 4)
  const references = parts.assignment.references.map(({ path }) => path)
  const details = references.length ? '\n' + text('inbox.section.references') + ' ' + references.join(', ') : ''
  const heading = fill(text('inbox.section.assignment'), { from: parts.from })
  const assignment = bytes(heading + '\n' + parts.assignment.text + details, LEGACY_LIMIT / 2)
  const prefix =
    text('inbox.section.role') + '\n' + role + '\n\n' + assignment + '\n\n' + text('inbox.section.history') + '\n'
  const history = parts.history.map(({ from, body }) => from + '\n' + body).join('\n\n')
  return prefix + bytes(history, LEGACY_LIMIT - measure(prefix, 'bytes') - 100)
}

/** Der verwaltete Weg: Abschnitte mit eigenen Grenzen, leere fallen weg. */
export function managedInboxPrompt(parts: ManagedInboxPrompt, text: PromptText): string {
  const { parent } = parts
  const ids = { thread: parts.thread, message: parts.message, actor: parts.actor }
  const history = parts.history.map(({ from, body }) => bytes(from + '\n' + body, 1250))
  return [
    text('inbox.section.role') + ' ' + bytes([parts.role, parts.template].filter(Boolean).join('\n'), 8192),
    text('inbox.section.recipients') + ' ' + bytes(parts.recipients.join(', '), 2048),
    parts.delegation ? text('inbox.delegation') : '',
    fill(text('inbox.section.thread'), ids),
    text('inbox.frame'),
    fill(text('inbox.section.assignment'), { from: parts.from }) + '\n' + bytes(parts.assignment.text, 24576),
    text('inbox.section.requirements') + ' ' + bytes(parts.requirements, 4096),
    parent ? fill(text('inbox.section.parent'), { id: parent.id }) + '\n' + bytes(parent.body, 4096) : '',
    text('inbox.section.recent-history') + '\n' + history.join('\n\n')
  ]
    .filter(Boolean)
    .join('\n\n')
}
