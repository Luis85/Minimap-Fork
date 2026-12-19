/**
 * Die geprüfte Übernahme einer beantworteten Fragerunde in ihre Feature-Spezifikation (agent-driven-interactions/16,
 * Q45, sicherheit.md „Bei einer Übernahme in die Projektdateien prüft die App Quelle, Ziel und Diff erneut“), nach
 * dem Muster der Einrichtung im Projekt (`mcp-endpoint/project/setup.ts`).
 *
 * - Quelle ist die gesendete Antwort der gezeigten Fassung im Speicher, nie ein Entwurf und nie Text des Agenten:
 *   Den Abschnitt schreibt die App aus Schritten, Antworten und Katalogwörtern (`grilling-summary.ts`).
 * - Ziel ist `document.path` der Runde relativ zum Arbeitsordner der Session; außerhalb liest und schreibt der Port
 *   nicht (`outside`).
 * - `preview` liest nur. `adopt` schreibt nur gegen den Stand, den die Vorschau zeigte (`files.update` mit
 *   `expect`); eine Änderung dazwischen ist `conflict`, ohne zu schreiben. Steht der Abschnitt schon so da, schreibt
 *   es nichts: Eine Wiederholung legt keinen zweiten Abschnitt an.
 * Ergebnisse statt Ausnahmen; die Gründe sind die des Vertrags.
 */
import * as v from 'valibot'
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import { withSection, type AdoptionDone, type AdoptionPreview } from '../../shared/interactions/document-section'
import { frameQuestionOf } from '../../shared/interactions/frame-question'
import type { Interaction } from '../../shared/interactions/interaction'
import { refuse, type Refusal } from '../../shared/interactions/reasons'
import { grillingAnswersOf } from '../../shared/interactions/quick/grilling'
import { grillingRecordOf, type RecordWords } from '../../shared/interactions/quick/grilling-summary'
import { lineDiff } from '../../shared/util/line-diff'
import type { EnvironmentFiles, FileReason } from '../ports/environment-files'

/** Der Arbeitsordner aus dem gespeicherten Besitzer einer Frage, als Wurzel des Ports. */
const rootSchema = v.pipe(v.string(), v.nonEmpty(), v.brand('AbsolutePath'))

/** Größer liest die Übernahme eine Spezifikation nicht (`unsupported`). */
const MAX_DOCUMENT_BYTES = 1_000_000

type AdoptionRefusal = Refusal<'unsupported' | 'conflict' | 'unauthorized' | 'unavailable'>

interface AdoptionParts {
  files: Pick<EnvironmentFiles, 'readText' | 'update'>
  /** Die Wörter des Abschnitts in der Sprache der App, je Aufruf gefragt. */
  words(): RecordWords
}

/** Was zu schreiben ist: Ordner, Ziel, Schlüssel und Zeilen des Abschnitts. */
interface Plan {
  root: AbsolutePath
  entry: EntryPath
  key: string
  lines: string[]
}

/** Ein Grund des Ports in den Worten des Vertrags. */
function reasonOf(reason: FileReason): AdoptionRefusal {
  if (reason === 'changed' || reason === 'exists' || reason === 'missing') return refuse('conflict', '/fileVersion')
  if (reason === 'outside') return refuse('unauthorized', '/document/path')
  if (reason === 'not-text' || reason === 'too-large' || reason === 'not-a-file')
    return refuse('unsupported', '/document/path')
  return refuse('unavailable')
}

export function createDocumentAdoption({ files, words }: AdoptionParts) {
  /** Ziel und Abschnitt der gezeigten Fassung; nur eine beantwortete Fragerunde mit Dokument hat einen. */
  function planOf(interaction: Interaction, version: number): Plan | AdoptionRefusal {
    const frame = frameQuestionOf(interaction)?.grilling
    const document = frame?.document
    if (!frame || !document) return refuse('unsupported')
    if (interaction.version !== version) return refuse('conflict', '/version')
    const sent = interaction.events.findLast((event) => event.version === version && event.kind === 'answer')
    const answers = sent && grillingAnswersOf(sent.payload)
    if (!answers) return refuse('conflict', '/version')
    const root = v.safeParse(rootSchema, interaction.owner.workdir ?? interaction.owner.environmentId)
    if (!root.success) return refuse('unavailable')
    return {
      root: root.output,
      entry: document.path,
      key: `interaction:${interaction.id}`,
      lines: grillingRecordOf(frame, answers, words())
    }
  }

  /** Der Text der Datei; `undefined`, wenn sie fehlt. */
  async function textOf(plan: Plan): Promise<{ text: string | undefined; version: string | null } | AdoptionRefusal> {
    const read = await files.readText(plan.root, plan.entry, { maxBytes: MAX_DOCUMENT_BYTES })
    if (!('reason' in read)) return { text: read.text, version: read.version }
    return read.reason === 'missing' ? { text: undefined, version: null } : reasonOf(read.reason)
  }

  /** Die Änderungsvorschau: der Diff vom gelesenen Stand zum Stand mit Abschnitt. Liest nur. */
  async function preview(interaction: Interaction, version: number): Promise<AdoptionPreview | AdoptionRefusal> {
    const plan = planOf(interaction, version)
    if ('reason' in plan) return plan
    const read = await textOf(plan)
    if ('reason' in read) return read
    const after = withSection(read.text, plan.key, plan.lines)
    return {
      path: plan.entry,
      fileVersion: read.version,
      diff: lineDiff(read.text ?? '', after),
      adopted: read.text === after
    }
  }

  /**
   * Schreibt den Abschnitt nach Bestätigung, nur gegen `fileVersion` der gezeigten Vorschau (`null`: die Datei
   * fehlte). Steht er schon so da, schreibt es nichts und meldet `written: false`, auch bei einem anderen Stand.
   */
  async function adopt(
    interaction: Interaction,
    { version, fileVersion }: { version: number; fileVersion: string | null }
  ): Promise<AdoptionDone | AdoptionRefusal> {
    const plan = planOf(interaction, version)
    if ('reason' in plan) return plan
    const current = await textOf(plan)
    if ('reason' in current) return current
    if (current.text !== undefined && withSection(current.text, plan.key, plan.lines) === current.text)
      return { written: false }
    if (current.version !== fileVersion) return refuse('conflict', '/fileVersion')
    const result = await files.update(
      plan.root,
      plan.entry,
      (text: string | undefined) => {
        const after = withSection(text, plan.key, plan.lines)
        return after === text ? undefined : after
      },
      fileVersion === null ? { expect: 'absent', create: true } : { expect: { version: fileVersion } }
    )
    if ('reason' in result) return reasonOf(result.reason)
    return { written: result.written }
  }

  return { preview, adopt }
}

export type DocumentAdoption = ReturnType<typeof createDocumentAdoption>
