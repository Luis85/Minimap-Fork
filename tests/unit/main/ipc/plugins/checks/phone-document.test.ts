/** Ein Dokument am Handy lesen und annehmen (checks/24), mit den echten Läufen: ein Tipp gibt frei, startet und urteilt. */
import { expect, it } from 'vitest'
import { checkDeviceHandlers } from '@src/main/agent-api/devices/check-handlers'
import { decideDocument } from '@src/main/agent-api/devices/decide-document'
import { askWorkflows } from '@src/main/ipc/plugins/checks/ask-workflows'
import { checkDocument } from '@src/main/ipc/plugins/checks/document'
import { checkOverview } from '@src/main/ipc/plugins/checks/overview'
import { createInteractiveExecutor } from '@src/main/workflows'
import { settled, shortVersion, type Measurement, type RunOrigin } from '@src/shared/checks/measurements'
import type { CheckDocument } from '@src/shared/pr-checks'
import type { RemoteCheck } from '@src/shared/remote/checks'
import { memoryFiles } from '@tests/fakes/memory-files'
import { root } from '../../../workflow/runs/runs-harness'
import { agent, TREE, world } from '../../../checks/check-world'

const PROJECT = '72735b70-acda-4680-820c-de02ba3f46b4'
const PULL = '0b0e7c0e-6a35-4c55-9c0a-5f0f8f5b8a11'
const [OLD, NEW] = ['a'.repeat(40), 'b'.repeat(40)]
const TEXT = '---\nkind: definition-of-done\n---\n\n# Fertig\n\n- Tests sind grün.\n'

async function phone() {
  const own = '.minimap/pull-requests/pr-csv/checks/export.yaml'
  const tree = memoryFiles({ [own]: 'title: Export\ndocument: export.md\n', 'export.md': 'Im Ordner schon anders\n' })
  const all = await world(tree, 'pr-csv')
  await all.write('FERTIG.md', TEXT)
  await all.write('.minimap/checks/fertig.yaml', 'title: Fertig\ndocument: FERTIG.md\nrequired: true\n')
  const asks = createInteractiveExecutor({} as never)
  all.execute.mockImplementation((input) => asks.execute(input))
  const origins: RunOrigin[] = []
  const committed: Record<string, string> = {
    [`${OLD} FERTIG.md`]: TEXT,
    [`${NEW} FERTIG.md`]: TEXT,
    [`${OLD} export.md`]: '# Export\n',
    [`${NEW} export.md`]: 'x'.repeat(200_001)
  }
  /** Was die Erweiterung von beendeten Läufen behält. */
  const ended = (): Measurement[] =>
    all.runs().flatMap((run): Measurement[] => {
      const { status, values } = run.checkpoints.at(-1)!.state as unknown as {
        status: string
        values: Record<string, unknown>
      }
      const check = run.definition.id.replace('checks:', '')
      const passed = values['confirm.passed']
      if (status !== 'completed' || typeof passed !== 'boolean') return []
      const { runId, worktree } = run
      return [
        {
          ...{ run: runId, check, startedAt: run.checkpoints[0]!.at, durationMs: 0, waitedMs: 0 },
          ...{ state: passed ? 'passed' : 'failed', version: shortVersion(run.definition.version!), manual: true },
          ...(worktree && { worktree })
        }
      ]
    })
  const places = {
    files: { ...tree, list: all.files.list, readText: all.files.readText, kind: all.files.kind } as never,
    pulls: {
      named: async (_files: unknown, folder: string, id: string) =>
        folder === TREE && id === 'pr-csv' ? { id, open: true, branch: 'csv', base: 'main' } : undefined
    },
    foldersOf: () => [root, TREE],
    measurements: { read: async () => ({ runs: settled(ended(), origins), origins }) }
  }
  const at = <T extends { pull?: string | undefined }>(input: T) => ({
    ...places,
    files: input.pull === undefined ? all.files : tree
  })
  const asking = () => askWorkflows((operation, input) => all.gate.answer({ operation, caller: agent, input }) as never)
  const provider = {
    overview: (input: { environment: typeof root; pull?: string }) =>
      checkOverview({ ...at(input), asking })(input as never),
    document: (input: { environment: typeof root; name: string; commit: string; pull?: string }) =>
      checkDocument({
        ...at(input),
        git: {
          textAt: async (_root: string, commit: string, path: string) => {
            const value = committed[`${commit} ${path}`]
            return value === undefined ? { reason: 'failed' } : { value }
          }
        } as never
      })(input as never),
    began: async ({ run, commit }: { run: string; commit: string }) => {
      origins.push({ run, commit })
      return { value: null }
    }
  }
  const handlers = checkDeviceHandlers({ services: all.app.services as never, projectChecks: () => provider as never })
  const recordOf = async (_project: string, id: string) => (id === PULL ? 'pr-csv' : undefined)
  const call = async (operation: keyof typeof handlers, input: object, kind: 'device' | 'client' = 'device') => {
    const answer = await handlers[operation].run({
      caller: kind === 'device' ? { kind, id: 'A' } : agent,
      ...{ scope: { environment: root }, input: { project: PROJECT, ...input }, signal: new AbortController().signal },
      device: { recheck: () => undefined, current: () => true, targets: { pulls: { recordOf } } }
    } as never)
    return ('value' in answer ? answer.value : answer) as Record<string, unknown>
  }
  const read = async (commit = OLD, more: object = {}) =>
    (await call('remote.check-document', { name: 'fertig', commit, ...more })) as unknown as CheckDocument
  const decide = async (passed: boolean, commit = OLD, more: object = {}, kind?: 'client') => {
    const { version } = await read(commit, more)
    const order = { name: 'fertig', version, order: 'decide', decision: { commit, passed }, ...more }
    return call('remote.order-check', order, kind)
  }
  const rows = async () => (await call('remote.checks', {}))['checks'] as RemoteCheck[]
  return { ...all, call, read, decide, rows, origins }
}

it('zeigt das Dokument aus dem Commit, ohne seinen Kopf; annehmen gilt genau diesem Commit', async () => {
  const { read, decide, runs, origins } = await phone()
  expect(await read()).toEqual({
    ...{ title: 'Fertig', path: 'FERTIG.md', version: expect.any(String) },
    text: expect.stringMatching(/^\s*# Fertig\n\n- Tests sind grün\.\n$/)
  })
  // Ohne Freigabe und ohne Start vorher: ein Tipp genügt, und gleich danach steht das Ergebnis da.
  expect(await decide(true)).toEqual({})
  expect(origins).toEqual([{ run: runs().at(-1)!.runId, commit: OLD }])
  expect(await read()).toMatchObject({ decided: { passed: true } })
  expect(await read(NEW)).not.toHaveProperty('decided')
})

it('lässt sich neu entscheiden; das jüngste Urteil gilt', async () => {
  const { read, decide, runs } = await phone()
  await decide(true)
  expect(await decide(false)).toEqual({})
  expect(runs().filter(({ definition }) => definition.id === 'checks:fertig')).toHaveLength(2)
  expect(await read()).toMatchObject({ decided: { passed: false } })
})

it('ein Dokument, das nur zu einem Pull Request gehört, kommt aus dem Commit und nicht aus dem Ordner', async () => {
  const { read, decide } = await phone()
  const own = { name: 'export', pull: PULL }
  expect(await read(OLD, own)).toMatchObject({ title: 'Export', text: '# Export\n' })
  expect(await decide(true, OLD, own)).toEqual({})
  expect(await read(OLD, own)).toMatchObject({ decided: { passed: true } })
})

it('sagt, warum es nichts zu lesen gibt', async () => {
  const { read } = await phone()
  expect(await read('c'.repeat(40))).toEqual({ reason: 'missing' })
  expect(await read(NEW, { name: 'export', pull: PULL })).toEqual({ reason: 'large' })
  expect(await read(OLD, { name: 'lint' })).toEqual({ reason: 'gone' })
  expect(await read(OLD, { name: 'export', pull: PROJECT })).toEqual({ reason: 'gone' })
})

it('kein Agent nimmt es an, und eine andere Fassung gilt nicht', async () => {
  const { read, decide, call, runs } = await phone()
  expect(await decide(true, OLD, {}, 'client')).toHaveProperty('reason')
  expect(await read()).not.toHaveProperty('decided')
  const before = runs().length
  const order = { name: 'fertig', version: 'alt', order: 'decide', decision: { commit: OLD, passed: true } }
  expect(await call('remote.order-check', order)).toEqual({ reason: 'changed' })
  expect(runs()).toHaveLength(before)
})

it('unter den Checks des Projekts fehlt ihm nichts: keine Freigabe, kein offener Lauf', async () => {
  const { rows } = await phone()
  expect((await rows()).find(({ name }) => name === 'fertig')).toMatchObject({
    ...{ document: 'FERTIG.md', approval: 'granted', asks: [], automatic: 'off' }
  })
})

it('kommt der Lauf nie bei seinem Menschen an, endet das Warten mit einem Grund', async () => {
  const workflow = { id: 'checks:fertig', version: '1', file: 'x' }
  const runs = {
    requests: { look: async () => ({ reason: 'granted' }) },
    start: async () => ({ runId: 'r' }),
    judge: async () => ({ reason: 'stale' })
  }
  const steps = { began: async () => {}, counted: async () => true }
  const decision = { workflow, passed: true, evidence: '-' }
  expect(await decideDocument(runs as never, decision, steps, 60)).toEqual({ reason: 'stale' })
  const blocked = { ...runs, requests: { look: async () => ({ reason: 'changed' }) } }
  expect(await decideDocument(blocked as never, decision, steps)).toEqual({ reason: 'changed' })
})
