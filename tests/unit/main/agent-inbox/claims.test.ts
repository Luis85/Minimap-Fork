import { afterEach, beforeEach, describe, it, expect } from 'vitest'
import { join } from 'node:path'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { randomUUID } from 'node:crypto'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { inboxHost } from '@src/main/adapters/app-data/inbox-host'
import { environmentFiles as files } from '@src/main/adapters/node-files/text-files'
import { nodeGitFiles as gitFiles } from '@src/main/adapters/node-files/git-files'
import {
  createInboxClaims,
  createInboxCoordinator,
  createInboxThreadWriter,
  type InboxCoordinator,
  type InboxClaimRow
} from '@src/main/agent-inbox'

const live = async () => true
const actor = 'agent:reviewer'
const holder = 'test-channel'
const owner = 'human:owner'
const mailbox = { actor, holder, via: 'mailbox' as const, leaseMs: 1000, idempotencyKey: 'mailbox' }
const auto = { actor, via: 'automatic' as const, leaseMs: 1000, idempotencyKey: 'auto' }
function accepted<T>(result: { value: T } | { reason: string }): T {
  if ('reason' in result) throw new Error(result.reason)
  return result.value
}

describe('Ein Anspruch je Zustellung', () => {
  let context: AbsolutePath
  let coordinator: InboxCoordinator
  let inboxId: string
  let now: number
  let row: InboxClaimRow
  const claims = () => createInboxClaims(coordinator, () => now)
  const offered = async () => {
    const post = await coordinator.publish(
      context,
      {
        inboxId,
        actor: owner,
        idempotencyKey: randomUUID(),
        to: [actor],
        body: 'Prüfen',
        kind: 'assignment',
        expectsResponse: true,
        references: []
      },
      live
    )
    if ('reason' in post) throw new Error(post.reason)
    const { threadId, messageId, fingerprint } = post
    return accepted(await claims().offer(context, { threadId, messageId, fingerprint, recipient: actor }))
  }
  const reserve = () =>
    claims().reserve(context, { ...mailbox, deliveryId: row.deliveryId, expectedRevision: row.revision }, live)
  const ack = async (claim: InboxClaimRow, phase: 'received' | 'started' | 'completed', resultId?: string) => {
    const input = {
      deliveryId: claim.deliveryId,
      actor,
      holder,
      claimId: claim.claimId!,
      phase,
      idempotencyKey: phase,
      resultId
    }
    return claims().acknowledge(context, input, live)
  }

  beforeEach(async () => {
    context = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'inbox-claims-'))))
    const host = inboxHost((...parts) => absolutePath(join(context, 'data', ...parts)))
    coordinator = createInboxCoordinator({
      host,
      files,
      gitFiles,
      desktop: true,
      writer: createInboxThreadWriter(files),
      listWorktrees: async () => ({ stdout: '', stderr: '', exitCode: 0 })
    })
    inboxId = accepted(await coordinator.resolve(context)).id
    now = 1000
    row = await offered()
  })
  afterEach(async () => {
    await coordinator.dispose()
    await rm(context, { recursive: true, force: true })
  })

  it('ordnet parallele Ansprüche und schließt auch nach erneutem Einlesen einen zweiten Start aus', async () => {
    const attempt = { ...auto, deliveryId: row.deliveryId, expectedRevision: row.revision }
    const results = await Promise.all([reserve(), claims().reserve(context, attempt, live)])
    expect(results.filter((result) => 'value' in result)).toHaveLength(1)
    expect(results.filter((result) => 'reason' in result)).toHaveLength(1)
    const [stored] = accepted(await claims().list(context, actor))
    expect(stored).toMatchObject({ state: 'claimed', revision: row.revision + 1 })
    expect(
      await claims().reserve(context, { ...attempt, expectedRevision: stored!.revision, idempotencyKey: 'again' }, live)
    ).toHaveProperty('reason')
    expect(accepted(await claims().list(context, 'agent:other'))).toEqual([])
  })

  it('bestätigt Empfang getrennt vom Beginn und gibt nur unbegonnene Arbeit nach Ablauf frei', async () => {
    const claim = accepted(await reserve())
    expect(accepted(await reserve())).toEqual(claim)
    expect(accepted(await ack(claim, 'received'))).toMatchObject({ state: 'claimed', receivedAt: now })
    expect(await ack(claim, 'completed')).toHaveProperty('reason')
    now = claim.expiresAt!
    const [released] = accepted(await claims().list(context, actor))
    expect(released).toMatchObject({ state: 'queued', receivedAt: 1000 })
    expect(released?.claimId).toBeUndefined()
    expect(await reserve()).toHaveProperty('reason')
    const next = accepted(
      await claims().reserve(
        context,
        { ...auto, expectedRevision: released!.revision, deliveryId: row.deliveryId },
        live
      )
    )
    expect(next.claimId).not.toBe(claim.claimId)
    expect(await ack(claim, 'started')).toHaveProperty('reason')
  })

  it('lässt begonnene Arbeit nach Fristablauf unklar und sperrt den nächsten Auftrag derselben Identität', async () => {
    const claim = accepted(await reserve())
    expect(accepted(await ack(claim, 'started')).state).toBe('running')
    now = claim.expiresAt!
    expect(accepted(await claims().list(context, actor))[0]?.state).toBe('uncertain')
    expect(await ack(claim, 'completed')).toHaveProperty('reason')
    const next = await offered()
    expect(
      await claims().reserve(context, { ...auto, expectedRevision: next.revision, deliveryId: next.deliveryId }, live)
    ).toEqual({ reason: 'busy' })
  })

  it('verweigert fremde Übernahmen, falsche Revisionen und Widerruf vor dem Schreiben', async () => {
    const base = { ...mailbox, deliveryId: row.deliveryId, expectedRevision: row.revision }
    expect(await claims().reserve(context, { ...base, actor: 'agent:other' }, live)).toEqual({ reason: 'unauthorized' })
    expect(await claims().reserve(context, { ...base, expectedRevision: row.revision + 1 }, live)).toEqual({
      reason: 'conflict'
    })
    expect(await claims().reserve(context, base, async () => false)).toEqual({ reason: 'unauthorized' })
    const claim = accepted(await reserve())
    expect(await claims().reserve(context, { ...base, leaseMs: 10 }, live)).toEqual({ reason: 'conflict' })
    expect(
      await claims().acknowledge(
        context,
        {
          actor,
          holder: 'other',
          claimId: claim.claimId!,
          deliveryId: claim.deliveryId,
          phase: 'started',
          idempotencyKey: 'wrong'
        },
        live
      )
    ).toEqual({ reason: 'unauthorized' })
  })

  it('verknüpft nur das zum Anspruch gehörende veröffentlichte Ergebnis, auch nach verlorenem Abschluss', async () => {
    const claim = accepted(await reserve())
    accepted(await ack(claim, 'started'))
    expect(await ack(claim, 'completed', randomUUID())).toHaveProperty('reason')
    const post = await coordinator.publish(
      context,
      {
        inboxId,
        actor,
        threadId: row.threadId,
        executionId: claim.claimId!,
        terminal: true,
        replyTo: row.messageId,
        idempotencyKey: 'result',
        kind: 'response',
        to: [owner],
        body: 'OK',
        expectsResponse: false,
        references: []
      },
      live
    )
    if ('reason' in post) throw new Error(post.reason)
    now = claim.expiresAt!
    expect(accepted(await claims().list(context, actor))[0]).toMatchObject({
      state: 'completed',
      resultId: post.messageId
    })
  })
})
