/** Vertrag für den Bereich Workflow-Board (.scratch/workflow-board/specs/ai-workflow.md). */
import * as v from 'valibot'
import { reviewRequests } from './workflow-review'
import { checkPlan } from '../workflow/check-plan'
import type { FileProblem } from '../file-problem'
import { featureSlug, featureText, MAX_ASSIGNED_FEATURES, sunsetReason } from '../workflow/feature-fields'
import { newTicketBug, newTicketFields } from '../workflow/new-ticket'
import {
  criterionIndex as index,
  criterionLabel,
  criterionToAdd,
  MAX_UNLINKED_SESSIONS
} from '../workflow/ticket-change-fields'
import {
  manualStatuses,
  MAX_TICKET_IMAGE_BYTES,
  MAX_TICKET_IMAGES,
  ticketImageTypes,
  type EpicAssignment,
  type FeatureMarkWrite,
  type WorkflowConfigState,
  type RootProblem,
  type BoardTicketChange
} from '../workflow/model'
import { event, message, none, request, schemaOf } from './define'
import { boardConfig, configState, epicId, rootProblem } from './workflow-board'
import { filledEntry, filledPath, paneId, path, sessionId } from './values'
import {
  seedEntries,
  templateContent,
  templateDeleteResult,
  templateId,
  templateOrigin,
  templateWriteResult
} from './workflow-templates'
import {
  columnId,
  createResult,
  failed,
  featureEditResult,
  sunsetResult,
  text,
  ticketImageFile,
  ticketWriteResult
} from './workflow-values'

/** So viele Referenzen schickt die Oberfläche höchstens auf einmal. */
const MAX_REFERENCE_PATHS = 200
/** Die Features, an denen ein Schalter eine Markierung setzt oder entfernt. */
const markedFeatures = v.pipe(
  v.array(v.pipe(v.string(), v.nonEmpty(), v.maxLength(200))),
  v.maxLength(MAX_ASSIGNED_FEATURES)
)
const markWrites = schemaOf<FeatureMarkWrite[]>()(v.array(v.object({ feature: v.string(), result: featureEditResult })))

/** Die Zeile `epic:` einer `spec.md`: eine ID, oder leer für „kein Epic“. */
const epicOrNone = v.union([v.literal(''), epicId])

/**
 * Die Arten einer Änderung, die auch Erweiterungen schreiben (`writeTicket` der API v1, erweiterungen/34): ohne
 * Prüfpläne und ohne Verknüpfung mit Sessions; `addCriterion` dort nur mit `label`.
 */
const sharedChanges = [
  v.object({ kind: v.literal('stage'), stage: columnId }),
  v.object({ kind: v.literal('criterion'), index, label: criterionLabel, checked: v.boolean() }),
  v.object({ kind: v.literal('removeCriterion'), index, label: criterionLabel }),
  v.object({ kind: v.literal('resolve') }),
  v.object({ kind: v.literal('reopen') }),
  v.object({ kind: v.literal('archive') }),
  v.object({ kind: v.literal('restore') }),
  v.object({ kind: v.literal('addReference'), path: filledPath }),
  v.object({ kind: v.literal('removeReference'), path: filledPath }),
  v.object({ kind: v.literal('status'), status: v.picklist(manualStatuses) })
] as const

/** Eine Änderung an einem Ticket, wie das Board sie schreibt. */
const ticketChange = schemaOf<BoardTicketChange>()(
  v.variant('kind', [
    ...sharedChanges,
    v.object({ kind: v.literal('criterionPlan'), index, label: criterionLabel, plan: v.nullable(checkPlan) }),
    v.object({ kind: v.literal('addCriterion'), plan: v.optional(checkPlan), label: criterionToAdd }),
    v.object({
      kind: v.literal('linkSession'),
      sessionId,
      stage: v.optional(columnId),
      linked: v.optional(v.literal(true))
    }),
    v.object({
      kind: v.literal('unlinkSession'),
      sessionIds: v.pipe(v.array(sessionId), v.minLength(1), v.maxLength(MAX_UNLINKED_SESSIONS))
    })
  ])
)

/** Eine Änderung an einem Ticket aus einer Erweiterung (`writeTicket` der API v1, erweiterungen/09 und 34). */
export const extensionTicketChange = v.variant('kind', [
  ...sharedChanges,
  v.object({ kind: v.literal('addCriterion'), label: criterionToAdd })
])

/** Ein Bild für ein neues Bug-Ticket: Typ und Bytes, je höchstens `MAX_TICKET_IMAGE_BYTES`. */
const image = v.object({
  type: v.picklist(ticketImageTypes),
  data: v.pipe(
    v.instance(Uint8Array),
    v.check((data) => data.byteLength > 0 && data.byteLength <= MAX_TICKET_IMAGE_BYTES)
  )
})

/** Das Kennzeichen eines gelesenen Stands von `.minimap/workflow.json`. */
const configHash = text(128)

/**
 * Eine Session, die mit einem Ticket verknüpft werden soll; `stage`: die
 * Spalte, in die es dabei wechselt. Mit `feature` (sessions/54) ist `path` der
 * Ordner eines Features und die Session soll ans Feature selbst; `linked`: Der
 * Nutzer wollte sie bloß verknüpfen (remote-control/536).
 */
export interface PendingLink {
  /** Die Marke `SessionId`, wie das Schema `sessionId` sie liest. */
  sessionId: v.InferOutput<typeof sessionId>
  path: string
  stage?: string | undefined
  feature?: true | undefined
  linked?: true | undefined
}

export type SaveConfigResult =
  | { kind: 'saved'; state: WorkflowConfigState }
  | { kind: 'invalid'; problem: RootProblem }
  /**
   * `.minimap/workflow.json` hat sich seit dem gelesenen Stand geändert, ist
   * entstanden oder verschwunden. Nichts ist geschrieben; `state` ist der neue Stand.
   */
  | { kind: 'changed'; state: WorkflowConfigState }
  | ({ kind: 'failed' } & FileProblem)

/** Ergebnis von „Im Repository speichern“. */
type StoreInRepoResult =
  | { kind: 'saved'; state: WorkflowConfigState }
  /** Es gibt `.minimap/workflow.json` schon; sie bleibt, wie sie ist. */
  | { kind: 'exists'; state: WorkflowConfigState }
  /** `.scratch` führt über einen Verweis aus dem Ordner hinaus. */
  | { kind: 'refused' }
  | ({ kind: 'failed' } & FileProblem)

const pendingLinks = schemaOf<PendingLink[]>()(
  v.array(
    v.object({
      sessionId,
      path: v.string(),
      stage: v.optional(v.string()),
      feature: v.optional(v.literal(true)),
      linked: v.optional(v.literal(true))
    })
  )
)

const saveConfigResult = schemaOf<SaveConfigResult>()(
  v.variant('kind', [
    v.object({ kind: v.literal('saved'), state: configState }),
    v.object({ kind: v.literal('invalid'), problem: rootProblem }),
    v.object({ kind: v.literal('changed'), state: configState }),
    failed
  ])
)

const storeInRepoResult = schemaOf<StoreInRepoResult>()(
  v.variant('kind', [
    v.object({ kind: v.literal('saved'), state: configState }),
    v.object({ kind: v.literal('exists'), state: configState }),
    v.object({ kind: v.literal('refused') }),
    failed
  ])
)

/**
 * Board, Konfiguration und Vorlagen liest das Fenster als Ströme (`operationStreams` mit `board.watch`,
 * `board.watch-config` und `board.watch-templates`, workflow-board/71); hier stehen die Anfragen dazu.
 */
export const workflow = {
  ...reviewRequests,
  /**
   * Speichert die Konfiguration des Boards, wenn der Basisordner taugt; sonst kommt der Grund. Kommt
   * die Konfiguration aus dem Repository, schreibt die App die Datei, sonst speichert sie lokal; beides nur, wenn sie noch
   * den Stand `hash` hat (`revision` aus `WorkflowConfigState`). Diese und die Anfragen zu den Vorlagen fragen je ihre
   * Operation `board.*` (workflow-board/81).
   */
  saveConfig: request('workflow.save-config', {
    in: v.object({ config: boardConfig, hash: v.optional(configHash) }),
    out: saveConfigResult
  }),
  /** Legt `.minimap/workflow.json` aus der lokalen Konfiguration an. Eine vorhandene bleibt. */
  storeConfigInRepo: request('workflow.store-config-in-repo', { in: none, out: storeInRepoResult }),
  /** Prüft einen Basisordner, ohne zu speichern. `null`: taugt. */
  checkRoot: request('workflow.check-root', { in: path, out: v.nullable(rootProblem), reads: true }),
  /** Ändert ein Ticket, wenn die Datei noch den Stand `hash` hat; je Art eine Operation `board.*` (workflow-board/72). */
  update: request('workflow.update', {
    in: v.object({ path: filledEntry, hash: text(128), change: ticketChange }),
    out: ticketWriteResult
  }),
  createTicket: request('workflow.create-ticket', {
    in: v.object({
      ...newTicketFields,
      /** `null`: ohne Feature, dann im Feature „Ohne Feature“ (releases/09). */
      feature: v.nullable(newTicketFields.feature),
      /** Die Angaben eines Bugs: je ein Abschnitt im Ticket, dazu Kriterien für die Behebung. */
      bug: v.optional(v.object(newTicketBug)),
      /** Nur mit `bug`: Bilder für „Was passiert“, etwa Screenshots (workflow-board/42). */
      images: v.optional(v.pipe(v.array(image), v.maxLength(MAX_TICKET_IMAGES)))
    }),
    out: createResult
  }),
  /**
   * Ein Bild, das ein Ticket verlinkt, für die Details: `src` wie im Markdown,
   * relativ zum Ordner des Tickets (`assets/03-x-1.png`).
   */
  ticketImage: request('workflow.ticket-image', {
    in: v.object({ ticket: filledPath, src: v.pipe(v.string(), v.nonEmpty(), v.maxLength(1_000)) }),
    out: ticketImageFile,
    reads: true
  }),
  /** Beim Wechsel oder Ausblenden der Details endet die Bildadresse des Fensters. */
  releaseTicketImage: message('workflow.release-ticket-image', {
    in: v.pipe(v.string(), v.maxLength(100), v.regex(/^minimap-image:\/\/[0-9a-f]{64}\/$/)),
    reads: true
  }),
  /**
   * Eine Ticketdatei, deren Fassung aus einem Worktree gilt, mit dem Programm des
   * Systems öffnen (worktree-management/12); seit worktree-management/23 nur noch
   * „Im Standardprogramm öffnen“ in deren Vorschau (`showTicketCopy`).
   * Welche Datei, bestimmt der Hauptprozess, nie die Seite. `main`: Es gilt die
   * im Hauptordner, die Seite zeigt sie selbst; `failed`: Das System öffnete sie nicht.
   */
  openTicketFile: request('workflow.open-ticket-file', {
    in: v.object({ path: filledPath }),
    out: v.object({ kind: v.picklist(['main', 'opened', 'failed']) })
  }),
  /**
   * „Datei öffnen“ eines Tickets, dessen Fassung aus einem Worktree gilt
   * (worktree-management/23): zeigt diese Datei nur lesend in der Vorschau des
   * Feldes `slot`; ihr Inhalt kommt wie bei `preview.show` über
   * `preview.update`, beendet wird mit `preview.show` ohne Pfad. Welcher Ordner
   * gilt, bestimmt der Hauptprozess, nie die Seite. `shown` nennt den Ordner
   * des Worktrees, aus dem er liest (für den Titel); `main`: Es gilt keine Kopie
   * mehr, das Feld zeigt nichts; `stale`: Das Feld hat inzwischen anderes
   * gemeldet, die Anfrage gilt nicht mehr.
   */
  showTicketCopy: request('workflow.show-ticket-copy', {
    in: v.object({ slot: paneId, path: filledEntry }),
    out: v.variant('kind', [
      v.object({ kind: v.literal('shown'), worktree: filledPath }),
      v.object({ kind: v.picklist(['main', 'stale']) })
    ]),
    reads: true
  }),
  /**
   * Klick auf ein Bild eines Tickets, dessen Fassung aus einem Worktree gilt
   * (worktree-management/12): öffnet das Bild aus deren Ordner mit dem Programm
   * des Systems. `src` wie bei `ticketImage`; die Datei bestimmt der
   * Hauptprozess. `main` und `failed` wie bei `openTicketFile`; `failed` auch,
   * wenn das Bild dort nicht als Bild im Ordner liegt.
   */
  openTicketImage: request('workflow.open-ticket-image', {
    in: v.object({ ticket: filledPath, src: v.pipe(v.string(), v.nonEmpty(), v.maxLength(1_000)) }),
    out: v.object({ kind: v.picklist(['main', 'opened', 'failed']) })
  }),
  /**
   * `complete`: Einen vorhandenen Ordner nur um Fehlendes ergänzen. Diese und die folgenden Anfragen zu Features und Epics
   * fragen je ihre Operation `board.*` (workflow-board/80); die Markierungen setzen `board.set-feature-autopilot` und `board.set-feature-fastlane` (workflow-board/86).
   */
  createFeature: request('workflow.create-feature', {
    in: v.object({
      slug: featureSlug,
      ...featureText,
      complete: v.optional(v.boolean()),
      /** Ersetzt für dieses Feature die Einstellung `featureSession`: das Ticket „Erstes Konzept“ und eine Session dazu. */
      startSession: v.optional(v.boolean()),
      /** Das Epic des neuen Features: kommt als `epic:` in die `spec.md` (workflow-board/50). */
      epic: v.optional(epicId)
    }),
    out: createResult
  }),
  /** Name und Beschreibung eines Features in `spec.md`, wenn sie noch den Stand `hash` hat. */
  editFeature: request('workflow.edit-feature', {
    in: v.object({
      feature: v.pipe(v.string(), v.nonEmpty(), v.maxLength(200)),
      hash: text(128),
      ...featureText,
      /** Fehlt: `epic:` bleibt, wie es ist; leer entfernt die Zeile (workflow-board/50). */
      epic: v.optional(epicOrNone),
      /** Fehlt: `autopilot:` bleibt, wie es ist; sonst setzt oder entfernt es die Markierung (always-on-agents/20). */
      autopilot: v.optional(v.boolean()),
      /** Ebenso `fastlane:` (workflows/87). */
      fastlane: v.optional(v.boolean())
    }),
    out: featureEditResult
  }),
  /**
   * Verknüpft eine Session mit dem Feature selbst (sessions/54): ergänzt
   * `sessions:` in seiner `spec.md` oder legt sie an. Ohne `hash`: Die
   * Verknüpfung ergänzt nur und gilt für den Stand beim Schreiben.
   */
  linkFeatureSession: request('workflow.link-feature-session', {
    in: v.object({ feature: v.pipe(v.string(), v.nonEmpty(), v.maxLength(200)), sessionId }),
    out: featureEditResult
  }),
  /**
   * Verknüpft eine Session mit einem Epic (kosten/13): nur lokal, in
   * `epic-sessions.json` des Benutzerdatenordners, nie im Repo. Schon
   * verknüpft gilt als gespeichert.
   */
  linkEpicSession: request('workflow.link-epic-session', {
    in: v.object({ epic: epicId, sessionId }),
    out: v.object({ kind: v.picklist(['saved', 'failed']) })
  }),
  /**
   * Löst eine Session vom Feature selbst (sessions/55): entfernt ihre IDs
   * (heutige und frühere) aus `sessions:` der `spec.md`; ohne `hash`, wie das Verknüpfen.
   */
  unlinkFeatureSession: request('workflow.unlink-feature-session', {
    in: v.object({
      feature: v.pipe(v.string(), v.nonEmpty(), v.maxLength(200)),
      sessionIds: v.pipe(v.array(sessionId), v.minLength(1), v.maxLength(50))
    }),
    out: featureEditResult
  }),
  /**
   * Setzt `epic:` in der `spec.md` von Features (`epic` leer: entfernt es) und
   * sonst nichts, je Feature nur über den gelesenen Stand `hash`. Das Ergebnis
   * sagt je Feature, was geschah (workflow-board/50).
   */
  assignEpic: request('workflow.assign-epic', {
    in: v.object({
      epic: epicOrNone,
      features: v.pipe(
        v.array(v.object({ feature: v.pipe(v.string(), v.nonEmpty(), v.maxLength(200)), hash: text(128) })),
        v.maxLength(MAX_ASSIGNED_FEATURES)
      )
    }),
    out: schemaOf<EpicAssignment[]>()(v.array(v.object({ feature: v.string(), result: featureEditResult })))
  }),
  /**
   * Schalter „Autopilot“ an Feature und Epic (always-on-agents/20, Q86, Q116):
   * setzt (`autopilot: true`) oder entfernt die Markierung in der `spec.md` der
   * genannten Features oder aller Features des Epics (ohne eingestellte) und
   * sonst nichts. Ohne gelesenen Stand: Die Zeile gilt für die Datei beim
   * Schreiben. Das Ergebnis sagt je Feature, was geschah.
   */
  setFeatureAutopilot: request('workflow.set-feature-autopilot', {
    in: v.union([
      v.object({
        autopilot: v.boolean(),
        features: markedFeatures
      }),
      v.object({ autopilot: v.boolean(), epic: epicId })
    ]),
    out: markWrites
  }),
  /** Schalter „Fastlane“ am Feature (workflows/87): wie „Autopilot“ für `fastlane: true`, ohne Epic. */
  setFeatureFastlane: request('workflow.set-feature-fastlane', {
    in: v.object({ fastlane: v.boolean(), features: markedFeatures }),
    out: markWrites
  }),
  /**
   * Stellt ein Feature ein (`reason`, auch leer) oder belebt es wieder (ohne):
   * Offene Tickets werden dabei `wontfix` und merken ihren Status in
   * `sunset_from`, `spec.md` bekommt den Status. Beim Wiederbeleben setzt
   * `restoreTickets` diese Tickets auf ihren Status zurück.
   */
  sunsetFeature: request('workflow.sunset-feature', {
    in: v.object({
      feature: v.pipe(v.string(), v.nonEmpty(), v.maxLength(200)),
      reason: v.optional(sunsetReason),
      restoreTickets: v.optional(v.boolean())
    }),
    out: sunsetResult
  }),
  /**
   * Verknüpfungen von Sessions mit Tickets, die nach dem Start scheiterten.
   * Der Hauptprozess hält sie je Umgebung, bis sie gelingen oder verworfen
   * werden: So überstehen sie ein Neuladen des Fensters und gelten in allen
   * Fenstern der Umgebung (nicht über einen Neustart der App).
   */
  pendingLinks: request('workflow.pending-links', { in: none, out: pendingLinks, reads: true }),
  rememberLink: message('workflow.remember-link', {
    in: v.object({
      sessionId,
      path: filledPath,
      stage: v.optional(columnId),
      feature: v.optional(v.literal(true)),
      linked: v.optional(v.literal(true))
    })
  }),
  forgetLink: message('workflow.forget-link', { in: v.object({ sessionId, path: filledPath }) }),
  /** Die gescheiterten Verknüpfungen haben sich geändert, auch aus einem anderen Fenster. */
  pendingLinksChanged: event('workflow.pending-links-changed', pendingLinks, { role: 'state' }),
  /**
   * Schreibt eine Vorlage nach `<id>.md` im Repository (`repo`) oder lokal.
   * `hash`: `null` legt nur an und überschreibt nie; ein Kennzeichen schreibt nur
   * über diesen gelesenen Stand. Ohne Angabe wie `null`.
   */
  saveTemplate: request('workflow.save-template', {
    in: v.object({
      origin: templateOrigin,
      id: templateId,
      template: templateContent,
      hash: v.optional(v.nullable(text(128)), null)
    }),
    out: templateWriteResult
  }),
  /** Löscht eine Vorlage, wenn die Datei noch den Stand `hash` hat; ohne Angabe gilt sie als geändert. */
  deleteTemplate: request('workflow.delete-template', {
    in: v.object({ origin: templateOrigin, id: templateId, hash: v.optional(text(128), '') }),
    out: templateDeleteResult
  }),
  /**
   * Der eingebaute Satz (`builtinTemplates`, mit den alten Prompts der
   * Konfiguration) als Dateien: `plan` sagt nur, was `seed` täte, und schreibt
   * nichts; `seed` legt an, was es noch nicht gibt, überschreibt nie und
   * schreibt nicht durch Verweise aus dem Ordner hinaus. Je Vorlage `create`
   * oder `skip` mit Grund (`SeedEntry`). Danach meldet es der Strom
   * `board.watch-templates`.
   */
  planTemplates: request('workflow.plan-templates', {
    in: v.object({ origin: templateOrigin }),
    out: seedEntries,
    reads: true
  }),
  seedTemplates: request('workflow.seed-templates', { in: v.object({ origin: templateOrigin }), out: seedEntries }),
  /**
   * Was an einem Ticket einer Session verschlossen bleibt, weil es in Minimaps Datenordner liegt (agenten-zugriff/65):
   * `ticket` die Datei, `feature` nur `spec.md`; `null`: nichts. Der Start fragt, bevor er Name und Auftrag baut, auch
   * nach der `spec.md` eines Features und der Konfiguration des Boards; gesperrt sind sie `ticket`, die Datei selbst.
   */
  closedForAgents: request('workflow.closed-for-agents', {
    in: filledEntry,
    out: v.nullable(v.picklist(['ticket', 'feature'])),
    reads: true
  }),
  /** Gibt es diese Dateien? Für Referenzen, deren Datei fehlt. */
  existing: request('workflow.existing', {
    in: v.pipe(v.array(path), v.maxLength(MAX_REFERENCE_PATHS)),
    out: v.record(v.string(), v.boolean()),
    reads: true
  })
}
