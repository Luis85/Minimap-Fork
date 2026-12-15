import { it, expect, vi } from 'vitest'
import { absolutePath, entryPath } from '@src/shared/brands'
import { workflow } from '@src/shared/contract/workflow'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakePage } from '@tests/fakes/page'
import { routeHarness } from '@tests/support/route-harness'
import { routeWorkflow, type WorkflowParts } from '@src/main/ipc/routes/workflow'
import { createWorkflowReader } from '@src/main/workflow/read'
import { memoryFiles } from '@tests/fakes/memory-files'
import type { Page } from '@src/main/ports/page'
import { reviewLinks } from '@src/main/agent-inbox'
import { message, snapshot, uid } from '@tests/fakes/inbox-snapshot'

it('verweigert fremde Notizen und veraltete Fassungen, übergibt nur ausgewählte Entwürfe', async () => {
  const root = absolutePath('/test')
  const path = entryPath('.scratch/alpha/issues/02-test.md')
  const text = '---\nstage: verify\n---\n# 02: Test\n\n**Status:** ready-for-agent\n'
  const files = memoryFiles({ [path]: text })
  const { appData } = memoryAppData()
  const sender = fakePage(2)
  const parts = {
    reviewBusy: () => true,
    files,
    appData,
    registry: { environmentOf: () => ({ path: root, name: 'Test' }) },
    board: { state: { readWorkflow: createWorkflowReader() }, watch: { refreshWorkflow: vi.fn() } }
  } as unknown as WorkflowParts
  const route = routeHarness<Page>((router) => routeWorkflow(router, parts))
  const create = (text: string) =>
    route.call(
      workflow.changeReviewNotes,
      { path, change: { kind: 'create', note: { kind: 'draft', anchor: { kind: 'ticket' }, revision: 'rev', text } } },
      sender
    )
  await create('A')
  const state = await create('B')
  if ('reason' in state) throw Error(state.reason)
  const notes = state.notes.map(({ id, version }) => ({ id, version }))
  const call = (hash: string, selected: string[]) =>
    route.call(workflow.decide, { path, hash, notes, action: { kind: 'return', task: 'Beheben', selected } }, sender)
  const hash = files.hash.sha256OfText(text)
  const history = () => route.call(workflow.returnHistory, path, sender)
  expect(await route.call(workflow.decide, { path, hash, notes, action: { kind: 'accept' } }, sender)).toMatchObject({
    write: { kind: 'refused' }
  })
  expect(await call('alt', [notes[0]!.id])).toMatchObject({ write: { kind: 'changed' } })
  expect(await call(hash, [crypto.randomUUID()])).toMatchObject({ write: { kind: 'refused' } })
  expect(await history()).toEqual({ entries: [] })
  expect(await call(hash, [notes[0]!.id])).toMatchObject({
    write: { kind: 'saved', ticket: { stage: 'build', comments: expect.stringContaining('Gesamtes Ticket — A') } }
  })
  expect(await route.call(workflow.reviewNotes, path, sender)).toMatchObject({
    notes: [{ status: 'handedOff' }, { status: 'open', kind: 'draft' }]
  })
  expect(await history()).toMatchObject({
    entries: [
      {
        ticket: { path, hash, stage: 'verify' },
        original: null,
        code: null,
        action: { kind: 'return', task: 'Beheben', selected: [notes[0]!.id] },
        notes: [
          { text: 'A', kind: 'draft' },
          { text: 'B', kind: 'draft' }
        ],
        missing: expect.arrayContaining(['assignment', 'code', 'chat'])
      }
    ]
  })
  expect((await call(hash, [notes[0]!.id])).write.kind).not.toBe('saved')
  const prior = await history()
  if ('reason' in prior) throw Error(prior.reason)
  expect(prior.entries).toHaveLength(1)
  const inbox = snapshot([message(1)])
  const id = uid(2)
  await reviewLinks(appData, id).send(
    { path, recipient: 'agent:tester', body: 'Frage', requestId: uid(3) },
    notes[0]!.id,
    async () => ({ ok: true, id: message(1).threadId })
  )
  parts.inboxCoordinator = { reviewRoot: async () => ({ value: { root, id, context: root, checkout: null } }) }
  parts.returnSources = {
    sessions: async () => [],
    inbox: { current: () => inbox },
    trees: { viewsOf: () => [], details: vi.fn(), diff: vi.fn(), reviewText: vi.fn() }
  }
  const next = text + '\n- [x] Dialog\n  - Beleg: test · OK · 123abcd\n'
  await files.update(root, path, () => next)
  const current = await route.call(workflow.reviewNotes, path, sender)
  if ('reason' in current) throw Error(current.reason)
  const batch = {
    path,
    hash: files.hash.sha256OfText(next),
    notes: current.notes,
    action: {
      kind: 'return' as const,
      task: 'Neu',
      selected: [],
      handoff: {
        bugs: [],
        proofs: [],
        assets: [],
        chat: {
          environment: id,
          ticket: path,
          threadId: notes[0]!.id,
          eventKeys: current.journal.map((entry) => entry.key),
          messageIds: [uid(1)]
        }
      }
    }
  }
  const wrong = { ...batch.action.handoff.chat, threadId: uid(7) }
  expect(
    await route.call(
      workflow.decide,
      { ...batch, action: { ...batch.action, handoff: { ...batch.action.handoff, chat: wrong } } },
      sender
    )
  ).toMatchObject({ write: { kind: 'refused' } })
  const both = await Promise.all([
    route.call(workflow.decide, batch, sender),
    route.call(workflow.decide, batch, sender)
  ])
  expect(both.filter((item) => item.write.kind === 'saved')).toHaveLength(1)
  const linked = await files.readText(root, path)
  if ('reason' in linked) throw Error(linked.reason)
  expect(linked.text).toContain('(minimap-review:')
  expect(linked.text).not.toContain('Bitte nachsehen.')
  expect(linked.text).not.toContain('/test/')
  inbox.threads[0]!.messages.push(message(4))
  expect(await history()).toMatchObject({
    entries: [
      prior.entries[0],
      {
        ticket: { criteria: [{ evidence: [{ source: 'implementer', commit: '123abcd' }] }] },
        chat: { messages: [{ id: uid(1) }] }
      }
    ]
  })
})

it('veröffentlicht nach einem Schreibfehler keine Rückgabe und holt nur einen tatsächlich geschriebenen Stand nach', async () => {
  const root = absolutePath('/test')
  const path = entryPath('.scratch/alpha/issues/02-test.md')
  const text = '---\nstage: verify\n---\n# 02: Test\n\n**Status:** ready-for-agent\n'
  const { appData } = memoryAppData()
  const sender = fakePage(2)
  const files = memoryFiles({ [path]: text })
  const restart = () =>
    routeHarness<Page>((router) =>
      routeWorkflow(router, {
        files,
        appData,
        registry: { environmentOf: () => ({ path: root }) },
        board: { state: { readWorkflow: createWorkflowReader() }, watch: { refreshWorkflow: vi.fn() } }
      } as unknown as WorkflowParts)
    )
  const input = {
    path,
    hash: files.hash.sha256OfText(text),
    notes: [],
    action: { kind: 'return' as const, selected: [], task: 'Neu' }
  }
  const update = appData.update
  let count = 0
  appData.update = (file, change) => {
    if (++count === 1 || count === 3) throw Error('Schreibfehler')
    update(file, change)
  }
  const route = restart()
  expect((await route.call(workflow.decide, input, sender)).write.kind).toBe('refused')
  expect(await route.call(workflow.returnHistory, path, sender)).toEqual({ entries: [] })
  expect(await files.readText(root, path)).toMatchObject({ text })
  expect(await route.call(workflow.decide, input, sender)).toMatchObject({ write: { kind: 'saved' }, handedOff: false })
  expect(await restart().call(workflow.returnHistory, path, sender)).toMatchObject({
    entries: [{ ticket: { hash: input.hash } }]
  })
})

it('bezieht den Ordner der Prüfnotizen ausschließlich vom aufrufenden Fenster', async () => {
  const east = fakePage(10)
  const west = fakePage(11)
  const parts = {
    appData: memoryAppData().appData,
    registry: {
      environmentOf: (page: Page) => ({ name: 'Projekt', path: absolutePath(page === east ? '/ost' : '/west') })
    }
  } as unknown as WorkflowParts
  const route = routeHarness<Page>((router) => routeWorkflow(router, parts))
  const path = '.scratch/board/issues/12-karte.md'
  const state = await route.call(
    workflow.changeReviewNotes,
    {
      path,
      change: { kind: 'create', note: { kind: 'note', anchor: { kind: 'ticket' }, text: 'Prüfen', revision: 'v1' } }
    },
    east
  )
  expect(state).toMatchObject({ notes: [{ text: 'Prüfen' }] })
  expect(await route.call(workflow.reviewNotes, path, east)).toEqual(state)
  expect(await route.call(workflow.reviewNotes, path, west)).toEqual({ notes: [], journal: [] })
})
