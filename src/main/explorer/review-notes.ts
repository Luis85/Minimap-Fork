import { randomUUID } from 'node:crypto'
import * as v from 'valibot'
import { parseDocument, stringify } from 'yaml'
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { splitHead } from '../../shared/frontmatter'
import { isRecord } from '../../shared/util/as-object'
import {
  reviewNote,
  reviewChange,
  type ReviewNote,
  type ReviewChange,
  type ReviewSaved,
  type ReviewList
} from '../../shared/review-notes'
import type { EnvironmentFiles } from '../ports/environment-files'

const base = childEntry(ROOT_ENTRY, '.minimap')
const reviews = childEntry(base, 'reviews')
const folder = childEntry(reviews, 'notes')
const invalid = { reason: 'invalid' } as const
const outside = { reason: 'outside' } as const

/** Auch ein Verweis innerhalb der Umgebung darf die Ablage nicht auf das Original umlenken. */
async function prepare(files: EnvironmentFiles, root: AbsolutePath, create: boolean) {
  for (const path of [base, reviews, folder]) {
    if (create) {
      const result = await files.makeFolder(root, path)
      if (typeof result !== 'string') return result
    }
    const kind = await files.kind(root, path, { follow: false })
    if (typeof kind !== 'string') return kind
    if (kind !== 'folder') return outside
  }
  return undefined
}

function markdown({ body, ...fields }: ReviewNote): string {
  return `---\n${stringify({ schema_version: 1, ...fields })}---\n${body}\n`
}

function decode(source: string, name: string): ReviewNote | undefined {
  const head = splitHead(source)
  if (!head) return undefined
  try {
    const doc = parseDocument(head.yaml)
    if (doc.errors.length || doc.warnings.length) return undefined
    const data: unknown = doc.toJS({ maxAliasCount: 0 })
    if (!isRecord(data) || data['schema_version'] !== 1) return undefined
    const { schema_version: _, ...fields } = data
    const parsed = v.safeParse(reviewNote, { ...fields, body: head.body.replace(/\r?\n$/, '') })
    if (parsed.success && parsed.output.id + '.md' === name) return parsed.output
  } catch {
    return undefined
  }
  return undefined
}

export async function readReviewNotes(files: EnvironmentFiles, root: AbsolutePath, path: string): Promise<ReviewList> {
  const problem = await prepare(files, root, false)
  if (problem) return problem.reason === 'missing' ? { notes: [], invalid: 0 } : problem
  const entries = await files.list(root, folder)
  if (!Array.isArray(entries)) return entries
  const notes = []
  let bad = 0
  for (const { kind, name } of entries) {
    if (kind !== 'file' || !name.endsWith('.md')) continue
    const entry = childEntry(folder, name)
    if (!entry) continue
    const read = await files.readText(root, entry)
    if ('reason' in read) {
      bad++
      continue
    }
    const note = decode(read.text, name)
    if (!note) bad++
    else if (note.path === path) notes.push({ note, version: read.version })
  }
  return { notes, invalid: bad }
}

async function createNote(
  files: EnvironmentFiles,
  root: AbsolutePath,
  change: Extract<ReviewChange, { action: 'create' }>
): Promise<ReviewSaved> {
  const { action: _, ...fields } = change
  const note: ReviewNote = { ...fields, id: randomUUID(), kind: change.kind ?? 'comment', status: 'open' }
  const entry = childEntry(folder, note.id + '.md')
  if (!entry) return invalid
  const saved = await files.createExclusive(root, entry, markdown(note))
  return 'reason' in saved ? saved : { note, version: saved.version }
}

async function changeNote(
  files: EnvironmentFiles,
  root: AbsolutePath,
  entry: EntryPath,
  change: Exclude<ReviewChange, { action: 'create' }>
): Promise<ReviewSaved> {
  const kind = await files.kind(root, entry, { follow: false })
  if (typeof kind !== 'string') return kind
  if (kind !== 'file') return outside
  let note: ReviewNote | undefined
  const saved = await files.update(
    root,
    entry,
    (text) => {
      const current = decode(text, change.id + '.md')
      if (!current) return undefined
      if (change.action === 'reanchor' && change.path !== current.path) return undefined
      note = change.action === 'status' ? { ...current, status: change.status } : { ...current, anchor: change.anchor }
      return markdown(note)
    },
    { expect: { version: change.version } }
  )
  if ('reason' in saved) return saved
  return note ? { note, version: saved.version } : invalid
}

/** Die Rolle kommt vom Aufrufer im Hauptprozess, nie aus der Rückmeldung. */
export async function saveReviewNote(
  files: EnvironmentFiles,
  root: AbsolutePath,
  change: ReviewChange,
  actor: 'user' | 'agent'
): Promise<ReviewSaved> {
  if (!v.is(reviewChange, change)) return invalid
  if (actor !== 'user' && (change.action !== 'status' || change.status !== 'review')) return { reason: 'forbidden' }
  const problem = await prepare(files, root, change.action === 'create')
  if (problem) return problem
  if (change.action === 'create') return createNote(files, root, change)
  const entry = childEntry(folder, change.id + '.md')
  return entry ? changeNote(files, root, entry, change) : invalid
}
