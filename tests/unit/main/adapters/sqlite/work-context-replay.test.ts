/** Wiederholen nach verlorener Antwort mit einem inzwischen neueren Arbeitsstand (Ticket 121). */
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { workContextDatabase } from '@src/main/adapters/sqlite/work-context-worker'
import {
  workContextClient,
  type StoreReply,
  type WorkContextChange,
  type WorkContextStore
} from '@src/main/ports/work-context-store'

const user = { origin: 'user' } as const
const owner = { recipient: { kind: 'user' }, at: 1000 } as const
const note = { id: crypto.randomUUID(), section: 'notes', text: 'Anfang' }

function value<T>(reply: StoreReply<T>): T {
  if ('reason' in reply) throw new Error(reply.reason)
  return reply.value
}

function open(path = ':memory:', loseFirstUpdate = false) {
  const execute = workContextDatabase(path)
  return workContextClient(async (request) => {
    const reply = execute(structuredClone(request))
    if (loseFirstUpdate && request.op === 'update') {
      loseFirstUpdate = false
      return { reason: 'storage' }
    }
    return reply
  })
}

async function start(store: WorkContextStore) {
  const binding = value(await store.bind({ kind: 'git', path: '/p', folder: 'f', anchor: 'g', anchorPath: '/p/.git' }))
  if (binding.kind !== 'bound') throw new Error('Projekt nicht gebunden')
  const { projectId } = binding
  const creation = { operationId: crypto.randomUUID(), title: 'Stand', entries: [note], provenance: user }
  const { id } = value(await store.create(projectId, creation))
  return { projectId, id, creation }
}

function edit(base: number, title: string): WorkContextChange {
  const changes = [{ kind: 'edit' as const, id: note.id, text: title, base }]
  return { operationId: crypto.randomUUID(), base, title, changes, provenance: user }
}

describe('Revision eines bestätigten Vorgangs (121)', { timeout: 30_000 }, () => {
  it('nennt nach verlorener Antwort dreimal und nach Neustart die damalige Revision neben dem heutigen Stand', async () => {
    const folder = await mkdtemp(join(tmpdir(), 'minimap-replay-'))
    const path = join(folder, 'work-contexts.sqlite')
    let first = open(path, true)
    const second = open(path)
    try {
      const { projectId, id, creation } = await start(first)
      const change = edit(1, 'A')
      const confirm = () => first.update(projectId, id, change, owner)
      expect(await confirm()).toEqual({ reason: 'storage' })
      const current = value(await second.update(projectId, id, edit(2, 'F'), owner))
      expect(current.revision).toBe(3)
      expect(current).not.toHaveProperty('operationRevision')
      const expected = { ...current, operationRevision: 2 }
      for (let attempt = 0; attempt < 3; attempt++) expect(value(await confirm())).toEqual(expected)
      expect(await first.update(projectId, id, { ...change, title: 'X' }, owner)).toEqual({
        reason: 'operation-reused'
      })
      expect(value(await second.create(projectId, creation))).toEqual(current)
      await first.close()
      await second.close()
      first = open(path)
      expect(value(await confirm())).toEqual(expected)
      expect(value(await first.read(projectId, id))).toEqual(current)
      expect(value(await first.history(projectId, id))).toHaveLength(3)
    } finally {
      await first.close()
      await second.close()
      await rm(folder, { force: true, recursive: true })
    }
  })

  it('merkt sich auch die Revision eines Vorgangs ohne neue Fassung, unabhängig von seiner Basis', async () => {
    const store = open()
    const { projectId, id } = await start(store)
    const written = value(await store.update(projectId, id, edit(1, 'A')))
    const unchanged = edit(1, 'A')
    expect(value(await store.update(projectId, id, unchanged))).toEqual(written)
    expect(value(await store.update(projectId, id, unchanged))).toEqual(written)
    const current = value(await store.update(projectId, id, edit(2, 'F')))
    expect(value(await store.update(projectId, id, unchanged))).toEqual({ ...current, operationRevision: 2 })
    expect(value(await store.history(projectId, id))).toHaveLength(3)
    await store.close()
  })

  it('gibt einem Agenten nur die heutige Lesesicht und prüft einen Widerruf vor der Wiederholung', async () => {
    const store = open()
    const { projectId, id } = await start(store)
    const recipient = { kind: 'agent', session: 's1', instance: 'codex', agent: 'codex', account: 'a' } as const
    const grant = value(await store.grant(projectId, id, { scope: 'session', use: 'target', recipient }))
    value(
      await store.setSectionRight(projectId, id, { section: note.section, role: 'edit', confirm: false, export: false })
    )
    const as = { recipient, at: Date.now() }
    const change: WorkContextChange = {
      operationId: crypto.randomUUID(),
      base: 1,
      changes: [{ kind: 'edit', id: note.id, text: 'A' }],
      provenance: { origin: 'agent', author: recipient.agent, sourceSession: recipient.session }
    }
    const send = () => store.update(projectId, id, change, as)
    expect(value(await send()).revision).toBe(2)
    const entry = { id: crypto.randomUUID(), section: 'other', text: 'Privat' }
    value(await store.update(projectId, id, { ...edit(2, 'F'), changes: [{ kind: 'add', entry }] }))
    const visible = value(await send())
    expect(visible).toEqual(value(await store.read(projectId, id, as)))
    expect(visible.entries).toEqual([{ ...note, text: 'A' }])
    value(await store.revoke(projectId, id, grant.id))
    expect(await send()).toEqual({ reason: 'denied', cause: 'revoked' })
    await store.close()
  })
})
