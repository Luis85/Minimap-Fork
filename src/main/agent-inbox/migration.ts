import { createHash } from 'node:crypto'
import type { AbsolutePath } from '../../shared/brands'
import type { MigrationCommand, MigrationResult } from '../../shared/agent-inbox/migration'
import { openQuestions } from '../../shared/agent-inbox/questions'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { DeliveryJournal } from './delivery-journal'
import { createInboxScanner, type InboxScan } from './scan'

type Document = { entry: string; text: string }
type Preview = Extract<MigrationResult, { state: 'preview' }>
type Problem = Extract<MigrationResult, { reason: string }>
type Inspection = { preview: Preview; documents: Document[]; ids: string[] }

async function inspect(
  files: EnvironmentFiles,
  root: AbsolutePath,
  journal: DeliveryJournal
): Promise<Inspection | Problem> {
  const documents: Document[] = []
  // Genau die geprüften Texte sichern, auch fremde Felder und die ursprünglichen Zeilenenden.
  const scan = await createInboxScanner(
    {
      kind: (...args) => files.kind(...args),
      list: (...args) => files.list(...args),
      checkReference: (...args) => files.checkReference(...args),
      async readText(...args) {
        const file = await files.readText(...args)
        if (!('reason' in file)) documents.push({ entry: args[1], text: file.text })
        return file
      }
    },
    root
  )()
  if (!scan.complete) return { reason: 'unavailable' }
  if (scan.diagnostics.some((d) => d.reason === 'unsupported-version')) return { reason: 'unsupported-version' }
  if (scan.diagnostics.length) return { reason: 'invalid' }
  documents.sort((a, b) => a.entry.localeCompare(b.entry, 'en'))
  const hash = createHash('sha256').update(JSON.stringify([root, journal.digest()]))
  for (const doc of documents) hash.update(JSON.stringify(doc))
  return describe(scan, documents, journal, hash.digest('hex'))
}

function describe(
  scan: InboxScan,
  documents: Document[],
  journal: DeliveryJournal,
  token: string
): Inspection | Problem {
  const messages = scan.threads.flatMap((t) => t.messages)
  const sources = new Map(messages.map((m) => [m.id, m]))
  const orphaned: string[] = []
  const running: string[] = []
  for (const row of journal.deliveries.values()) {
    const source = sources.get(row.messageId)
    if (!source) orphaned.push(row.id)
    else if (source.threadId !== row.threadId || source.fingerprint !== row.fingerprint) return { reason: 'stale' }
    if (row.status === 'running') running.push(row.id)
  }
  const questions = scan.threads
    .filter((t) => t.lifecycle === 'open')
    .flatMap((t) => openQuestions(t.messages.map((m) => ({ ...m, isNew: false }))).map((m) => m.id))
  const legacyDocuments = [...scan.threads, ...scan.profiles, ...messages].filter((d) => d.schemaVersion !== 2).length
  const preview: Preview = {
    state: 'preview',
    token,
    threads: scan.threads.length,
    messages: messages.length,
    profiles: scan.profiles.length,
    legacyDocuments,
    openQuestions: questions,
    running,
    missingJournal: messages.length > 0 && journal.empty,
    orphaned
  }
  return { preview, documents, ids: [...sources.keys()] }
}

/** Nur innerhalb der Schreibwarteschlange des Zustellers. Die Dokumente bleiben unverändert. */
export function createMigration(
  root: AbsolutePath,
  journal: DeliveryJournal,
  serial: (job: () => Promise<MigrationResult>) => Promise<MigrationResult>
) {
  let pending: string | undefined
  return (files: EnvironmentFiles, command: MigrationCommand) => serial(() => migrate(files, command))
  async function migrate(files: EnvironmentFiles, command: MigrationCommand): Promise<MigrationResult> {
    if (!journal.available) return { reason: 'unavailable' }
    if (journal.migrated) {
      if (command.action !== 'preview' && command.token !== journal.migrated) return { reason: 'stale' }
      return { state: 'migrated', token: journal.migrated }
    }
    if (command.action === 'preview') {
      pending = undefined
      const result = await inspect(files, root, journal)
      if ('reason' in result) return result
      pending = result.preview.token
      return result.preview
    }
    if (command.token !== pending) return { reason: 'stale' }
    pending = undefined
    if (command.action === 'abort') return { state: 'aborted' }
    return confirm(files, root, journal, command.token)
  }
}

async function confirm(
  files: EnvironmentFiles,
  root: AbsolutePath,
  journal: DeliveryJournal,
  token: string
): Promise<MigrationResult> {
  const current = await inspect(files, root, journal)
  if ('reason' in current) return current
  if (current.preview.token !== token) return { reason: 'stale' }
  if (current.preview.running.length) return { reason: 'busy' }
  if (!(await journal.backup(token, current.documents))) return { reason: 'backup-failed' }
  const checked = await inspect(files, root, journal)
  if ('reason' in checked || checked.preview.token !== token) return { reason: 'stale' }
  if (!(await journal.upgrade(token, checked.ids))) return { reason: 'unavailable' }
  return { state: 'migrated', token }
}
