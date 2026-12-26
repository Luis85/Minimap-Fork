/**
 * Der Import von Anforderungen im ganzen Zusammenbau ohne Fenster (workflow-board/76): Der Kern aus `minimap serve`
 * öffnet den Ordner, der Auflöser baut den Dienst, und der endet mit dem Kern.
 */
import { platform } from '@src/main/adapters/platform'
import { mkdtempSync, readdirSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished, vi } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { serveCore } from '@src/main/app/serve-core'
import type * as EnvironmentModule from '@src/main/environment'
import type { EnvironmentServices } from '@src/main/ports/environment-services'
import { absolutePath } from '@src/shared/brands'
import { memoryAgentDoor } from '@tests/fakes/agent-door'
import { memoryClientTokenFile } from '@tests/fakes/client-tokens'
import { memoryImportPlanner } from '@tests/fakes/import-planner'
import { memoryMarkdownSource } from '@tests/fakes/markdown-source'
import { fakeShell, parts, useComposeFolder } from './compose-fakes'

const built = vi.hoisted((): { services?: EnvironmentServices } => ({}))
vi.mock('@src/main/environment', async (original) => {
  const real = await original<typeof EnvironmentModule>()
  const createEnvironmentServices: typeof real.createEnvironmentServices = (given) => {
    const services = real.createEnvironmentServices(given)
    built.services = services as unknown as EnvironmentServices
    return services
  }
  return { ...real, createEnvironmentServices }
})

useComposeFolder()

it('ohne Fenster öffnet, zeigt und schreibt der Dienst; mit dem Kern endet, was er hält', async () => {
  const folder = absolutePath(realpathSync.native(mkdtempSync(join(tmpdir(), 'minimap-import-'))))
  onTestFinished(() => rmSync(folder, { recursive: true, force: true }))
  const importPlanner = memoryImportPlanner()
  const given = {
    ...parts(platform.id),
    files: environmentFiles,
    agentDoorHost: () => memoryAgentDoor().host,
    clientTokenFile: () => memoryClientTokenFile(),
    workflowPorts: {
      importPlanner,
      markdownSource: memoryMarkdownSource({ '/quelle/A.md': '---\ntype: Feature\n---\n' })
    }
  }
  const said: string[] = []
  const channel = { onLine: () => {}, onEnd: () => {}, onSignal: () => {}, say: (line: string) => void said.push(line) }
  const app = serveCore(given, fakeShell().shell, channel, [folder])
  onTestFinished(() => app.dispose())
  await vi.waitFor(() => expect(said.join('')).toContain('ready'))

  const services = built.services
  if (!services) throw new Error('Der Zusammenbau hat keinen Auflöser gebaut.')
  const target = { caller: { kind: 'owner' } as const, environment: folder }
  const ref = { holder: 'skript', source: '/quelle' }
  const opened = await services.use('requirementsImport', target, (imports) => imports.open(ref))
  if ('reason' in opened) throw new Error(opened.reason)
  // Die Umgebung ist ohne Fenster offen: Die Quelle überdauert den Aufruf.
  expect(importPlanner.opened).toBe(1)
  const done: number[] = []
  const ran = await services.use('requirementsImport', target, (imports) => {
    imports.watch((progress) => done.push(progress.done))
    return imports.run(ref, opened.mapping)
  })
  expect(ran).toMatchObject({ result: { failed: [] }, root: '.scratch' })
  expect(done).toEqual([1])
  expect(readdirSync(join(folder, '.scratch'))).toHaveLength(1)
  expect(importPlanner.opened).toBe(0)

  await services.use('requirementsImport', target, (imports) => imports.open(ref))
  expect(importPlanner.opened).toBe(1)
  app.dispose()
  expect(importPlanner.opened).toBe(0)
})
