import { workflowStores } from '@tests/fakes/workflow-profile'
import { fileReviews } from '@src/main/adapters/app-data/file-review'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { sid } from '@tests/fakes/session-id'
import { acceptedReview } from '@src/main/git'
import { it, expect, vi } from 'vitest'
import { absolutePath, entryPath } from '@src/shared/brands'
import { workflow } from '@src/shared/contract/workflow'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakePage } from '@tests/fakes/connection'
import { fakeReviewThreads, uid } from '@tests/fakes/review-threads'
import { memoryFiles } from '@tests/fakes/memory-files'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { withReviewReading, type ReviewRouteParts } from '@tests/support/review-route'
import { routeHarness } from '@tests/support/route-harness'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import { routeWorkflow } from '@src/main/ipc/routes/workflow'
import { createWorkflowReader } from '@src/main/workflow/read'
import { createWorkflowRuns } from '@src/main/workflows'
import type { UncommittedFile } from '@src/shared/git/worktree-details'

const root = absolutePath('/test')
const other = absolutePath('/anderswo')
const path = entryPath('.scratch/alpha/issues/02-test.md')
const template =
  '---\nstage: verify\n---\n# Test\n\n**Status:** ready-for-agent\n\n## Abnahmekriterien\n\n- [x] Farbe\n  - Prüfung: standard · Blau · workflow:check@v1\n'
const head = 'b'.repeat(40)
const worktree = '/tree'
function setup(depth = 'standard') {
  const text = template.replace('standard', depth)
  const files = memoryFiles({ [path]: text })
  const { appData } = memoryAppData()
  const sender = fakePage(2)
  const hash = files.hash.sha256OfText(text)
  const original = {
    format: 1,
    path,
    hash,
    startedAt: 1,
    title: 'Test',
    description: '',
    criteria: ['Farbe'],
    sections: [],
    sources: [],
    commit: head
  }
  const info = {
    ok: true,
    head,
    locked: false,
    files: [],
    fileCount: 0,
    uncommitted: [] as UncommittedFile[],
    commits: [],
    ahead: 0,
    behind: 0
  }
  const details = vi.fn(async () => info)
  const stores = workflowStores(appData)
  /** Fenster 3 zeigt einen anderen Ordner. */
  const environmentOf = ({ id }: { id: string }) => ({ path: id === fakePage(3).id ? other : root, name: 'Test' })
  const parts = {
    files,
    ...stores,
    reviewBusy: () => false,
    registry: { environmentOf },
    reviewThreads: () => fakeReviewThreads({ root, id: uid(1) }),
    board: {
      state: {
        readWorkflow: createWorkflowReader(),
        assignments: { view: async () => ({ original, current: original }) }
      },
      watch: { refreshWorkflow: vi.fn() }
    },
    automaticReview: { read: async () => ({ enabled: false, state: 'idle', head: null, report: null }) },
    returnSources: {
      sessions: async () => [],
      review: acceptedReview(fileReviews(appData)),
      trees: {
        viewsOf: () => [
          {
            path: worktree,
            owner: { kind: 'ticket', feature: 'alpha', number: '02' },
            base: 'main',
            branch: 'neu',
            state: null,
            since: 10
          }
        ],
        details
      }
    }
  } as unknown as ReviewRouteParts
  const scopes = createConnectionScopes(() => {})
  const whole = withReviewReading(parts, () => [root, other], scopes.scopeOf)
  const route = routeHarness<Page>((router) => routeWorkflow(router, whole))
  /** Wie in der App: Die Seite ist fort, und mit ihr endet der Bereich ihres Fensters. */
  function closeWindow() {
    sender.close()
    scopes.endScopeOf(sender)
  }
  const request = { path, hash, head, worktree, runs: ['run'] }
  function finish() {
    const box = { x: 0, y: 0, width: 20, height: 30 }
    const version = { id: 'check', version: 'v1' }
    const runs = createWorkflowRuns(jsonWorkflows(appData), root)
    const start = runs.start(
      {
        ...version,
        name: 'Prüfung',
        nodes: [
          { ...box, id: 's', kind: 'start' },
          { ...box, id: 'job', kind: 'service', settings: { completion: 'result' } },
          { ...box, id: 'e', kind: 'end' }
        ],
        flows: [
          { id: 'one', sourceId: 's', targetId: 'job' },
          { id: 'two', sourceId: 'job', targetId: 'e' }
        ],
        lanes: []
      },
      'run',
      {
        approved: { ...version, file: 'check.json', permissions: [] },
        review: { ...version, path, index: 0, head, hash }
      }
    )
    if ('reason' in start) throw Error(start.reason)
    const command = start.commands[0]!
    expect(
      runs.apply({ kind: 'complete', runId: 'run', revision: command.revision, invocationId: command.invocationId }, 1)
    ).not.toHaveProperty('reason')
  }
  return { request, finish, sender, route, details, info, files, parts, whole, closeWindow }
}
it('verlangt den echten aktuellen Lauf und erlaubt die Rücknahme nur in derselben Umgebung', async () => {
  const { route, request, finish, sender, files } = setup()
  const accept = () => route.call(workflow.quickAccept, request, sender)
  expect(await accept()).toEqual({ reason: 'confirm' })
  finish()
  expect(await route.call(workflow.quickAccept, { ...request, runs: ['fremd'] }, sender)).toEqual({ reason: 'confirm' })
  const saved = await accept()
  expect(saved).toMatchObject({ ticket: { status: 'resolved' } })
  if ('reason' in saved) return
  expect(await route.call(workflow.undoQuick, saved.token, fakePage(3))).toEqual({ reason: 'expired' })
  expect(await route.call(workflow.undoQuick, saved.token, sender)).toMatchObject({
    ticket: { status: 'ready-for-agent' }
  })
  expect(await files.readText(root, path)).toMatchObject({ text: template })
})
it('das Token der Operation gilt für die Rücknahme am Fenster, einmal (workflow-board/86)', async () => {
  const { route, request, finish, sender, files, whole } = setup()
  const { hash, ...shown } = request
  const input = { ticket: path, revision: hash, head: shown.head, worktree: shown.worktree, runs: shown.runs }
  const ask = () =>
    whole.operations.gate.answer({
      operation: 'board.quick-accept-ticket',
      caller: { kind: 'owner', environment: root, window: sender.id },
      input
    })
  expect(await ask()).toEqual({ reason: 'not-verified' })
  finish()
  const answer = await ask()
  if ('reason' in answer) throw Error(answer.reason)
  const { token, expiresAt, ...accepted } = answer.value as { token: string; expiresAt: number }
  expect(accepted).toMatchObject({ ticket: path, status: 'resolved' })
  expect(expiresAt).toBeGreaterThan(Date.now())
  expect(await route.call(workflow.undoQuick, token, sender)).toMatchObject({ ticket: { status: 'ready-for-agent' } })
  expect(await files.readText(root, path)).toMatchObject({ text: template })
  expect(await route.call(workflow.undoQuick, token, sender)).toEqual({ reason: 'expired' })
})
it('schließt das Fenster, das abnahm, nimmt ein anderes derselben Umgebung mit dem Token zurück (workflow-board/75)', async () => {
  const { route, request, finish, sender, files } = setup()
  finish()
  const saved = await route.call(workflow.quickAccept, request, sender)
  if ('reason' in saved) throw Error(saved.reason)
  sender.close()
  const second = fakePage(4)
  expect(await route.call(workflow.undoQuick, saved.token, second)).toMatchObject({
    ticket: { status: 'ready-for-agent' }
  })
  expect(await files.readText(root, path)).toMatchObject({ text: template })
  expect(await route.call(workflow.undoQuick, saved.token, second)).toEqual({ reason: 'expired' })
})

it('schließt das Fenster während der Prüfung oder zeigt es einen anderen Ordner, nimmt niemand ab (workflow-board/75)', async () => {
  for (const leave of ['schließen', 'wechseln']) {
    const { route, request, finish, sender, files, details, info, parts, closeWindow } = setup()
    finish()
    // Erst bei der letzten Lesung, unmittelbar vor dem Schreiben.
    details.mockResolvedValueOnce(info).mockImplementation(async () => {
      if (leave === 'schließen') closeWindow()
      else parts.registry.environmentOf = () => ({ path: other, name: 'Anders' })
      return info
    })
    expect(await route.call(workflow.quickAccept, request, sender), leave).toEqual({ reason: 'confirm' })
    expect(await files.readText(root, path)).toMatchObject({ text: template })
  }
})

it('verweigert den Wechsel der Fassung während der Freigabe und eine parallel gestartete Prüfung', async () => {
  const { route, request, finish, sender, files, details, info, parts } = setup()
  finish()
  details.mockResolvedValueOnce(info).mockResolvedValueOnce({ ...info, head: 'd'.repeat(40) })
  expect(await route.call(workflow.quickAccept, request, sender)).toEqual({ reason: 'confirm' })
  parts.reviewBusy = () => true
  expect(await route.call(workflow.quickAccept, request, sender)).toEqual({ reason: 'confirm' })
  expect(await files.readText(root, path)).toMatchObject({ text: template })
})

it('lässt ohne ursprünglichen Auftrag und bei ungeklärter Beanstandung den Dialog entscheiden', async () => {
  const { route, request, finish, sender, parts } = setup()
  finish()
  const accept = () => route.call(workflow.quickAccept, request, sender)
  const assignments = parts.board.state.assignments
  parts.board.state.assignments = undefined
  expect(await accept()).toEqual({ reason: 'confirm' })
  parts.board.state.assignments = assignments
  await route.call(
    workflow.changeReviewNotes,
    {
      path,
      change: {
        kind: 'create',
        note: { revision: head, kind: 'objection', text: 'Farbe prüfen', anchor: { kind: 'ticket' } }
      }
    },
    sender
  )
  expect(await accept()).toEqual({ reason: 'confirm' })
})

it.each(['review', 'critical'])('verweigert die Schnellabnahme ohne unabhängiges Urteil bei %s', async (depth) => {
  const { route, request, finish, sender } = setup(depth)
  finish()
  expect(await route.call(workflow.quickAccept, request, sender)).toEqual({ reason: 'confirm' })
})

it.each(['accept', 'return'] as const)(
  'übernimmt nur das aktuelle unabhängige Urteil als datierten Kommentar (%s)',
  async (verdict) => {
    const { route, request, parts, sender, files } = setup()
    const sessionId = sid('00000000-0000-4000-8000-000000000001')
    const revision = 'c'.repeat(64)
    const input = { path, hash: request.hash, sessionId, revision }
    const adopt = () => route.call(workflow.adoptReview, input, sender)
    expect(await adopt()).toMatchObject({ kind: 'refused' })
    parts.automaticReview!.read = async () => ({
      enabled: true,
      state: 'complete',
      head,
      report: {
        sessionId,
        revision,
        observations: ['Farbe'],
        unchecked: [],
        verdict: { date: '2026-12-15', verdict, reason: 'Blau' }
      }
    })
    expect(await route.call(workflow.adoptReview, { ...input, revision: 'alt' }, sender)).toMatchObject({
      kind: 'refused'
    })
    expect(await files.readText(root, path)).toMatchObject({ text: template })
    expect(await adopt()).toMatchObject({ kind: 'saved', ticket: { status: 'ready-for-agent', stage: 'verify' } })
    const expected = verdict === 'accept' ? 'abnehmen' : 'zurückgeben'
    expect(await files.readText(root, path)).toMatchObject({
      text: template + '\n## Comments\n\n- 2026-12-15, Review: ' + expected + ' — Blau\n'
    })
    expect(await adopt()).toMatchObject({ kind: 'changed' })
  }
)

it('übersieht Minimaps eigene Prüfartefakte im Worktree, aber keinen offenen Code', async () => {
  const { route, request, finish, sender, details, info } = setup()
  finish()
  const open = (file: string, change: 'modified' | 'untracked') =>
    ({ path: file, from: null, change, staging: 'unstaged' }) as const
  const artifacts = [
    open(path, 'modified'),
    open('.scratch/alpha/issues/assets/', 'untracked'),
    open('.scratch/alpha/issues/03-review-bug.md', 'untracked')
  ]
  details.mockResolvedValue({ ...info, uncommitted: [...artifacts, open('src/a.ts', 'modified')] })
  expect(await route.call(workflow.quickAccept, request, sender)).toEqual({ reason: 'confirm' })
  details.mockResolvedValue({ ...info, uncommitted: artifacts })
  expect(await route.call(workflow.quickAccept, request, sender)).toMatchObject({ ticket: { status: 'resolved' } })
})

it('gibt die Schnellabnahme ohne Anbieter der Gespräche nicht frei (erweiterungen/27)', async () => {
  const { route, request, finish, sender, parts } = setup()
  finish()
  parts.reviewThreads = () => undefined
  expect(await route.call(workflow.quickAccept, request, sender)).toEqual({ reason: 'confirm' })
  parts.reviewThreads = () => fakeReviewThreads({ root, id: uid(1) })
  expect(await route.call(workflow.quickAccept, request, sender)).toMatchObject({ ticket: { status: 'resolved' } })
})

it('wirft der Anbieter beim Lesen des Chats, bleibt die Schnellabnahme beim Dialog (erweiterungen/27)', async () => {
  const { route, request, finish, sender, parts } = setup()
  finish()
  const link = { threadId: uid(3), chatId: uid(900) }
  const threads = fakeReviewThreads({ root, id: uid(1), links: [{ path, link }] })
  parts.reviewThreads = () => ({ ...threads, messages: () => Promise.reject(new Error('weg')) })
  expect(await route.call(workflow.quickAccept, request, sender)).toEqual({ reason: 'confirm' })
})
