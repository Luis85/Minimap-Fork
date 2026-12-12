import {
  createHash,
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  randomBytes,
  randomUUID,
  sign
} from 'node:crypto'
import { lstat, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import * as v from 'valibot'
import type { InboxFile, InboxIdentity, InboxResult } from '../../ports/inbox-host'
import { platform } from '../platform'
import { inboxPrivateKeyEncoding, inboxPublicKeyEncoding } from './inbox-key-format'
import { newInboxIdentity } from './inbox-pipe'

const unavailable = { reason: 'unavailable' } as const
const token = v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/))
const id = v.pipe(v.string(), v.uuid())
const record = v.pipe(
  v.string(),
  v.parseJson(),
  v.strictObject({
    inboxId: id,
    key: v.pipe(v.string(), v.maxLength(256)),
    until: v.nullable(v.pipe(v.number(), v.safeInteger()))
  })
)

function hash(input: Buffer | string) {
  return createHash('sha256').update(input).digest('hex')
}

async function privatePath(file: InboxFile, inboxId: string, handle: string, managed: boolean) {
  if (!v.is(id, inboxId) || !v.is(token, handle)) return
  const dir = file(managed ? 'inbox-runs' : 'inbox-clients')
  await mkdir(dir, { recursive: true, mode: 0o700 })
  const folder = await lstat(dir)
  if (!folder.isDirectory() || (platform.id !== 'win32' && (folder.mode & 0o077) !== 0)) return
  return join(dir, hash(inboxId + ':' + handle))
}

async function issue(file: InboxFile, inboxId: string, until: number | null) {
  try {
    const handle = randomBytes(32).toString('hex')
    const path = await privatePath(file, inboxId, handle, until !== null)
    if (!path) return unavailable
    const pair = generateKeyPairSync('ed25519')
    const key = pair.privateKey.export(inboxPrivateKeyEncoding).toString('base64')
    const principalId = hash(pair.publicKey.export(inboxPublicKeyEncoding))
    await writeFile(path, JSON.stringify({ inboxId, key, until }), { flag: 'wx', flush: true, mode: 0o600 })
    return { value: { handle, principalId, revoke: () => unlink(path).catch(() => undefined) } }
  } catch {
    return unavailable
  }
}

/** Nur der lokale Einrichtungsbefehl vergibt dauerhafte, zufällige Plätze. */
export function provisionInboxIdentity(file: InboxFile, inboxId: string) {
  return issue(file, inboxId, null)
}

/** Der Starter übergibt die einmalige Zuordnung ausschließlich dem verwalteten Prozess. */
export async function issueManagedInboxIdentity(file: InboxFile, inboxId: string, until: number) {
  if (!Number.isSafeInteger(until) || until <= Date.now()) return unavailable
  return issue(file, inboxId, until)
}

async function consume(path: string, managed: boolean) {
  const selected = managed ? path + '.' + randomUUID() : path
  if (managed) await rename(path, selected)
  try {
    const info = await lstat(selected)
    if (!info.isFile() || info.nlink !== 1 || info.size > 1024) return
    if (platform.id !== 'win32' && (info.mode & 0o077) !== 0) return
    const parsed = v.safeParse(record, await readFile(selected, 'utf8'))
    if (parsed.success) return parsed.output
  } finally {
    if (managed) await unlink(selected).catch(() => undefined)
  }
}

export async function clientIdentity(
  file: InboxFile,
  inboxId: string,
  slot?: string,
  turn?: string
): Promise<InboxResult<InboxIdentity>> {
  if (slot === undefined && turn === undefined) return { value: { ...newInboxIdentity(), ephemeral: true } }
  if (slot !== undefined && turn !== undefined) return unavailable
  const managed = turn !== undefined
  try {
    const path = await privatePath(file, inboxId, turn ?? slot ?? '', managed)
    if (!path) return unavailable
    const stored = await consume(path, managed)
    if (!stored || stored.inboxId !== inboxId || managed !== (stored.until !== null)) return unavailable
    if (stored.until !== null && stored.until <= Date.now()) return unavailable
    const key = createPrivateKey({ key: Buffer.from(stored.key, 'base64'), ...inboxPrivateKeyEncoding })
    if (key.asymmetricKeyType !== 'ed25519') return unavailable
    return {
      value: {
        managed,
        publicKey: createPublicKey(key).export(inboxPublicKeyEncoding).toString('base64'),
        sign: (challenge) => sign(null, Buffer.from(challenge), key).toString('base64')
      }
    }
  } catch {
    return unavailable
  }
}
