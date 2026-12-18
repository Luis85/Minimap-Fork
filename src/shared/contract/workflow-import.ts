/**
 * Vertrag für „Anforderungen importieren“ (workflow-board/60, Spec
 * `.scratch/workflow-board/specs/anforderungen-importieren.md`). Die Quelle
 * wählt der Nutzer im Ordnerdialog des Systems (`choose`); sie bleibt im
 * Hauptprozess, die Oberfläche bekommt nur ein Token und den Namen des Ordners,
 * nie einen Pfad, und schickt nie einen. Übersicht, Vorschau und Plan rechnet
 * der Hauptprozess (die Oberfläche lädt kein YAML). `run` plant mit Token und
 * Zuordnung neu und schreibt; den Fortschritt meldet `progress` dem Fenster, das
 * `run` rief.
 */
import * as v from 'valibot'
import { ticketTypes, triageStatuses } from '../workflow/model'
import { importLevels, type ImportMapping } from '../workflow/import/mapping'
import type { ImportPreview } from '../workflow/import/preview'
import type { ImportSurvey } from '../workflow/import/survey-model'
import { event, none, nothing, request, schemaOf } from './define'
import { fileProblemFields } from './values'

/** Höchstens so viele Typen oder Status nimmt eine Zuordnung. */
const MAX_MAPPED = 500
const token = v.pipe(v.string(), v.minLength(1), v.maxLength(64))
const fieldName = v.pipe(v.string(), v.minLength(1), v.maxLength(200))
const value = v.pipe(v.string(), v.maxLength(1000))
const fields = v.object({
  type: fieldName,
  parent: fieldName,
  status: fieldName,
  title: fieldName,
  description: fieldName,
  order: fieldName,
  sourceId: v.pipe(v.array(fieldName), v.maxLength(10))
})

/** Wie `importMappingSchema`, mit Grenzen und ohne Umformung; `planImport` prüft noch einmal. */
const mapping = schemaOf<ImportMapping>()(
  v.object({
    fields,
    types: v.pipe(
      v.record(value, v.object({ level: v.picklist(importLevels), ticketType: v.optional(v.picklist(ticketTypes)) })),
      v.maxEntries(MAX_MAPPED)
    ),
    statuses: v.pipe(v.record(value, v.picklist(triageStatuses)), v.maxEntries(MAX_MAPPED))
  })
)

const counted = v.object({ value: v.string(), count: v.number() })
const survey = schemaOf<ImportSurvey>()(
  v.object({
    fields,
    files: v.number(),
    withoutType: v.number(),
    types: v.array(v.object({ value: v.string(), count: v.number(), statuses: v.array(counted) }))
  })
)

const paths = v.array(v.string())
const preview = schemaOf<ImportPreview>()(
  v.object({
    epics: v.object({ fresh: v.number(), reused: v.number() }),
    features: v.number(),
    tickets: v.number(),
    counts: v.object({
      epic: v.number(),
      feature: v.number(),
      ticket: v.number(),
      'without-feature': v.number(),
      'parent-not-found': v.number(),
      'duplicate-name': v.number(),
      skipped: v.number(),
      'already-imported': v.number()
    }),
    lists: v.object({
      'without-feature': paths,
      'parent-not-found': paths,
      'duplicate-name': paths,
      skipped: paths,
      'already-imported': paths
    })
  })
)

/**
 * Das Token ist unbekannt (abgelaufen, anderer Ordner im Fenster), die Zuordnung
 * taugt nicht, der Planer scheiterte (`failed`), oder der Bestand im
 * Basisordner ist zu groß (`too-many-existing`) bzw. nicht ganz lesbar
 * (`existing-unreadable`): Ohne ihn vollständig legte ein Import doppelt an.
 */
const planRefusal = v.object({
  reason: v.picklist([
    'unknown-token',
    'invalid-mapping',
    'no-files',
    'failed',
    'too-many-existing',
    'existing-unreadable'
  ])
})

/**
 * Warum keine Quelle zustande kam: abgebrochen, der Ordner fehlt oder ist
 * keiner, zu viele oder zu große Dateien, keine Markdown-Datei, der Basisordner
 * liegt in der Quelle oder sie in ihm (`overlaps`: sonst schriebe der Import in
 * die Quelle), das Fenster zeigt keinen Ordner (`no-environment`), sonst `failed`.
 */
const IMPORT_CHOOSE_REASONS = [
  'cancelled',
  'missing',
  'not-a-folder',
  'too-many',
  'too-large',
  'no-files',
  'overlaps',
  'no-environment',
  'failed'
] as const

export const workflowImport = {
  /**
   * Öffnet den Ordnerdialog und liest die gewählte Quelle: Token, Name des
   * Ordners, Zahl der Dateien, nicht lesbare Dateien mit Grund, Übersicht und
   * Vorbelegung der Zuordnung. Eine neue Wahl ersetzt die vorige des Fensters.
   */
  choose: request('workflow-import.choose', {
    in: none,
    out: v.union([
      v.object({
        token,
        name: v.string(),
        files: v.number(),
        skipped: v.array(v.object({ path: v.string(), reason: v.picklist(['too-large', 'not-text', 'failed']) })),
        survey,
        mapping
      }),
      v.object({ reason: v.picklist(IMPORT_CHOOSE_REASONS) })
    ]),
    reads: true
  }),
  /** Zählt Typen und Status neu, wenn der Nutzer andere Felder wählt; mit Vorbelegung dazu. */
  survey: request('workflow-import.survey', {
    in: v.object({ token, fields }),
    out: v.union([v.object({ survey, mapping }), v.object({ reason: v.picklist(['unknown-token', 'failed']) })]),
    reads: true
  }),
  /** Rechnet den Plan ohne zu schreiben und gibt seine Zahlen und die ersten Pfade je Liste. */
  preview: request('workflow-import.preview', {
    in: v.object({ token, mapping }),
    out: v.union([preview, planRefusal]),
    reads: true
  }),
  /**
   * Plant neu und schreibt: neue Epics, Features und Tickets, nur neue Dateien.
   * `busy`: In diese Umgebung schreibt schon ein Import (auch aus einem anderen Fenster). `overlaps`: Basisordner
   * und Quelle überschneiden sich inzwischen; `failed`: einer ließ sich nicht auflösen.
   */
  run: request('workflow-import.run', {
    in: v.object({ token, mapping }),
    out: v.union([
      v.object({
        epics: v.array(v.string()),
        created: v.array(v.string()),
        failed: v.array(
          v.union([v.object(fileProblemFields), v.object({ reason: v.literal('too-many-epics'), entry: v.string() })])
        )
      }),
      v.object({
        reason: v.picklist([
          'unknown-token',
          'invalid-mapping',
          'no-files',
          'busy',
          'overlaps',
          'failed',
          'too-many-existing',
          'existing-unreadable'
        ])
      })
    ])
  }),
  /**
   * Gibt die Quelle zum Token frei: Ihre Texte liegen nicht länger im
   * Hauptprozess. Der Dialog ruft das beim Schließen; ein fremdes Token ändert nichts.
   */
  release: request('workflow-import.release', { in: v.object({ token }), out: nothing }),
  /** Fortschritt eines Laufs: `done` von `total` Dateien (`spec.md` und Tickets) erledigt. */
  progress: event('workflow-import.progress', v.object({ token: v.string(), done: v.number(), total: v.number() }))
}
