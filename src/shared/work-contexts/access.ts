/**
 * Zugriffe auf Arbeitsstände (M15, Ticket 51; D03, D17, D19–D21, D25, D28, ADR 0029): eine
 * gemeinsame Prüfung für Abschnitt, Rolle, Empfänger, Zweck und Zeitpunkt. Jeder Leser und
 * Schreiber ruft sie, der Bestand mit den gespeicherten Freigaben in derselben Transaktion wie die
 * Wirkung. Rechte liegen außerhalb der Revisionen: Eine alte Fassung bringt keine alten Rechte mit.
 *
 * Abschnitte sind hier nur ihr Schlüssel (`entries.ts`); Vorlagen, Namen, Reihenfolge und die
 * Oberfläche der Freigaben folgen mit Ticket 54 und hängen an demselben Schlüssel.
 */
import * as v from 'valibot'

/** Vier Stufen des Agentenzugriffs je Abschnitt (D20). */
export const SECTION_ROLES = ['private', 'read', 'suggest', 'edit'] as const
type SectionRole = (typeof SECTION_ROLES)[number]

/**
 * Wozu ein Zugriff dient. Lesende Zwecke legen Inhalt offen; `suggest` hinterlegt einen offenen
 * Beitrag; `write` ändert den bestätigten Inhalt; `export` nimmt ihn in eine Markdown-Vorschau auf.
 */
export const ACCESS_PURPOSES = [
  'read',
  'list',
  'search',
  'compare',
  'history',
  'milestone',
  'export',
  'suggest',
  'write'
] as const
export type AccessPurpose = (typeof ACCESS_PURPOSES)[number]

/**
 * Warum die Prüfung ablehnt; eine geschlossene Menge. `private`: der Abschnitt ist privat;
 * `read-only`: nur lesen; `suggest-only`: nur vorschlagen; `confirmation-required`: Bearbeiten mit
 * bestehender Bestätigungspflicht; `not-exported`: vom Export ausgenommen; `source-read-only`: der
 * Stand dient der Session nur als zusätzliche Quelle; `durable-read-only`: ein Dauerrecht erlaubt nur
 * Lesen; `no-grant`: keine Freigabe; `revoked`: die Freigabe ist widerrufen; `identity-changed`:
 * Instanz, Agent oder Konto der Session weichen ab, neue Bestätigung nötig; `unclear-identity`:
 * externer Terminal, Unteragent oder unbekannte Session; `title-reserved`: der Titel gehört keinem
 * Abschnitt, Agenten ändern ihn nicht; `user-only`: Entwürfe und Anlegen bleiben beim Nutzer.
 */
export const ACCESS_REASONS = [
  'private',
  'read-only',
  'suggest-only',
  'confirmation-required',
  'not-exported',
  'source-read-only',
  'durable-read-only',
  'no-grant',
  'revoked',
  'identity-changed',
  'unclear-identity',
  'title-reserved',
  'user-only'
] as const
export type AccessReason = (typeof ACCESS_REASONS)[number]

/** Eine Ablehnung der Prüfung, wie `relink` mit eigenem Feld für den Grund. */
export type Denied = { reason: 'denied'; cause: AccessReason }
export const deniedSchema = v.object({ reason: v.literal('denied'), cause: v.picklist(ACCESS_REASONS) })

const key = v.pipe(v.string(), v.nonEmpty(), v.maxLength(200))
const id = v.pipe(v.string(), v.uuid())
const stamp = v.pipe(v.number(), v.safeInteger(), v.minValue(0))
const section = v.pipe(v.string(), v.regex(/^[a-z][a-z0-9-]{0,63}$/))

/** Ein Agent, dessen Session, Anbieterinstanz, Agent und Konto der Hauptprozess bestätigt hat. */
export const agentRecipientSchema = v.object({
  kind: v.literal('agent'),
  session: key,
  instance: key,
  agent: key,
  account: key
})
export type AgentRecipient = v.InferOutput<typeof agentRecipientSchema>

/** Warum eine Identität ungeklärt ist (Forschung 46): Ohne Nachweis kein automatischer Zugriff. */
export const UNCLEAR_IDENTITIES = ['external-terminal', 'sub-agent', 'unknown-session'] as const
export const recipientSchema = v.variant('kind', [
  v.object({ kind: v.literal('user') }),
  agentRecipientSchema,
  v.object({ kind: v.literal('unclear'), cause: v.picklist(UNCLEAR_IDENTITIES) })
])
/** Wer zugreift: der Nutzer im Fenster, ein bestätigter Agent oder eine ungeklärte Identität. */
export type Recipient = v.InferOutput<typeof recipientSchema>

/**
 * Die Rechte eines Abschnitts. `role` gilt für Agenten; `confirm` verlangt die Bestätigung des
 * Nutzers auch bei `edit` (D21); `export` regelt die Markdown-Vorschau getrennt (D17). Fehlt die
 * Zeile, gilt `privateRight`: Eigene Abschnitte beginnen privat (D34).
 */
export const sectionRightSchema = v.object({
  section,
  role: v.picklist(SECTION_ROLES),
  confirm: v.boolean(),
  export: v.boolean()
})
export type SectionRight = v.InferOutput<typeof sectionRightSchema>
const privateRight = (key: string): SectionRight => ({ section: key, role: 'private', confirm: true, export: false })

/**
 * Eine Freigabe an einem Stand. `session` gilt für genau eine Session mit Instanz, Agent und
 * Konto; `durable` liest über Sessions hinweg für denselben Agenten und dasselbe Konto (D19).
 * `use`: Schreibziel oder zusätzliche, stets schreibgeschützte Quelle. Ein Widerruf ist endgültig;
 * eine neue Freigabe bekommt eine neue ID.
 */
export const grantSchema = v.object({
  id,
  scope: v.picklist(['session', 'durable']),
  use: v.picklist(['target', 'source']),
  session: v.optional(key),
  instance: v.optional(key),
  agent: key,
  account: key,
  created: stamp,
  revoked: v.optional(stamp)
})
export type Grant = v.InferOutput<typeof grantSchema>

/** Was ein Nutzer neu freigibt; der Empfänger ist vom Hauptprozess bestätigt. */
export const newGrantSchema = v.object({
  scope: grantSchema.entries.scope,
  use: grantSchema.entries.use,
  recipient: agentRecipientSchema
})
export type NewGrant = v.InferOutput<typeof newGrantSchema>

/** Abschnittsrechte und Freigaben eines Stands, auch widerrufene. */
export const accessStateSchema = v.object({ sections: v.array(sectionRightSchema), grants: v.array(grantSchema) })
export type AccessState = v.InferOutput<typeof accessStateSchema>

/**
 * Was ein erlaubter Zugriff bewirken darf: `disclose` Inhalt zeigen, `propose` einen offenen
 * Beitrag hinterlegen (der bestätigte Inhalt bleibt), `apply` direkt ändern, `confirm` ändern erst
 * nach Bestätigung des Nutzers.
 */
type Effect = 'disclose' | 'propose' | 'apply' | 'confirm'
export type AccessDecision = { effect: Effect } | Denied

export interface AccessQuestion {
  recipient: Recipient
  purpose: AccessPurpose
  /** Der Zeitpunkt der Wirkung; eine später erteilte Freigabe gilt nicht rückwirkend. */
  at: number
  /** Ohne Abschnitt: der Stand als Ganzes (Liste, Historie, Titel). */
  section?: string | undefined
  /** Die heutigen Rechte und Freigaben, nie die einer früheren Fassung (D25). */
  state: AccessState
}

const deny = (cause: AccessReason): Denied => ({ reason: 'denied', cause })
const READING: ReadonlySet<AccessPurpose> = new Set(['read', 'list', 'search', 'compare', 'history', 'milestone'])

/** Die gültige Freigabe eines bestätigten Agenten, oder warum es keine gibt. */
function grantOf(grants: readonly Grant[], who: AgentRecipient, at: number): { grant: Grant } | Denied {
  const sameAgent = (grant: Grant) => grant.agent === who.agent && grant.account === who.account
  const inSession = grants.filter((grant) => grant.scope === 'session' && grant.session === who.session)
  const exact = inSession.filter((grant) => grant.instance === who.instance && sameAgent(grant))
  const durable = grants.filter((grant) => grant.scope === 'durable' && sameAgent(grant))
  const live = (grant: Grant) => grant.revoked === undefined && grant.created <= at
  const found = exact.find(live) ?? durable.find(live)
  if (found) return { grant: found }
  if ([...exact, ...durable].some((grant) => grant.revoked !== undefined)) return deny('revoked')
  return deny(inSession.length && !exact.length ? 'identity-changed' : 'no-grant')
}

/** Was die Rolle eines Abschnitts für den Zweck zulässt. */
function byRole(right: SectionRight | undefined, purpose: AccessPurpose, grant?: Grant): AccessDecision {
  if (right?.role === 'private') return deny('private')
  if (READING.has(purpose)) return { effect: 'disclose' }
  if (purpose === 'export') return !right || right.export ? { effect: 'disclose' } : deny('not-exported')
  if (grant?.scope === 'durable') return deny('durable-read-only')
  if (grant?.use === 'source') return deny('source-read-only')
  if (!right) return deny('title-reserved')
  if (right.role === 'read') return deny('read-only')
  if (purpose === 'suggest') return { effect: 'propose' }
  if (right.role === 'suggest') return deny('suggest-only')
  return { effect: right.confirm ? 'confirm' : 'apply' }
}

/** Die Rechte eines Abschnitts; ohne gespeicherte Zeile privat. */
export function rightOf(state: AccessState, key: string): SectionRight {
  return state.sections.find((right) => right.section === key) ?? privateRight(key)
}

/**
 * Die zentrale Prüfung. Der Nutzer im Fenster ist Eigentümer: Er liest und ändert alles, nur der
 * Export achtet auf die Abschnittsrechte. Ein Agent braucht eine gültige Freigabe und die Rolle des
 * Abschnitts; eine ungeklärte Identität erhält nichts.
 */
export function checkAccess({ recipient, purpose, at, section, state }: AccessQuestion): AccessDecision {
  if (recipient.kind === 'unclear') return deny('unclear-identity')
  const right = section === undefined ? undefined : rightOf(state, section)
  if (recipient.kind === 'user') {
    if (purpose === 'export') return byRole(right, purpose)
    return { effect: purpose === 'write' ? 'apply' : purpose === 'suggest' ? 'propose' : 'disclose' }
  }
  const found = grantOf(state.grants, recipient, at)
  return 'grant' in found ? byRole(right, purpose, found.grant) : found
}

/** Gilt eine Entscheidung als erlaubt. */
export const allowed = (decision: AccessDecision): decision is { effect: Effect } => 'effect' in decision
