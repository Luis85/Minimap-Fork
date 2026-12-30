/** Aufträge ohne Fensterbedarf in einer Umgebung ohne Fenster, mit den Ausführern des Zusammenbaus (workflow-board/78). */
import { listedWorktrees } from '@tests/fakes/worktree-files'
import { expect, it, vi } from 'vitest'
import { withWorkflowActors } from '@src/main/app/workflow-actors'
import { gitWorkflow } from '@src/main/git'
import type { RouteDependencies } from '@src/main/ipc/routes/all'
import type { WorkflowNode } from '@src/shared/workflows/model'
import { fakeGitCli, gitOutput } from '@tests/fakes/git-cli'
import { fakeWorkflowHttp } from '@tests/fakes/workflow-http'
import { ok, root, runsWorld, service, workflow } from '../workflow/runs/runs-harness'

it('Befehl, externer Aufruf und Git-Schritt laufen mit den Ausführern der App ohne Fenster zu Ende', async () => {
  const step = (id: string, action: Record<string, unknown>): WorkflowNode => ({
    ...service(id),
    settings: { rights: 'full', action, completion: 'result', isolation: 'workspace' }
  })
  const target = 'https://service.example/hooks/review'
  const steps = [
    step('befehl', { kind: 'command', target: 'build' }),
    step('aufruf', { kind: 'http', mode: 'request', target, method: 'POST', body: '{}', timeoutMs: 1000 }),
    step('git', { kind: 'git', target: 'compare:main' })
  ]
  const hash = 'a'.repeat(40)
  const cli = fakeGitCli({
    head: gitOutput(hash),
    currentBranch: gitOutput('demo'),
    workflowTip: gitOutput(hash),
    workflowIndex: gitOutput('index'),
    workflowSafe: gitOutput('', 1),
    changedFiles: gitOutput(''),
    listWorktrees: gitOutput(`worktree ${root}\nHEAD ${hash}\nbranch refs/heads/demo\n\n`)
  })
  const run = vi.fn(async () => ({ exitCode: 0 }))
  const http = fakeWorkflowHttp()
  const world = await runsWorld(workflow(steps), {}, (files) => ({
    get workflowActors() {
      const parts = {
        files,
        opener: { openEnvironments: () => [root] },
        registry: { environmentPages: () => [], environmentOf: () => null },
        nativeSessions: { claimWriter: async () => ({ value: { dispose: () => {} } }) },
        ...{ sessions: {}, policy: { allows: () => true }, system: { dialog: {} }, scopes: {} },
        worktrees: { viewsOf: () => [] },
        providers: { targets: () => [], resolve: () => undefined },
        preferences: { get: () => ({ reason: 'storage' }) },
        platform: { id: 'linux' },
        workflows: { workspaces: { read: () => ({ value: undefined }), change: () => 'saved' } },
        claudeReady: {},
        git: {
          workflow: gitWorkflow(cli, listedWorktrees()),
          checkout: {
            status: async () => ({ value: { changes: 0, conflicts: 0, operation: null, ahead: 0, behind: 0 } })
          }
        }
      } as unknown as RouteDependencies
      const gitFiles = { realPath: async (path: string) => path }
      return withWorkflowActors(parts, { run }, gitFiles as never, http.port).workflowActors
    }
  }))
  await world.begin()
  await vi.waitFor(() => expect(world.last()?.state.pending[0]?.questionId).toBeDefined())
  expect(run).toHaveBeenCalledOnce()
  const { sequence, state } = world.last()!
  const { invocationId, questionId = '' } = state.pending[0]!
  const { runId } = world.runs()[0]!
  const answer = { kind: 'answer', runId, sequence, invocationId, questionId, answer: 'confirm' } as const
  // Die Freigabe gibt nur der Mensch (E317).
  ok(await world.app.ask(root, (runs) => runs.control(answer), { kind: 'owner' }))
  await vi.waitFor(() => expect(world.last()?.state.status).toBe('completed'))
  expect(http.requests).toMatchObject([{ target }])
  expect(world.last()?.state.completed).toEqual(expect.arrayContaining(['befehl', 'aufruf', 'git']))
})
