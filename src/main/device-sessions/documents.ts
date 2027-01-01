/** Eine Markdown-Datei des Projekts, wie das Handy sie zum Lesen bekommt: ohne Kopfdaten, die Überschrift für sich. */
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import { splitMarkdown } from '../../shared/workflow/markdown'
import type { EnvironmentFiles } from '../ports/environment-files'

const MOST_BYTES = 200_000

/** `named`: So heißt sie ohne eigene Überschrift. */
export async function readDocument(
  files: Pick<EnvironmentFiles, 'readText'>,
  { root, entry }: { root: AbsolutePath; entry: EntryPath },
  named: string
): Promise<{ title: string; text: string } | undefined> {
  const read = await files.readText(root, entry, { maxBytes: MOST_BYTES })
  if (!('text' in read)) return undefined
  return documentOf(read.text, named)
}

/** Schon gelesenes Markdown in derselben Form. */
export function documentOf(markdown: string, named: string): { title: string; text: string } {
  const { body } = splitMarkdown(markdown)
  const heading = /^#\s+(.+)$/m.exec(body)
  return { title: heading?.[1]?.trim() ?? named, text: heading ? body.replace(heading[0], '').trim() : body }
}
