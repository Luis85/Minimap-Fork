/**
 * Mehrere Fenster und ihr Ende bei „Anforderungen importieren“ (workflow-board/76): Die Quelle hält der Dienst der
 * Umgebung, die Route sagt ihm, wann ein Fenster sie loslässt.
 */
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { routeWorkflowImport } from '@src/main/ipc/routes/workflow-import'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import type { AbsolutePath } from '@src/shared/brands'
import { workflowImport } from '@src/shared/contract/workflow-import'
import { fakePage, type FakePage } from '@tests/fakes/connection'
import { memoryImportPlanner } from '@tests/fakes/import-planner'
import { memoryMarkdownSource } from '@tests/fakes/markdown-source'
import { importParts, servicesWithImport } from '@tests/fakes/requirements-import'
import { windowOperations } from '@tests/support/window-operations'
import { routeHarness } from '@tests/support/route-harness'
import { environment, useWorkflowEnvironment } from '../../workflow/workflow.testutil'

useWorkflowEnvironment()

const FEATURE = '---\ntype: Feature\n---\n'

function setup() {
  let reading = Promise.resolve()
  const reads = vi.fn()
  let chosen = '/a'
  const source = memoryMarkdownSource({ '/a/Suche.md': FEATURE, '/b/Ausleihe.md': FEATURE })
  const planner = memoryImportPlanner()
  const parts = importParts(environmentFiles, {
    importPlanner: planner,
    markdownSource: {
      ...source,
      readMarkdown: (...args) => {
        reads()
        return reading.then(() => source.readMarkdown(...args))
      }
    }
  })
  const other = join(environment, 'anders') as AbsolutePath
  const shown = new Map<string, AbsolutePath>()
  const scopes = createConnectionScopes(() => {})
  const services = servicesWithImport(parts, () => [environment, other])
  const registry = {
    environmentOf: ({ id }: { id: string }) => ({ path: shown.get(id) ?? environment, name: 'env' })
  }
  const route = routeHarness((router) =>
    routeWorkflowImport(router, {
      ...{ services, registry, operations: windowOperations(services, registry, scopes.scopeOf) },
      log: { error: () => {}, warn: () => {}, info: () => {}, debug: () => {} },
      scopes,
      system: { dialog: { chooseFolder: async () => chosen } }
    })
  )
  const choose = async (page: FakePage) => {
    const answer = await route.call(workflowImport.choose, undefined, page)
    if ('reason' in answer) throw new Error(answer.reason)
    return answer
  }
  return {
    ...{ route, planner, scopes, choose, other },
    /** Der Dienst liest gerade. */
    begun: () => vi.waitFor(() => expect(reads).toHaveBeenCalled()),
    pick: (path: string) => void (chosen = path),
    move: (page: FakePage, to: AbsolutePath) => void shown.set(page.id, to),
    slow() {
      let go = (): void => undefined
      reading = new Promise<void>((resolve) => (go = resolve))
      return () => go()
    },
    close(page: FakePage) {
      page.close()
      scopes.endScopeOf(page)
    }
  }
}

it('schließt ein Fenster, ist seine Quelle frei, die des anderen bleibt', async () => {
  const { route, planner, choose, close } = setup()
  const [one, two] = [fakePage(1), fakePage(2)]
  await choose(one)
  const { token, mapping } = await choose(two)
  expect(planner.opened).toBe(2)
  close(one)
  expect(planner.opened).toBe(1)
  expect(await route.call(workflowImport.preview, { token, mapping }, two)).toMatchObject({ features: 1 })
  close(two)
  expect(planner.opened).toBe(0)
})

it('schließt es, während der Dienst noch liest, bleibt nichts zurück', async () => {
  const { route, planner, choose, close, slow, begun } = setup()
  const [page, before] = [fakePage(1), fakePage(2)]
  const go = slow()
  const choosing = route.call(workflowImport.choose, undefined, page)
  await begun()
  close(page)
  go()
  await choosing
  expect(planner).toMatchObject({ opened: 0, released: 1 })
  // Für ein Fenster, das schon beim Dialog weg war, wird gar nicht erst gelesen.
  before.close()
  await expect(choose(before)).rejects.toThrow()
  expect(planner).toMatchObject({ opened: 0, released: 1 })
})

it('wählt es nach einem Wechsel des Ordners neu, gibt es die Quelle der ersten Umgebung frei', async () => {
  const { planner, choose, move, other, close } = setup()
  const page = fakePage(1)
  await choose(page)
  move(page, other)
  await choose(page)
  expect(planner).toMatchObject({ opened: 1, released: 1 })
  close(page)
  expect(planner.opened).toBe(0)
})

it('liest es nach dem Import noch einmal, gibt das Schließen auch das frei; das Token gilt weiter', async () => {
  const { route, planner, choose, close } = setup()
  const page = fakePage(1)
  const { token, mapping } = await choose(page)
  await route.call(workflowImport.run, { token, mapping }, page)
  expect(planner.opened).toBe(0)
  expect(await route.call(workflowImport.preview, { token, mapping }, page)).not.toHaveProperty('reason')
  expect(planner.opened).toBe(1)
  close(page)
  expect(planner.opened).toBe(0)
})

it('den Fortschritt bekommt nur das Fenster, dessen Token lief', async () => {
  const { route, choose, pick } = setup()
  const [one, two] = [fakePage(1), fakePage(2)]
  const { token, mapping } = await choose(one)
  pick('/b')
  const second = await choose(two)
  const answers = await Promise.all([
    route.call(workflowImport.run, { token, mapping }, one),
    route.call(workflowImport.run, { token: second.token, mapping }, two)
  ])
  expect(answers[1]).toEqual({ reason: 'busy' })
  expect(one.send).toHaveBeenCalledWith(workflowImport.progress.channel, { token, done: 1, total: 1 })
  expect(two.send).not.toHaveBeenCalled()
})
