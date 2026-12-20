/**
 * Der Export einer Interaktion im App-Rahmen (agent-driven-interactions/24; Q35, Q40; sicherheit.md „explizite
 * App-Aktionen für Export“): Vorschau und Export einer gemerkten Fassung als HTML, PDF, PNG oder JSON.
 *
 * - Die Vorschau liest nur: was die Auswahl anbieten kann, ob die Fassung aktiven Inhalt hat, die Grenzen ohne App
 *   und welche Formate gehen. Sie steht vor dem Export, damit nichts davon erst in der Datei auffällt.
 * - Der Export baut den Stand aus der gemerkten Fassung im Hauptprozess (`exportDocumentOf`), nie aus Daten der
 *   Oberfläche; JSON ist der Stand, HTML entsteht aus ihm, PDF und PNG aus genau diesem HTML.
 * - Erst danach fragt der Speicherdialog nach dem Ziel. Abbrechen schreibt nichts; geschrieben wird atomar
 *   (`ExportFiles`), ein Fehler lässt eine bestehende Datei unverändert. Ins Projekt kommt so nur, was der Nutzer
 *   dort ausdrücklich ablegt (Q35).
 *
 * Welche Frage zum Fenster gehört, prüft die Route.
 */
import type { CheckpointView } from '../../shared/interactions/checkpoint'
import {
  exportDocumentOf,
  exportFileName,
  exportJson,
  exportOfferOf,
  EXPORT_EXTENSIONS,
  NOTHING_PRIVATE,
  type ExportFormat,
  type ExportOffer,
  type ExportReason,
  type ExportSelection,
  type OfflineLimit
} from '../../shared/interactions/export/document'
import { exportHtml, type ExportDocumentWords } from '../../shared/interactions/export/html'
import type { InteractionId } from '../../shared/interactions/ids'
import type { Interaction } from '../../shared/interactions/interaction'
import { refuse, type Refusal } from '../../shared/interactions/reasons'
import type { StoredVersion } from '../../shared/interactions/versions'
import type { ExportFiles, ExportRenderer } from '../ports/interaction-export'

interface ExportParts<Page> {
  /** Die gemerkten Fassungen der Frage (Ticket 17). */
  versions(id: InteractionId): readonly StoredVersion[]
  /** Die Ansicht mit den Quizversuchen (Ticket 28). */
  viewOf(id: InteractionId): CheckpointView | undefined
  /** PDF und PNG; ohne bietet der Export nur HTML und JSON an. */
  renderer?: ExportRenderer | undefined
  /** Das atomare Schreiben; ohne gibt es keinen Export. */
  files?: ExportFiles | undefined
  /** Der Speicherdialog über dem Fenster; `null`: abgebrochen. Ohne gibt es keinen Export. */
  chooseTarget?: ((page: Page, suggestion: { name: string; extension: string }) => Promise<string | null>) | undefined
  words(): ExportDocumentWords
  now(): number
}

interface ExportPreview {
  offer: ExportOffer
  limits: OfflineLimit[]
  active?: 'embedded_code'
  formats: ExportFormat[]
}

interface ExportRequest {
  version: number
  format: ExportFormat
  selection: ExportSelection
}

type ExportDone = { status: 'written' | 'cancelled' } | Refusal<ExportReason>

/** Die gemerkte Fassung; die gezeigte auch dann, wenn der Verlauf sie nicht lesen kann. */
function storedOf(interaction: Interaction, stored: readonly StoredVersion[], version: number, now: number) {
  const found = stored.find((item) => item.version === version)
  if (found || version !== interaction.version) return found
  const { content, title, mainAction, schema, restoredFrom } = interaction
  return {
    version,
    content,
    savedAt: now,
    ...(title !== undefined && { title }),
    ...(mainAction !== undefined && { mainAction }),
    ...(schema && { schema }),
    ...(restoredFrom !== undefined && { restoredFrom })
  } satisfies StoredVersion
}

export function createInteractionExport<Page>(parts: ExportParts<Page>) {
  const formats = (): ExportFormat[] => (parts.renderer ? ['html', 'pdf', 'png', 'json'] : ['html', 'json'])

  /** Was die Auswahl zur Fassung `version` anbietet und was der Export vorab nennt. */
  function preview(interaction: Interaction, version: number): ExportPreview | Refusal<'invalid_input'> {
    const stored = storedOf(interaction, parts.versions(interaction.id), version, parts.now())
    if (!stored) return refuse('invalid_input', '/version')
    const view = parts.viewOf(interaction.id)
    const document = exportDocumentOf({ interaction, stored, view, selection: NOTHING_PRIVATE, exportedAt: 0 })
    return {
      offer: exportOfferOf(interaction, stored, view),
      limits: document.limits,
      ...(document.active && { active: document.active }),
      formats: formats()
    }
  }

  /** Die Bytes der Datei: JSON und HTML aus dem Stand, PDF und PNG aus seinem HTML. */
  async function bytesOf(html: string, json: string, format: ExportFormat) {
    if (format === 'json') return { bytes: new TextEncoder().encode(json) }
    if (format === 'html') return { bytes: new TextEncoder().encode(html) }
    return parts.renderer ? parts.renderer.render(html, format) : refuse('unsupported', '/format')
  }

  /** Baut den Stand, stellt ihn dar und schreibt ihn erst nach der Wahl des Ziels. */
  async function run(interaction: Interaction, request: ExportRequest, page: Page): Promise<ExportDone> {
    const { files, chooseTarget } = parts
    if (!files || !chooseTarget) return refuse('unavailable')
    if (!formats().includes(request.format)) return refuse('unsupported', '/format')
    const exportedAt = parts.now()
    const stored = storedOf(interaction, parts.versions(interaction.id), request.version, exportedAt)
    if (!stored) return refuse('invalid_input', '/version')
    const view = parts.viewOf(interaction.id)
    const document = exportDocumentOf({ interaction, stored, view, selection: request.selection, exportedAt })
    const rendered = await bytesOf(exportHtml(document, parts.words()), exportJson(document), request.format)
    if ('reason' in rendered) return rendered
    const extension = EXPORT_EXTENSIONS[request.format]
    const target = await chooseTarget(page, { name: exportFileName(document, request.format), extension })
    if (target === null) return { status: 'cancelled' }
    const written = await files.write(target, rendered.bytes)
    return 'reason' in written ? written : { status: 'written' }
  }

  return { preview, run }
}

export type InteractionExport<Page> = ReturnType<typeof createInteractionExport<Page>>
