import { createHash, randomUUID } from 'node:crypto'
import { dirname, join } from 'node:path'
import { link, lstat, mkdir, open, readdir, readFile, stat, unlink, type FileHandle } from 'node:fs/promises'
import type { AbsolutePath } from '../../../shared/brands'
import type { InboxJournal, JournalRefusal, OpenInboxJournal } from '../../ports/inbox-journal'
import { removeDrafts, removeLeft } from '../private-file'

type FileFor = (...parts: string[]) => AbsolutePath

export function inboxJournal(file: FileFor): OpenInboxJournal {
  const openJournal: OpenInboxJournal = async (root) => {
    const name = createHash('sha256').update(root).digest('hex') + '.jsonl'
    await mkdir(file('agent-inbox'), { recursive: true, mode: 0o700 }).catch(() => undefined)
    const path = file('agent-inbox', name)
    const handle = await open(path, 'a+', 0o600).catch(() => undefined)
    if (!handle) return { reason: 'unavailable' }
    const journal = await readyJournal(path, handle).catch((): JournalRefusal => ({ reason: 'unavailable' }))
    if ('reason' in journal) await handle.close().catch(() => undefined)
    return journal
  }
  openJournal.inspect = () => inspectJournals(file)
  return openJournal
}

function completeLines(bytes: Buffer, committed = bytes.lastIndexOf(10) + 1): string[] {
  return committed
    ? bytes
        .subarray(0, committed - 1)
        .toString('utf8')
        .split('\n')
    : []
}

async function* inspectJournals(file: FileFor): AsyncIterable<string> {
  const entries = await readdir(file('agent-inbox'), { withFileTypes: true }).catch(() => [])
  for (const entry of entries) {
    if (!entry.isFile() || !/^[0-9a-f]{64}\.jsonl$/.test(entry.name)) continue
    const bytes = await readFile(file('agent-inbox', entry.name)).catch(() => undefined)
    if (bytes) yield* completeLines(bytes)
  }
}

async function readyJournal(path: string, handle: FileHandle): Promise<InboxJournal | JournalRefusal> {
  const identity = await handle.stat()
  const bytes = await handle.readFile()
  const committed = bytes.lastIndexOf(10) + 1
  const unavailable: JournalRefusal = { reason: 'unavailable' }
  if (committed !== bytes.length && !(await repairTail(path, committed, identity))) return unavailable
  let expectedSize = committed
  const lines = completeLines(bytes, committed)
  return {
    lines,
    async backup(token, documents, digest) {
      try {
        const journal = await readFile(path)
        if (!matches(journal, digest)) return false
        const archive = JSON.stringify({ journal: journal.toString('base64'), documents })
        return await saveBackup(dirname(path), token, archive)
      } catch {
        return false
      }
    },
    async append(line, digest) {
      try {
        const current = await stat(path)
        if (identity.dev !== current.dev || identity.ino !== current.ino || expectedSize !== current.size)
          return unavailable
        if (digest && !matches(await readFile(path), digest)) return unavailable
        await handle.appendFile(line + '\n', 'utf8')
        await handle.sync()
        expectedSize += Buffer.byteLength(line + '\n')
        return { ok: true }
      } catch {
        return unavailable
      }
    },
    async close() {
      await handle.close().catch(() => undefined)
    }
  }
}

async function repairTail(path: string, size: number, identity: { dev: number; ino: number }): Promise<boolean> {
  // Windows erlaubt das Kürzen nicht über den nur zum Anhängen geöffneten Deskriptor.
  const repair = await open(path, 'r+')
  try {
    const current = await repair.stat()
    if (identity.dev !== current.dev || identity.ino !== current.ino) return false
    await repair.truncate(size)
    await repair.sync()
    return true
  } finally {
    await repair.close()
  }
}

function matches(bytes: Buffer, digest: string): boolean {
  return createHash('sha256').update(bytes).digest('hex') === digest
}

/** Eine halbfertige Sicherung erhält nie den endgültigen Namen. Eine Wiederholung prüft ihren Inhalt. */
async function saveBackup(parent: string, token: string, archive: string): Promise<boolean> {
  if (!/^[a-f0-9]{64}$/.test(token)) return false
  const dir = join(parent, 'backups')
  await mkdir(dir, { recursive: true, mode: 0o700 })
  if (!(await lstat(dir)).isDirectory()) return false
  const final = join(dir, token + '.json')
  // Ein Entwurf hält das ganze Archiv; nach einem Absturz nimmt ihn die nächste Sicherung mit.
  await removeDrafts(dir, (name) => /^[a-f0-9]{64}\.json$/.test(name))
  // So hießen die Entwürfe früher, ohne die Datei zu nennen.
  await removeLeft(dir, (name) => /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.tmp$/.test(name))
  const temp = `${final}.${randomUUID()}`
  const handle = await open(temp, 'wx', 0o600)
  try {
    try {
      await handle.writeFile(archive, 'utf8')
      await handle.sync()
    } finally {
      await handle.close()
    }
    await link(temp, final).catch(() => undefined)
    return (await lstat(final)).isFile() && (await readFile(final, 'utf8')) === archive
  } finally {
    await unlink(temp).catch(() => undefined)
  }
}
