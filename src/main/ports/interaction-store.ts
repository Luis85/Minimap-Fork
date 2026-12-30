/**
 * Port „Interaktionsspeicher“ (agent-driven-interactions/06, architektur.md
 * Schritt 4 und Speicher und Konflikte): Stand, Antwortereignis und
 * Zustellauftrag einer Interaktion je Umgebung im lokalen App-Speicher.
 * Umgesetzt in `adapters/app-data/interaction-store.ts` über `AppData`.
 *
 * - `commit` schreibt Ereignis, neuen Stand und ausstehenden Zustellauftrag in
 *   einem Zug; erst danach darf die App „Gespeichert“ zeigen.
 * - Ein Auftrag ist `stored`, bis eine Empfangsbestätigung (`acknowledge`) ihn
 *   auf `delivered` setzt. Eine Wiederholung trägt dieselbe `eventId`;
 *   `markAttempt` zählt sie nur.
 * - In die Outbox kommen nur bestätigte Antworten und der Ablauf aus `commit`. Die Ansicht
 *   eines Checkpoints (Entwürfe, Auswahl) bleibt lokal und wird nie zugestellt.
 * - Unlesbare Teile werden isoliert und als Verlust benannt; gelesen wird der
 *   letzte gültige Stand, ohne einen Agenten oder eine Session zu starten.
 * - Ist die Frist einer Interaktion um (`outlived`, die Wahl des Nutzers in
 *   `PageKeeping`), lässt Lesen sie aus, und das nächste Schreiben der Umgebung
 *   oder `tidy` entfernt sie. Wer auf eine Antwort wartet oder einen Auftrag
 *   aussteht hat, bleibt immer. Mit ihr enden ihre gemerkten requestKeys; solange
 *   es ihre Session gibt, bleibt ein Rest ohne Inhalt (`GonePage`).
 *
 * - Je Interaktion bleibt die Versionshistorie (Ticket 17, Q34, Q91): ein Schnappschuss je Inhaltsfassung,
 *   angelegt, sobald `save` oder `commit` eine neue Fassung sieht, begrenzt in `versions.ts`. Eine Datei
 *   des Formats 1 (vor Ticket 17) wird gelesen; ihre Historie entsteht aus den gemerkten Ständen.
 *
 * Kein Aufruf wirft: Ergebnisse tragen den Wert oder einen geschlossenen Grund.
 */
import type { SessionId } from '../../shared/brands'
import type { Refused } from '../../shared/file-problem'
import type { CheckpointView } from '../../shared/interactions/checkpoint'
import type { InteractionEvent } from '../../shared/interactions/events'
import type { InteractionEventId, InteractionId } from '../../shared/interactions/ids'
import { isOpen, type Interaction } from '../../shared/interactions/interaction'
import { RETENTION_LIMIT_MS, type PageRetention } from '../../shared/interactions/retention'
import type { StoredVersion, VersionTime } from '../../shared/interactions/versions'

/**
 * - `unavailable`: Die Datei ließ sich nicht lesen oder schreiben; nichts hat sich geändert.
 * - `corrupt`: Die ganze Datei ist kein lesbarer Speicher; es gibt keinen gültigen Stand.
 * - `unsupported-version`: Eine neuere Fassung der App schrieb die Datei; sie bleibt unberührt.
 * - `conflict`: veraltete Basis, ein überschriebenes Ereignis oder dieselbe `eventId` mit anderem Inhalt.
 * - `missing`: Interaktion oder Auftrag gibt es nicht.
 * - `invalid`: Der übergebene Stand passt nicht zum Speicherschema; nichts wird geschrieben.
 */
export type InteractionStoreReason =
  | 'unavailable'
  | 'corrupt'
  | 'unsupported-version'
  | 'conflict'
  | 'missing'
  | 'invalid'

type ReadReason = 'unavailable' | 'corrupt' | 'unsupported-version'

/** Ein Zustellauftrag (Outbox: eventId, Empfänger); der Inhalt steht im Ereignis der Interaktion. */
export interface DeliveryJob {
  interactionId: InteractionId
  eventId: InteractionEventId
  sequence: number
  recipient: string
  state: 'stored' | 'delivered'
  /** Wie oft der Adapter das Ereignis angeboten hat. */
  attempts: number
  storedAt: number
  lastAttemptAt?: number
  deliveredAt?: number
}

/** So lange bleibt eine erledigte Interaktion nach ihrer letzten Änderung höchstens, wenn es ihre Session nicht mehr gibt. */
export const RETENTION_MS = RETENTION_LIMIT_MS['30-days']

/**
 * Gibt es die Session noch, aus der eine Interaktion kommt (remote-control/255)? Auch eine archivierte zählt. Wer es
 * nicht weiß, sagt ja: Sonst ginge verloren, was noch jemand sucht.
 */
export type SessionLives = (sessionId: SessionId) => boolean

/** Was über die Aufbewahrung entscheidet (remote-control/256). */
export interface PageKeeping {
  lives: SessionLives
  /** Ob jemand die Session ausdrücklich löschte: Auf ihre Fragen und Antworten wartet niemand mehr (remote-control/382). */
  isDeleted?: SessionLives
  /** Die Wahl des Nutzers; `undefined`, wenn sie sich nicht lesen lässt: Dann fällt nichts nach Frist weg. */
  retention(): PageRetention | undefined
  /** Diese Interaktionen stehen nicht mehr in der Datei. */
  removed?(ids: readonly InteractionId[]): void
}

/** Ohne Angaben: keine Session bekannt, die Vorgabe der Frist. */
export const DEFAULT_KEEPING: PageKeeping = { lives: () => false, retention: () => 'session' }

/** Was von einer entfernten Interaktion bleibt, damit der Verlauf ihrer Session sie nennen kann; ohne Titel und Inhalt. */
export interface GonePage {
  id: InteractionId
  sessionId: SessionId
  purpose: Interaction['purpose']
  /** Wann der Agent sie speicherte, soweit bekannt; die älteste zuerst. */
  savedAt: number[]
}

/** Eine Frage, auf deren Antwort jemand wartet, oder eine Antwort, die ihr Agent noch nicht hat. */
const isAwaited = ({ state, mode }: Interaction, jobs: readonly DeliveryJob[]): boolean =>
  (isOpen(state) && mode !== 'informational') || jobs.some((job) => job.state !== 'delivered')

/**
 * Ist die Frist eines Eintrags um? Sie zählt ab der letzten Änderung (Stand, Versuch, Zustellung) und gilt auch für
 * offene Berichte. Wer auf eine Antwort wartet, bleibt. Mit der Wahl `session` bleibt alles, solange es die Session
 * gibt, und ein offener Bericht auch danach: Ob es eine Session im Terminal noch gibt, weiß Minimap nicht. Ohne
 * Session gilt für Erledigtes höchstens `RETENTION_MS`, und ist sie gelöscht, für jeden Bericht. Mit ihr endet auch das
 * Warten.
 */
export function outlived(
  latest: Restored,
  jobs: readonly DeliveryJob[],
  now: number,
  { lives, isDeleted, retention }: Pick<PageKeeping, 'lives' | 'isDeleted'> & { retention: PageRetention | undefined }
): boolean {
  const { interaction, savedAt } = latest
  const isOwnerDeleted = isDeleted?.(interaction.owner.sessionId) === true
  if (isAwaited(interaction, jobs) && isOwnerDeleted) return true
  if (retention === undefined || isAwaited(interaction, jobs)) return false
  const idle = now - Math.max(savedAt, ...jobs.map((job) => Math.max(job.deliveredAt ?? 0, job.lastAttemptAt ?? 0)))
  if (retention !== 'session' && idle > RETENTION_LIMIT_MS[retention]) return true
  const settled = retention !== 'session' || isOwnerDeleted || !isOpen(interaction.state)
  return settled && idle > RETENTION_MS && !lives(interaction.owner.sessionId)
}

/** Ein ausstehender Auftrag mit dem Ereignis, das zugestellt werden soll. */
export interface PendingDelivery {
  job: DeliveryJob
  event: InteractionEvent
}

/** Der letzte gültige Stand einer Interaktion. */
export interface Restored {
  interaction: Interaction
  view: CheckpointView
  savedAt: number
}

/**
 * Ein benannter Verlust: `file` (die ganze Datei war unlesbar und liegt als
 * Sicherung daneben), `interaction` (ein Eintrag ohne gültigen Stand),
 * `revision` (ein Stand, ältere gelten weiter) oder `job` (ein Zustellauftrag).
 * Die Daten selbst bleiben in der Quarantäne der Datei.
 */
export interface Loss {
  kind: 'file' | 'interaction' | 'revision' | 'job'
  /** Die Interaktion, soweit bekannt; leer bei `file`. */
  key: string
  at: number
}

interface EnvironmentRecords {
  /** `times`: die gemerkten Fassungen, die älteste zuerst; so liest eine Liste nicht je Interaktion die ganze Datei. */
  interactions: (Restored & { times: VersionTime[] })[]
  pending: PendingDelivery[]
  losses: Loss[]
  /** Was die Frist aus Sessions entfernt hat, die es noch gibt. */
  gone: GonePage[]
}

/** Ein neuer Stand ohne Ereignis: Anlage, neue Fassung, Schließen oder nur die Ansicht. */
export interface CheckpointWrite {
  interaction: Interaction
  view: CheckpointView
  /** Die Revision, auf der der Stand beruht; 0 bei einer neuen Interaktion. */
  base: number
}

/** Eine bestätigte Antwort: `event` ist das letzte Ereignis von `interaction`. */
export interface AnswerWrite extends CheckpointWrite {
  event: InteractionEvent
  recipient: string
}

export interface InteractionStore {
  /** Entfernt in allen Umgebungen, was seine Frist überschritten hat. */
  tidy(): Refused<InteractionStoreReason> | undefined
  /** Wie viele Interaktionen aller Umgebungen mit dieser Wahl sofort wegfielen, die jetzt noch da sind. */
  countOutlived(retention: PageRetention): number | Refused<ReadReason>
  /** Alle Interaktionen der Umgebung mit ihrem letzten gültigen Stand, die ausstehenden Aufträge und die Verluste. */
  load(environment: string): EnvironmentRecords | Refused<ReadReason>
  /** Der letzte gültige Stand einer Interaktion und ihre Verluste. */
  latest(environment: string, id: InteractionId): (Restored & { losses: Loss[] }) | Refused<ReadReason | 'missing'>
  /** Die gemerkten Fassungen einer Interaktion, die älteste zuerst, die gezeigte zuletzt (Ticket 17). */
  versions(environment: string, id: InteractionId): StoredVersion[] | Refused<ReadReason | 'missing'>
  /** Die Aufträge im Zustand `stored`, in der Folge ihrer Speicherung. */
  pending(environment: string): PendingDelivery[] | Refused<ReadReason>
  /** Wann `commit` dieses Ereignis speicherte, in ms; `undefined`, wenn der Speicher seinen Auftrag nicht kennt. */
  answeredAt(environment: string, id: InteractionId, eventId: string): number | undefined
  /** Speichert einen Stand ohne Zustellauftrag. Ereignisse dürfen nur angehängt werden. */
  save(environment: string, write: CheckpointWrite): { savedAt: number } | Refused<InteractionStoreReason>
  /**
   * Speichert Antwortereignis, Stand und Zustellauftrag in einem Zug. Dieselbe
   * `eventId` mit gleichem Inhalt ist eine Wiederholung (`repeated`, kein
   * zweiter Auftrag), mit anderem Inhalt `conflict`.
   */
  commit(
    environment: string,
    write: AnswerWrite
  ): { job: DeliveryJob; repeated: boolean } | Refused<InteractionStoreReason>
  /** Zählt einen Zustellversuch; ein zugestellter Auftrag bleibt unverändert. */
  markAttempt(
    environment: string,
    id: InteractionId,
    eventId: InteractionEventId
  ): DeliveryJob | Refused<InteractionStoreReason>
  /**
   * Die Empfangsbestätigung bis zur Sequenz `through` (lückenlos, wie `ackThrough`):
   * setzt `acknowledged` der Interaktion und die Aufträge bis dahin auf `delivered`, in einem Zug.
   * Nur hier ändert sich `acknowledged`: `save` und `commit` mit einem anderen Wert sind `conflict`.
   * Zurück kommen die neu zugestellten Aufträge und die Interaktion mit der Bestätigung.
   */
  acknowledge(
    environment: string,
    id: InteractionId,
    through: number
  ): { delivered: DeliveryJob[]; interaction: Interaction } | Refused<InteractionStoreReason>
}
