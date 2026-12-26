import { platform } from '../platform'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { link, lstat, mkdir, readFile, readdir, realpath, rename, stat, unlink, writeFile } from 'node:fs/promises'
import type { BigIntStats } from 'node:fs'
import { join } from 'node:path'
import * as v from 'valibot'
import { absolutePath, type AbsolutePath } from '../../../shared/brands'
import type { InboxJournal, OpenInboxJournal } from '../../ports/inbox-journal'
import type {
  InboxElection,
  JournalKind,
  InboxFile,
  InboxHandler,
  InboxHost,
  InboxLease,
  InboxResult
} from '../../ports/inbox-host'
import { issueManagedInboxIdentity } from './inbox-identity'
import { inboxJournal } from './inbox-journal'
import { endpoint, lease, listen, requestTransfer } from './inbox-pipe'
export { newInboxIdentity } from './inbox-pipe'

const ownerSchema = v.pipe(
  v.string(),
  v.parseJson(),
  v.strictObject({
    desktop: v.optional(v.boolean()),
    pid: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(2147483647)),
    nonce: v.pipe(v.string(), v.regex(/^[0-9a-f]{24}$/)),
    secret: v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/))
  })
)
const bindingSchema = v.pipe(
  v.string(),
  v.parseJson(),
  v.strictObject({
    id: v.pipe(v.string(), v.uuid()),
    root: v.string(),
    context: v.string(),
    identity: v.string(),
    git: v.boolean()
  })
)
const markerSchema = v.pipe(v.string(), v.parseJson(), v.object({ identity: v.string() }))
const unavailable = { reason: 'unavailable' } as const
const conflict = { reason: 'conflict' } as const
const hash = (path: string) => createHash('sha256').update(path).digest('hex')

function code(error: unknown, expected: string) {
  return error instanceof Error && 'code' in error && error.code === expected
}

async function ensurePrivate(folder: string) {
  await mkdir(folder, { recursive: true, mode: 0o700 })
  const info = await lstat(folder)
  return info.isDirectory() && (platform.id === 'win32' || (info.mode & 0o077) === 0)
}

// Erst den vollständig geschriebenen Inhalt sichtbar machen. Verlierer dürfen nur
// ihre eigene temporäre Datei entfernen, nie die veröffentlichte Generation.
async function install(target: string, record: unknown) {
  const temp = target + '.' + randomUUID() + '.tmp'
  await writeFile(temp, JSON.stringify(record), { flag: 'wx', flush: true, mode: 0o600 })
  try {
    await link(temp, target)
    return true
  } catch (error) {
    if (code(error, 'EEXIST')) return false
    return undefined
  } finally {
    await unlink(temp).catch(() => undefined)
  }
}

async function binding(path: string) {
  const text = await readFile(path, 'utf8').catch(() => undefined)
  if (text === undefined) return
  const parsed = v.safeParse(bindingSchema, text)
  if (parsed.success) return { ...parsed.output, writtenNs: (await stat(path, { bigint: true })).mtimeNs }
}

const identityOf = ({ dev, ino }: Pick<BigIntStats, 'dev' | 'ino'>) => String(dev) + ':' + String(ino)
const inodeOf = (identity: string) => identity.slice(identity.indexOf(':') + 1)

/**
 * Ob `now` noch der Ordner ist, den die Bindung meint. Die Gerätenummer allein beweist keinen Wechsel: Linux und macOS
 * vergeben sie beim Start neu (remote-control/95). Dann zählt, dass der Ordner schon da war, als die Bindung entstand.
 */
function isBound({ identity, writtenNs }: { identity: string; writtenNs: bigint }, now: BigIntStats) {
  if (identity === identityOf(now)) return true
  return inodeOf(identity) === String(now.ino) && now.birthtimeNs > 0n && now.birthtimeNs <= writtenNs
}

async function confirmedBinding(
  path: string,
  expected: v.InferOutput<typeof bindingSchema>,
  folder: BigIntStats,
  confirmed: boolean,
  primary?: string
): Promise<InboxResult<string>> {
  let stored = await binding(path)
  if (!stored && confirmed) {
    const linked = await install(path, expected)
    if (linked === undefined) return unavailable
    stored = await binding(path)
  }
  if (!stored) return unavailable
  if (
    stored.root !== expected.root ||
    stored.context !== expected.context ||
    stored.git !== expected.git ||
    !isBound(stored, folder)
  )
    return conflict
  if (primary && stored.id !== primary) return conflict
  return { value: stored.id }
}

async function bind(
  file: InboxFile,
  context: AbsolutePath,
  root: AbsolutePath,
  git: boolean,
  confirmed: boolean
): Promise<InboxResult<string>> {
  const directory = file('inbox-roots')
  try {
    if (!(await ensurePrivate(directory))) return unavailable
    const path = join(directory, hash(context))
    const info = await stat(git ? join(root, '.git') : root, { bigint: true })
    const primary = await binding(join(directory, hash(root)))
    if (context !== root && (!primary || primary.root !== root || !isBound(primary, info) || !primary.git))
      return conflict
    return await confirmedBinding(
      path,
      { root, context, git, identity: identityOf(info), id: primary?.id ?? randomUUID() },
      info,
      confirmed,
      primary?.id
    )
  } catch {
    return unavailable
  }
}

function alive(pid: number) {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return !code(error, 'ESRCH')
  }
}

type Owner = v.InferOutput<typeof ownerSchema>

async function installed(path: string) {
  return lstat(path).then(
    () => true,
    (error) => {
      if (code(error, 'ENOENT')) return false
      throw error
    }
  )
}
async function leader(folder: string, number: number) {
  if (!number) return
  const path = join(folder, 'owner-' + number)
  const parsed = v.safeParse(ownerSchema, await readFile(path, 'utf8'))
  if (!parsed.success) return null
  const previous = parsed.output
  if (!alive(previous.pid) || (await installed(join(folder, 'released-' + previous.nonce)))) return
  return previous
}

async function campaign(
  folder: string,
  number: number,
  receive: InboxHandler,
  policy?: InboxElection,
  previous?: Owner
) {
  const current = join(folder, 'owner-' + number)
  const next = join(folder, 'owner-' + (number + 1))
  const nonce = randomBytes(12).toString('hex')
  const secret = randomBytes(32).toString('hex')
  const record = { pid: process.pid, nonce, secret, desktop: policy?.desktop ?? false }
  const path = endpoint(nonce)
  let retired = false
  let ready = false
  async function transfer(candidate: string) {
    const parsed = v.safeParse(ownerSchema, candidate)
    if (
      !parsed.success ||
      !parsed.output.desktop ||
      !alive(parsed.output.pid) ||
      !ready ||
      retired ||
      !policy ||
      record.desktop
    )
      return false
    retired = true
    await policy.drain()
    const success = await install(next, parsed.output).catch(() => undefined)
    setImmediate(() => void close())
    return !!success
  }
  const close = await listen(
    path,
    secret,
    (peer, request) => (ready && !retired ? receive(peer, request) : Promise.resolve(unavailable)),
    transfer
  )
  try {
    if (previous) {
      await requestTransfer(endpoint(previous.nonce), previous.secret, JSON.stringify(record))
      const published = v.safeParse(ownerSchema, await readFile(current, 'utf8'))
      ready = published.success && published.output.secret === secret && published.output.nonce === nonce
    } else ready = !!(await install(current, record))
  } finally {
    if (!ready) await close()
  }
  if (!ready) return
  return {
    ...lease(path, secret, close),
    get owner() {
      return !retired
    },
    stale: () => installed(next),
    async dispose() {
      if (retired) return
      retired = true
      await close()
      await install(join(folder, 'released-' + nonce), true).catch(() => undefined)
    }
  }
}

async function elect(folder: string, receive: InboxHandler, policy?: InboxElection): Promise<InboxResult<InboxLease>> {
  if (!(await ensurePrivate(folder))) return unavailable
  for (let attempt = 0; attempt < 2; attempt++) {
    const generations = (await readdir(folder)).filter((entry) => /^owner-\d+$/.test(entry))
    const previous = await leader(folder, generations.length)
    if (previous === null) return unavailable
    const number = generations.length + 1
    if (previous && (!policy?.desktop || previous.desktop !== false)) {
      const next = join(folder, 'owner-' + number)
      return {
        value: {
          ...lease(endpoint(previous.nonce), previous.secret),
          stale: async () => (await installed(next)) || (await installed(join(folder, 'released-' + previous.nonce)))
        }
      }
    }
    const result = await campaign(folder, number, receive, policy, previous)
    if (result) return { value: result }
  }
  return unavailable
}

function watermark(identity: string, bytes: Buffer) {
  return { identity, size: bytes.length, digest: createHash('sha256').update(bytes).digest('hex') }
}

// Eine Quittung ist erst nach beiden Schreibvorgängen gültig. Ein Absturz
// dazwischen sperrt den Stamm, statt einen älteren Stand erneut zu verwenden.
async function replaceMarker(marker: string, state: ReturnType<typeof watermark>) {
  const path = marker + '.' + randomUUID() + '.tmp'
  await writeFile(path, JSON.stringify(state), { flag: 'wx', flush: true, mode: 0o600 })
  try {
    await rename(path, marker)
  } finally {
    await unlink(path).catch(() => undefined)
  }
}

function guardedAppend(
  journal: InboxJournal,
  marker: string,
  initial: ReturnType<typeof watermark>,
  bytes: Buffer
): InboxJournal {
  const running = createHash('sha256').update(bytes)
  let state = initial
  return {
    ...journal,
    async append(line, digest) {
      try {
        if (digest && digest !== state.digest) return unavailable
        if ((await readFile(marker, 'utf8')) !== JSON.stringify(state)) return unavailable
        const result = await journal.append(line, state.digest)
        if ('reason' in result) return result
        const chunk = Buffer.from(line + '\n')
        const next = {
          identity: state.identity,
          size: state.size + chunk.length,
          digest: running.update(chunk).copy().digest('hex')
        }
        await replaceMarker(marker, next)
        state = next
        return result
      } catch {
        return unavailable
      }
    }
  }
}

/**
 * Die Kennung, mit der sich ein Journal gegen sein Kennzeichen prüft: die gemerkte, solange nur die Gerätenummer eine
 * andere ist (siehe `isBound`). Inhalt und Länge prüft die Prüfsumme daneben.
 */
function markedIdentity(marker: string | undefined, now: BigIntStats) {
  const marked = v.safeParse(markerSchema, marker)
  return marked.success && inodeOf(marked.output.identity) === String(now.ino)
    ? marked.output.identity
    : identityOf(now)
}

function protectedJournal(file: InboxFile, kind: 'claims' | 'publication'): OpenInboxJournal {
  const open = inboxJournal((...names) => file('inbox-' + kind, ...names))
  return async (root) => {
    const folder = file('inbox-identities')
    const name = hash(root)
    const marker = join(folder, kind + '-' + name)
    const path = file('inbox-' + kind, 'agent-inbox', name + '.jsonl')
    const journal = await open(root)
    if ('reason' in journal) return journal
    try {
      if (await ensurePrivate(folder)) {
        const current = await lstat(path, { bigint: true })
        const previous = await readFile(marker, 'utf8').catch(() => undefined)
        const bytes = Buffer.from(Array.from(journal.lines, (line) => line + '\n').join(''))
        const state = watermark(markedIdentity(previous, current), bytes)
        const same =
          previous === undefined ? !bytes.length && (await install(marker, state)) : previous === JSON.stringify(state)
        if (current.isFile() && current.nlink === 1n && same && current.size === BigInt(bytes.length))
          return guardedAppend(journal, marker, state, bytes)
      }
    } catch {
      /* Nicht beweisbarer Dateibesitz sperrt alle weiteren Änderungen. */
    }
    await journal.close()
    return { reason: 'damaged' }
  }
}

// Die Diagnose öffnet weder eine neue Datei noch kürzt sie eine beschädigte letzte Zeile.
async function inspectJournal(file: InboxFile, kind: JournalKind, root: AbsolutePath) {
  const name = hash(root)
  const path = file(...(kind === 'delivery' ? [] : ['inbox-' + kind]), 'agent-inbox', name + '.jsonl')
  const damaged = { reason: 'damaged' } as const
  try {
    const guarded = kind === 'claims' || kind === 'publication'
    const marker = guarded
      ? await readFile(file('inbox-identities', kind + '-' + name), 'utf8').catch((error) => {
          if (!code(error, 'ENOENT')) throw error
          return undefined
        })
      : undefined
    const info = await lstat(path, { bigint: true }).catch((error) => {
      if (!code(error, 'ENOENT')) throw error
      return undefined
    })
    if (!info) return marker === undefined ? { value: [] } : damaged
    if (!info.isFile() || info.nlink !== 1n) return damaged
    const bytes = await readFile(path)
    if (guarded && marker !== JSON.stringify(watermark(markedIdentity(marker, info), bytes))) return damaged
    if (!bytes.length) return { value: [] }
    if (bytes.at(-1) !== 10) return damaged
    return { value: bytes.subarray(0, -1).toString('utf8').split('\n') }
  } catch {
    return unavailable
  }
}

export function inboxHost(file: InboxFile): InboxHost {
  return {
    inspectJournal: (kind, root) => inspectJournal(file, kind, root),
    issueTurn: (id, until) => issueManagedInboxIdentity(file, id, until),
    canonical: async (path) =>
      realpath(path)
        .then(absolutePath)
        .catch(() => undefined),
    bind: (context, root, git, confirmed) => bind(file, context, root, git, confirmed),
    elect: async (id, receive, policy) =>
      v.is(v.pipe(v.string(), v.uuid()), id)
        ? elect(file('inbox-owners', id), receive, policy).catch(() => unavailable)
        : unavailable,
    journal: (kind) =>
      kind === 'publication' || kind === 'claims'
        ? protectedJournal(file, kind)
        : inboxJournal(kind === 'delivery' ? file : (...names) => file('inbox-' + kind, ...names))
  }
}
