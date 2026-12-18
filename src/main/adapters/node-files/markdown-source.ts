/**
 * Die Quelle eines Imports mit `node:fs` lesen (Port `ports/markdown-source.ts`):
 * nur lesend, rekursiv die Dateien `*.md`, ohne die ausgeschlossenen Ordner,
 * ohne Verweisen zu folgen (auch keinem in einen Ordner: kein Kreis, nichts von
 * draußen). Die Wurzel selbst darf ein Verweis sein; sie kommt aus dem Ordnerdialog.
 */
import { readdir, stat } from 'node:fs/promises'
import { join } from 'node:path'
import type { AbsolutePath } from '../../../shared/brands'
import { compareText } from '../../../shared/util/compare'
import { decodeText } from '../../../shared/text-shape'
import { isSourceMarkdown, SKIPPED_SOURCE_FOLDERS } from '../../../shared/workflow/import/source'
import type {
  MarkdownSource,
  MarkdownSourceFile,
  MarkdownSourceLimits,
  MarkdownSourceRead
} from '../../ports/markdown-source'
import { readBytesAt } from './read'

const codeOf = (error: unknown): string | undefined => (error as NodeJS.ErrnoException | undefined)?.code

/** So viele Dateien liest der Adapter auf einmal. */
const PARALLEL = 16

interface Walk {
  /** `path` in NFC für das Ergebnis, `disk` so, wie das System den Namen liefert (unter macOS oft NFD). */
  found: { path: string; disk: string }[]
  skipped: MarkdownSourceRead['skipped']
  maxFiles: number
}

/** Sammelt die Markdown-Dateien unter `relative`; `false`, sobald es mehr als `maxFiles` sind. */
async function walk(relative: string, disk: string, state: Walk): Promise<boolean> {
  let entries
  try {
    entries = await readdir(disk, { withFileTypes: true })
  } catch (error) {
    // Die Quelle selbst nicht lesbar: der ganze Ordner scheitert; ein Unterordner steht in der Liste.
    if (!relative) throw error
    state.skipped.push({ path: relative, reason: 'failed' })
    return true
  }
  for (const entry of entries) {
    const path = (relative ? `${relative}/${entry.name}` : entry.name).normalize('NFC')
    if (entry.isDirectory() && !SKIPPED_SOURCE_FOLDERS.includes(entry.name)) {
      if (!(await walk(path, join(disk, entry.name), state))) return false
    } else if (entry.isFile() && isSourceMarkdown(entry.name)) {
      state.found.push({ path, disk: join(disk, entry.name) })
      if (state.found.length > state.maxFiles) return false
    }
  }
  return true
}

type ReadOne = MarkdownSourceRead['skipped'][number] | (MarkdownSourceFile & { size: number })

async function readOne({ path, disk }: Walk['found'][number], maxBytes: number): Promise<ReadOne> {
  const read = await readBytesAt(disk, maxBytes)
  if (read.kind !== 'bytes') return { path, reason: read.kind === 'tooLarge' ? 'too-large' : 'failed' }
  const text = decodeText(read.data)
  return text === undefined ? { path, reason: 'not-text' } : { path, text, size: read.data.length }
}

export const nodeMarkdownSource: MarkdownSource = {
  async readMarkdown(folder: AbsolutePath, limits: MarkdownSourceLimits) {
    try {
      if (!(await stat(folder)).isDirectory()) return { reason: 'not-a-folder' }
    } catch (error) {
      return { reason: codeOf(error) === 'ENOENT' ? 'missing' : 'failed' }
    }
    const state: Walk = { found: [], skipped: [], maxFiles: limits.maxFiles }
    try {
      if (!(await walk('', folder, state))) return { reason: 'too-many' }
    } catch {
      return { reason: 'failed' }
    }
    const files: MarkdownSourceFile[] = []
    let total = 0
    for (let start = 0; start < state.found.length; start += PARALLEL) {
      const batch = state.found.slice(start, start + PARALLEL)
      for (const one of await Promise.all(batch.map((one) => readOne(one, limits.maxFileBytes)))) {
        if ('reason' in one) {
          state.skipped.push(one)
          continue
        }
        total += one.size
        if (total > limits.maxTotalBytes) return { reason: 'too-large' }
        files.push({ path: one.path, text: one.text })
      }
    }
    return {
      files: files.sort((a, b) => compareText(a.path, b.path)),
      skipped: state.skipped.sort((a, b) => compareText(a.path, b.path))
    }
  }
}
