/**
 * Die Quellen der Entwürfe einer Übernahme (agent-driven-interactions/38, Q45): Aus der gesendeten Antwort der
 * gezeigten Fassung baut eine Quelle Ziel und Inhalt, nie aus einem Entwurf im Rahmen und nie aus Text des Agenten,
 * den der Nutzer nicht gesehen hat. Heute die Fragerunde (Ticket 16): Markdown-Arten bekommen ihren Abschnitt aus
 * Schritten, Antworten und Katalogwörtern (`grilling-summary.ts`), eine Konfiguration die Werte der aktiven Antworten.
 * Weitere Quellen (Bericht 31, ADR 53, Stil 48) kommen als eigener Eintrag in `DRAFT_SOURCES` dazu.
 *
 * Das Ziel prüft die Quelle hier erneut (sicherheit.md): Art, Pfad und Sperrliste aus `document-target.ts`, auch
 * wenn der Inhalt schon beim Anlegen geprüft wurde.
 */
import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import type { DocumentDraft } from '../../shared/interactions/document-draft'
import { fitsDocument, kindOf, lockedTarget } from '../../shared/interactions/document-target'
import { frameQuestionOf } from '../../shared/interactions/frame-question'
import type { Interaction } from '../../shared/interactions/interaction'
import { refuse, type Refusal } from '../../shared/interactions/reasons'
import { grillingAnswersOf } from '../../shared/interactions/quick/grilling'
import { grillingRecordOf, grillingValuesOf, type RecordWords } from '../../shared/interactions/quick/grilling-summary'

export type DraftRefusal = Refusal<'unsupported' | 'conflict' | 'unauthorized' | 'unavailable'>

/** Ein Entwurf mit dem Ordner, auf den sich sein Pfad bezieht. */
export interface PlacedDraft {
  root: AbsolutePath
  draft: DocumentDraft
}

/** Was eine Quelle braucht, um ihren Entwurf zu bauen. */
export interface DraftWords {
  record: RecordWords
}

/** Eine Quelle: ihr Entwurf, ein Grund, oder `undefined`, wenn die Frage nicht zu ihr gehört. */
type DraftSource = (
  interaction: Interaction,
  version: number,
  words: DraftWords
) => DocumentDraft | DraftRefusal | undefined

/** Der Arbeitsordner aus dem gespeicherten Besitzer einer Frage, als Wurzel des Ports. */
const rootSchema = v.pipe(v.string(), v.nonEmpty(), v.brand('AbsolutePath'))

/** Die beantwortete Fragerunde mit Dokument (Ticket 16, 38). */
const grillingDraft: DraftSource = (interaction, version, words) => {
  const frame = frameQuestionOf(interaction)?.grilling
  if (!frame) return undefined
  const document = frame.document
  if (!document) return refuse('unsupported')
  const sent = interaction.events.findLast((event) => event.version === version && event.kind === 'answer')
  const answers = sent && grillingAnswersOf(sent.payload)
  if (!answers) return refuse('conflict', '/version')
  const kind = kindOf(document)
  const key = `interaction:${interaction.id}`
  if (kind === 'config') {
    if (document.pointer === undefined) return refuse('unsupported', '/document/pointer')
    return { kind, path: document.path, pointer: document.pointer, value: grillingValuesOf(frame, answers) }
  }
  return { kind, path: document.path, key, lines: grillingRecordOf(frame, answers, words.record) }
}

const DRAFT_SOURCES: readonly DraftSource[] = [grillingDraft]

/** Das Ziel noch einmal gegen Art und Sperrliste. */
function targetProblem(draft: DocumentDraft): DraftRefusal | undefined {
  if (lockedTarget(draft.path)) return refuse('unauthorized', '/document/path')
  return fitsDocument(draft.kind, draft.path) ? undefined : refuse('unsupported', '/document/path')
}

/** Der Entwurf der gezeigten Fassung samt Ordner; eine andere Fassung als die gezeigte ist `conflict`. */
export function draftOf(interaction: Interaction, version: number, words: DraftWords): PlacedDraft | DraftRefusal {
  if (interaction.version !== version) return refuse('conflict', '/version')
  const draft = DRAFT_SOURCES.reduce<DocumentDraft | DraftRefusal | undefined>(
    (found, source) => found ?? source(interaction, version, words),
    undefined
  )
  if (!draft) return refuse('unsupported')
  if ('reason' in draft) return draft
  const problem = targetProblem(draft)
  if (problem) return problem
  const root = v.safeParse(rootSchema, interaction.owner.workdir ?? interaction.owner.environmentId)
  return root.success ? { root: root.output, draft } : refuse('unavailable')
}
