/**
 * Die Übergabe der Designregeln einer beantworteten Stilauswahl (agent-driven-interactions/48, E9, gestaltung-c4.md
 * „DESIGN.md als Textentwurf prüfen … über die vorhandenen Freigabewege“), nach dem Muster der Übernahme ins
 * Dokument (Ticket 16) und des Austauschs mit dem Studio (Ticket 20). Nur auf Klick, nur nach Vorschau.
 *
 * - Quelle ist die gesendete Antwort der gezeigten Fassung, nie ein Entwurf und nie Text aus der Oberfläche: Die
 *   Zeilen schreibt die App aus Antwort, Inhalt und Katalogwörtern (`styleRuleLines`).
 * - Projekt: `DESIGN.md` im Arbeitsordner der Session, ein markierter Abschnitt (`withSection`); fremder Text davor
 *   und danach bleibt. Das Ziel ist fest, nie ein Pfad des Agenten. Geschrieben wird nur gegen den Stand der Vorschau
 *   (`files.update` mit `expect`); eine Änderung dazwischen ist `conflict`, ohne zu schreiben.
 * - Studio: ein neuer Prototyp ohne Quelle mit dem Entwurf als `DESIGN.md` in seinem neuen Ordner unter `imports/`
 *   (`filesToStudio`); nie über einen vorhandenen Ordner.
 * - `preview` liest nur. Abbrechen heißt, `handOver` nicht zu rufen: Keine Datei ändert sich.
 */
import * as v from 'valibot'
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { withSection } from '../../shared/interactions/document-section'
import { frameQuestionOf } from '../../shared/interactions/frame-question'
import type { Interaction } from '../../shared/interactions/interaction'
import { stylePayloadOf, type StyleAnswer, type StyleFrame } from '../../shared/interactions/quick/style'
import {
  DESIGN_FILE,
  styleRuleLines,
  type StyleRulesPreview,
  type StyleRuleTarget,
  type StyleRuleWords
} from '../../shared/interactions/quick/style-rules'
import { refuse, type Refusal } from '../../shared/interactions/reasons'
import { STUDIO_IMPORTS_FOLDER } from '../../shared/interactions/studio-exchange'
import { lineDiff } from '../../shared/util/line-diff'
import type { EnvironmentFiles, FileReason } from '../ports/environment-files'
import type { StudioExchange } from './studio-exchange'

/** Der Arbeitsordner aus dem gespeicherten Besitzer einer Frage, als Wurzel des Ports. */
const rootSchema = v.pipe(v.string(), v.nonEmpty(), v.brand('AbsolutePath'))

/** Größer liest die Übergabe eine vorhandene `DESIGN.md` nicht (`unsupported`). */
const MAX_DOCUMENT_BYTES = 1_000_000

type RulesRefusal = Refusal<'unsupported' | 'conflict' | 'unauthorized' | 'unavailable'>

interface StyleRulesParts {
  files: Pick<EnvironmentFiles, 'readText' | 'update'>
  /** Der Weg ins Studio aus Ticket 20. */
  studio: Pick<StudioExchange, 'filesToStudio'>
  /** Die Wörter des Entwurfs in der Sprache der App, je Aufruf gefragt. */
  words(): StyleRuleWords
}

/** Was zu schreiben ist: Ordner, Ziel, Schlüssel und Zeilen des Abschnitts. */
interface Plan {
  root: AbsolutePath
  entry: EntryPath
  key: string
  lines: string[]
}

/** Die gesendete Antwort der gezeigten Fassung mit ihrem Inhalt, sonst warum nicht. */
function answeredOf(
  interaction: Interaction,
  version: number
): { frame: StyleFrame; answer: StyleAnswer } | RulesRefusal {
  const frame = frameQuestionOf(interaction)?.style
  if (!frame) return refuse('unsupported')
  if (interaction.version !== version) return refuse('conflict', '/version')
  const sent = interaction.events.findLast((event) => event.version === version && event.kind === 'answer')
  const answer = sent && stylePayloadOf(frame, sent.payload)
  return answer ? { frame, answer } : refuse('conflict', '/version')
}

/** Ein Grund des Ports in den Worten des Vertrags. */
function reasonOf(reason: FileReason): RulesRefusal {
  if (reason === 'changed' || reason === 'exists' || reason === 'missing') return refuse('conflict', '/fileVersion')
  if (reason === 'outside') return refuse('unauthorized')
  if (reason === 'not-text' || reason === 'too-large' || reason === 'not-a-file') return refuse('unsupported')
  return refuse('unavailable')
}

const encoder = new TextEncoder()
const textOfLines = (lines: readonly string[]): string => `${lines.join('\n')}\n`

export function createStyleRules({ files, studio, words }: StyleRulesParts) {
  function planOf(interaction: Interaction, version: number): Plan | RulesRefusal {
    const read = answeredOf(interaction, version)
    if ('reason' in read) return read
    const root = v.safeParse(rootSchema, interaction.owner.workdir ?? interaction.owner.environmentId)
    const entry = childEntry(ROOT_ENTRY, DESIGN_FILE)
    if (!root.success || !entry) return refuse('unavailable')
    const lines = styleRuleLines(read.frame, read.answer, words())
    return { root: root.output, entry, key: `interaction:${interaction.id}`, lines }
  }

  /** Der Text der Datei; `undefined`, wenn sie fehlt. */
  async function textOf(plan: Plan): Promise<{ text: string | undefined; version: string | null } | RulesRefusal> {
    const read = await files.readText(plan.root, plan.entry, { maxBytes: MAX_DOCUMENT_BYTES })
    if (!('reason' in read)) return { text: read.text, version: read.version }
    return read.reason === 'missing' ? { text: undefined, version: null } : reasonOf(read.reason)
  }

  /** Die Vorschau: der Diff vom gelesenen Stand zum Stand mit Abschnitt, im Studio zur neuen Datei. Liest nur. */
  async function preview(
    interaction: Interaction,
    version: number,
    target: StyleRuleTarget
  ): Promise<StyleRulesPreview | RulesRefusal> {
    const plan = planOf(interaction, version)
    if ('reason' in plan) return plan
    if (target === 'studio') {
      const diff = lineDiff('', textOfLines(plan.lines))
      return { target, path: `${STUDIO_IMPORTS_FOLDER}/`, fileVersion: null, diff, adopted: false }
    }
    const read = await textOf(plan)
    if ('reason' in read) return read
    const after = withSection(read.text, plan.key, plan.lines)
    const diff = lineDiff(read.text ?? '', after)
    return { target, path: plan.entry, fileVersion: read.version, diff, adopted: read.text === after }
  }

  /** Schreibt den Abschnitt ins Projekt, nur gegen `fileVersion` der Vorschau (`null`: die Datei fehlte). */
  async function toProject(plan: Plan, fileVersion: string | null): Promise<{ written: boolean } | RulesRefusal> {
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
    return 'reason' in result ? reasonOf(result.reason) : { written: result.written }
  }

  /**
   * Übergibt nach Bestätigung: ins Projekt gegen den Stand der Vorschau, ins Studio als neuer Prototyp der Umgebung
   * `environment` des Fensters.
   */
  async function handOver(
    interaction: Interaction,
    input: { version: number; target: StyleRuleTarget; fileVersion: string | null },
    environment: AbsolutePath
  ): Promise<{ written: boolean; prototypeId?: string } | RulesRefusal> {
    const plan = planOf(interaction, input.version)
    if ('reason' in plan) return plan
    if (input.target === 'project') return toProject(plan, input.fileVersion)
    const entry = childEntry(ROOT_ENTRY, DESIGN_FILE)
    if (!entry) return refuse('unavailable')
    const data = new Map([[entry, encoder.encode(textOfLines(plan.lines))]])
    const made = await studio.filesToStudio(environment, interaction, input.version, data)
    if ('reason' in made) return refuse(made.reason === 'gone' ? 'conflict' : 'unavailable')
    return { written: true, prototypeId: made.prototypeId }
  }

  return { preview, handOver }
}

export type StyleRules = ReturnType<typeof createStyleRules>
