/**
 * Der Kern der Einrichtung im Projekt (mcp-server/08, ADR 0028): je Projektdatei eines Agenten der Zustand der eigenen
 * Einträge, die Diffs von „Einrichten …“ und „Entfernen …“ und das Schreiben nach Bestätigung. Das Format einer Datei
 * kommt von außen (`format.ts`); der Kern kennt keines. Geschrieben wird nur über `files.update` des Ports der
 * Umgebungsdateien (atomar, mit Temp-Datei), nur gegen den Stand des gezeigten Diffs: Ein anderer Hash heißt
 * `file-changed`, ohne zu schreiben. Ein abweichender eigener Eintrag wird nur mit `replace` ersetzt (`entry-modified`).
 * Gründe als geschlossene Menge, keine Ausnahmen. Wann geschrieben wird, entscheidet nur der Klick in der Gruppe
 * „MCP-Server“ der Einstellungen; der Kern liest beim Zustand nur.
 */
import type { AbsolutePath } from '../../../shared/brands'
import type {
  ProjectFileStatus,
  ProjectSetupCommand,
  ProjectSetupReason,
  ProjectSetupResult
} from '../../../shared/mcp/project-setup'
import { lineDiff } from '../../../shared/util/line-diff'
import type { EnvironmentFiles, FileReason } from '../../ports/environment-files'
import type { ProjectFileFormat, ProjectFormatContext } from './format'
import { mcpJsonFormat } from './mcp-json'

/** Größer liest die Einrichtung eine Projektdatei nicht (`file-invalid`); die Dateien sind kurz. */
const MAX_PROJECT_FILE_BYTES = 256_000

/** Die Formate in der Reihenfolge der Anzeige; 10 und 11 fügen hier je eines an. */
export const PROJECT_FILE_FORMATS: readonly ProjectFileFormat[] = [mcpJsonFormat]

export interface ProjectSetupSources {
  files: Pick<EnvironmentFiles, 'readText' | 'update' | 'hash'>
  /** Der Port aus den Einstellungen, je Aufruf gefragt. */
  context: () => ProjectFormatContext
  formats?: readonly ProjectFileFormat[]
}

export interface ProjectSetup {
  /** Je Datei ihr Stand in der Umgebung; liest nur. */
  status(environment: AbsolutePath): Promise<ProjectFileStatus[]>
  /** Schreibt nach Bestätigung, nur die eigenen Einträge, nur gegen den Stand des gezeigten Diffs. */
  apply(environment: AbsolutePath, command: ProjectSetupCommand): Promise<ProjectSetupResult>
}

/** Ein Grund des Ports beim Schreiben, in den Worten der Einrichtung. */
function reasonOf(reason: FileReason): ProjectSetupReason {
  if (reason === 'changed' || reason === 'exists' || reason === 'missing') return 'file-changed'
  if (reason === 'not-text' || reason === 'too-large' || reason === 'not-a-file' || reason === 'outside')
    return 'file-invalid'
  return 'write-failed'
}

export function createProjectSetup({
  files,
  context,
  formats = PROJECT_FILE_FORMATS
}: ProjectSetupSources): ProjectSetup {
  const versionOf = (text: string | undefined): string | null =>
    text === undefined ? null : files.hash.sha256OfText(text)

  async function statusOf(environment: AbsolutePath, format: ProjectFileFormat): Promise<ProjectFileStatus> {
    const invalid = { file: format.file, state: 'invalid' } as const
    const read = await files.readText(environment, format.entry, { maxBytes: MAX_PROJECT_FILE_BYTES })
    if ('reason' in read && read.reason !== 'missing') return invalid
    const text = 'reason' in read ? undefined : read.text
    const now = context()
    const entries = format.entries(text, now)
    const setUp = format.setUp(text, now)
    const removed = text === undefined ? undefined : format.remove(text)
    if (!entries || setUp === undefined || (text !== undefined && removed === undefined)) return invalid
    const states = Object.values(entries)
    return {
      file: format.file,
      state: 'ready',
      exists: text !== undefined,
      version: versionOf(text),
      entries,
      setUp: states.some((state) => state !== 'configured') ? lineDiff(text ?? '', setUp) : null,
      remove:
        text !== undefined && removed !== undefined && states.some((state) => state !== 'missing')
          ? lineDiff(text, removed)
          : null
    }
  }

  async function apply(environment: AbsolutePath, command: ProjectSetupCommand): Promise<ProjectSetupResult> {
    const format = formats.find(({ file }) => file === command.file)
    if (!format) return { reason: 'file-invalid' }
    let refused: ProjectSetupReason | undefined
    const refuse = (reason: ProjectSetupReason): undefined => {
      refused = reason
      return undefined
    }
    const result = await files.update(
      environment,
      format.entry,
      (text: string | undefined) => {
        refused = undefined
        if (versionOf(text) !== command.version) return refuse('file-changed')
        const now = context()
        const entries = format.entries(text, now)
        if (!entries) return refuse('file-invalid')
        if (command.action === 'remove')
          return text === undefined ? undefined : (format.remove(text) ?? refuse('file-invalid'))
        if (!command.replace && Object.values(entries).includes('modified')) return refuse('entry-modified')
        return format.setUp(text, now) ?? refuse('file-invalid')
      },
      { create: command.action === 'set-up', maxBytes: MAX_PROJECT_FILE_BYTES }
    )
    if (refused) return { reason: refused }
    if ('reason' in result) {
      // Ohne Datei gibt es nichts zu entfernen: Wer das bei fehlender Datei bestätigt, sah sie schon fehlen.
      if (result.reason === 'missing' && command.version === null) return { ok: true }
      return { reason: reasonOf(result.reason) }
    }
    return { ok: true }
  }

  return {
    status: (environment) => Promise.all(formats.map((format) => statusOf(environment, format))),
    apply
  }
}
