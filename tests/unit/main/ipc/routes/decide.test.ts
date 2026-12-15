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
  expect(await route.call(workflow.decide, { path, hash, notes, action: { kind: 'accept' } }, sender)).toMatchObject({
    write: { kind: 'refused' }
  })
  expect(await call('alt', [notes[0]!.id])).toMatchObject({ write: { kind: 'changed' } })
  expect(await call(hash, [crypto.randomUUID()])).toMatchObject({ write: { kind: 'refused' } })
  expect(await call(hash, [notes[0]!.id])).toMatchObject({
    write: { kind: 'saved', ticket: { stage: 'build', comments: expect.stringContaining('Gesamtes Ticket — A') } }
  })
  expect(await route.call(workflow.reviewNotes, path, sender)).toMatchObject({
    notes: [{ status: 'handedOff' }, { status: 'open', kind: 'draft' }]
  })
})
