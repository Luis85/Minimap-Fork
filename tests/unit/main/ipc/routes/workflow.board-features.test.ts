/**
 * Features schreiben auf echten Ordnern (workflow-board/80): Bricht der Aufrufer mitten im Einstellen ab, ist das ganze
 * Feature eingestellt und keine Datei halb; die Fassung eines Tickets in einem Worktree ändert sich dort.
 */
import { mkdir, mkdtemp, readdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import type { ViewWithChanges } from '@src/shared/workflow/worktree-tickets'
import { boardParts, boardServicesOver, servicesOf } from '@tests/fakes/agent-board'
import { codex } from '@tests/support/agent-api-example'
import { gateOfBoard } from '@tests/support/window-operations'

const SPEC = '.scratch/alpha/spec.md'
const [FIRST, SECOND] = ['.scratch/alpha/issues/01-a.md', '.scratch/alpha/issues/02-b.md'] as const
const ticket = (number: string) => `# ${number}: T\n\n**Status:** ready-for-agent\n`

let temp: string
let environment: AbsolutePath
beforeEach(async () => {
  temp = await realpath(await mkdtemp(join(tmpdir(), 'minimap-board-features-')))
  environment = absolutePath(join(temp, 'projekt'))
  await put(environment, SPEC, '# Alpha\n')
  await put(environment, FIRST, ticket('01'))
  await put(environment, SECOND, ticket('02'))
})
afterEach(() => rm(temp, { recursive: true, force: true }))

async function put(folder: string, path: string, content: string): Promise<void> {
  await mkdir(dirname(join(folder, path)), { recursive: true })
  await writeFile(join(folder, path), content)
}
const contentOf = (path: string, folder: string = environment) => readFile(join(folder, path), 'utf8')
const sunset = { operation: 'board.sunset-feature', input: { feature: 'alpha', reason: 'Ersetzt' } }

it('bricht der Aufrufer nach dem ersten Ticket ab, ist das Feature ganz eingestellt und nichts liegt daneben', async () => {
  const gone = new AbortController()
  const files: EnvironmentFiles = {
    ...environmentFiles,
    update: (async (...given: Parameters<EnvironmentFiles['update']>) => {
      const result = await environmentFiles.update(...given)
      gone.abort()
      return result
    }) as EnvironmentFiles['update']
  }
  const caller = { ...codex, environment }
  await gateOfBoard(servicesOf(boardServicesOver(boardParts(files)))).answer({
    ...{ ...sunset, caller, signal: gone.signal }
  })
  expect(gone.signal.aborted).toBe(true)
  for (const path of [FIRST, SECOND]) expect(await contentOf(path)).toContain('wontfix')
  expect(await contentOf(SPEC)).toContain('sunset')
  expect(await readdir(join(environment, '.scratch/alpha'))).toEqual(['issues', 'spec.md'])
  expect(await readdir(join(environment, '.scratch/alpha/issues'))).toEqual(['01-a.md', '02-b.md'])
})

it('steht ein Ticket in einem Worktree, wird es dort wontfix, und die Antwort kennt die Worktrees', async () => {
  const worktree = join(temp, 'worktree')
  await put(worktree, FIRST, ticket('01').replace('T', 'Dort'))
  const view: ViewWithChanges = {
    ...{ path: worktree, owner: { kind: 'feature', feature: 'alpha' } },
    ...{ branch: null, base: null, state: null, since: 0, changed: [FIRST] }
  }
  const services = servicesOf(boardServicesOver(boardParts(environmentFiles, [], [view])))
  const answer = await gateOfBoard(services).answer({ ...sunset, caller: { ...codex, environment } })
  expect(answer).toMatchObject({ ok: true, value: { tickets: 2, worktreesKnown: true } })
  expect(await contentOf(FIRST, worktree)).toContain('wontfix')
  expect(await contentOf(FIRST)).toBe(ticket('01'))
})
