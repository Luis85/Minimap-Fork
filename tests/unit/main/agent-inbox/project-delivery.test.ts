import { describe, expect, it } from 'vitest'
import { candidates } from '@src/main/agent-inbox/dispatch-plan'
import { DeliveryEngine } from '@src/main/agent-inbox/delivery-engine'
import { DeliveryInput } from '@src/main/agent-inbox/delivery-input'
import { loadDeliveryJournal } from '@src/main/agent-inbox/delivery-journal'
import { accepted, actor, claimsBench } from './claims.testutil'
import { fixtureRuntime, message, snapshot } from './delivery-fixture'
import { builder, reviewer, useInteropApp } from './interoperability.testutil'

describe('Übergang von der Inbox zur Agentenlaufzeit', { timeout: 30000 }, () => {
  const inbox = useInteropApp()

  it('vergibt bei der MCP-Abfrage nur Ansprüche für die externe Post und bewahrt beide Arten Projektpost', async () => {
    const { app, root } = inbox
    await app.publish([reviewer], 'Arbeitsauftrag')
    await app.publish([reviewer, builder], 'Notiz')
    await app.publish([builder], 'Extern')
    expect(await app.letter('Extern')).toHaveProperty('delivery_id')
    expect(await app.claims.list(root, reviewer)).toEqual({ value: [] })
    const resolved = accepted(await app.coordinator.resolve(root))
    const { pending, inventory } = accepted(await app.coordinator.inspectCurrent(resolved))
    const environments = accepted(await app.coordinator.environmentsOf(resolved))
    for (const { id, body } of inventory.threads.flatMap((thread) => thread.messages)) {
      expect(pending).toContainEqual(expect.objectContaining({ id, origin: 'verified' }))
      expect(environments.get(id)).toBe(body === 'Extern' ? undefined : root)
    }
  })

  it('nimmt alte V1-Aufträge nicht wieder auf und plant auch für neue Nachrichten keinen Turn', async () => {
    const { app, root } = inbox
    const load = async () => {
      const journal = await loadDeliveryJournal(app.coordinator.openDelivery, root)
      if ('reason' in journal) throw new Error(journal.reason)
      return journal
    }
    const previous = await load()
    const { now, uuid, provider } = fixtureRuntime()
    await new DeliveryInput(snapshot([message(1)])).reconcile(previous, uuid, now())
    await previous.close()
    const runtime = { now, uuid, provider: { authStatus: provider.authStatus } }
    const engine = new DeliveryEngine(root, await load(), runtime, () => {})
    try {
      await engine.initialize()
      engine.resume()
      await engine.observe(snapshot([message(1), message(2)]))
      await engine.refresh()
      expect(engine.snapshot().deliveries).toEqual([
        expect.objectContaining({ messageId: message(1).id, status: 'queued', attempt: 0 })
      ])
      expect(provider.authStatus).not.toHaveBeenCalled()
    } finally {
      await engine.close()
    }
  })
})

it('beachtet den Beginn im Anspruchsjournal auch ohne Desktop-Zeile, je Empfänger', async () => {
  const app = await claimsBench()
  try {
    const root = accepted(await app.coordinator.resolve(app.context))
    const started = (recipient: string) => app.coordinator.startedMessages(root, recipient)
    const claim = accepted(await app.reserve(await app.offered()))
    expect(accepted(await started(actor))).toEqual(new Set())
    accepted(await app.ack(claim, 'started'))
    expect(accepted(await started(actor))).toEqual(new Set([claim.messageId]))
    expect(accepted(await started(builder))).toEqual(new Set())
    accepted(await app.ack(claim, 'failed'))
    expect(accepted(await started(actor))).toEqual(new Set([claim.messageId]))
  } finally {
    await app.dispose()
  }
})

it.each(['mailbox', 'codex'] as const)(
  'schützt die schon beantwortete Gruppenpost beim Wechsel zu %s je Adresse',
  (provider) => {
    const request = message(1, { to: ['agent:architekt', 'agent:tester'] })
    const response = message(2, {
      from: request.to[0]!,
      to: [request.from],
      replyTo: request.id,
      kind: 'response',
      expectsResponse: false
    })
    const scan = { ...snapshot([request, response]), complete: true, seenMessageIds: new Set<string>() }
    for (const profile of scan.profiles) profile.provider = provider
    const { threadId, id, from: actor, fingerprint } = request
    const publications = [{ threadId, id, actor, fingerprint, origin: 'verified' as const }]
    const rows = candidates(scan, publications, { trust: 'verified', grants: [] })
    expect(rows.map(({ profile, answered }) => [profile.id, answered])).toEqual([
      ['architekt', true],
      ['tester', false]
    ])
  }
)
