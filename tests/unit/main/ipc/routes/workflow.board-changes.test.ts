/**
 * Tickets ändern auf echten Ordnern (workflow-board/72): Gilt die Fassung aus einem Worktree, schreibt die Operation wie
 * das Fenster in dessen Datei; bricht der Aufrufer ab, ist die Datei ganz alt oder ganz neu.
 */
import { mkdir, mkdtemp, readdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { sha256OfText } from '@src/main/adapters/node-hash'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { absolutePath, entryPath, type AbsolutePath } from '@src/shared/brands'
import { workflow } from '@src/shared/contract/workflow'
import type { ViewWithChanges } from '@src/shared/workflow/worktree-tickets'
import { boardParts, servicesOf, boardServicesOver } from '@tests/fakes/agent-board'
import { codex } from '@tests/support/agent-api-example'
import { boardGate } from '@tests/support/board-gate'
import { gateOfBoard } from '@tests/support/window-operations'

const TICKET = entryPath('.scratch/terminal/issues/01-a.md')
const text = (title: string) =>
  `# 01: ${title}\n\n**Status:** ready-for-agent\n\n## Abnahmekriterien\n\n- [ ] a\n- [ ] b\n`

let temp: string
let environment: AbsolutePath
beforeEach(async () => {
  temp = await realpath(await mkdtemp(join(tmpdir(), 'minimap-board-aendern-')))
  environment = absolutePath(join(temp, 'projekt'))
})
afterEach(() => rm(temp, { recursive: true, force: true }))

async function put(folder: string, content: string): Promise<void> {
  await mkdir(dirname(join(folder, TICKET)), { recursive: true })
  await writeFile(join(folder, TICKET), content)
}
const contentOf = (folder: string) => readFile(join(folder, TICKET), 'utf8')

it('die Fassung eines Worktrees ändern Fenster und Operation dort, der Hauptordner bleibt', async () => {
  const worktree = join(temp, 'worktree')
  await put(environment, text('Haupt'))
  await put(worktree, text('Dort'))
  const view: ViewWithChanges = {
    ...{ path: worktree, owner: { kind: 'feature', feature: 'terminal' } },
    ...{ branch: null, base: null, state: null, since: 0, changed: [TICKET] }
  }
  const { route, page, revisionOf } = boardGate(environment, { files: environmentFiles, worktrees: [view] })
  const hash = await revisionOf(TICKET)
  expect(hash).toBe(sha256OfText(text('Dort')))
  const change = { kind: 'criterion', index: 0, label: 'a', checked: true } as const
  expect(await route.call(workflow.update, { path: TICKET, hash, change }, page)).toMatchObject({
    ...{ kind: 'saved', ticket: { title: 'Dort', worktree } }
  })
  const services = servicesOf(boardServicesOver(boardParts(environmentFiles, [], [view])))
  const answer = await gateOfBoard(services).answer({
    ...{ operation: 'board.check-criterion', caller: { ...codex, environment } },
    input: { ticket: TICKET, revision: await revisionOf(TICKET), index: 1, label: 'b', checked: true }
  })
  expect(answer).toMatchObject({ ok: true, value: { worktreesKnown: true } })
  expect(await contentOf(worktree)).toBe(text('Dort').replaceAll('[ ]', '[x]'))
  expect(await contentOf(environment)).toBe(text('Haupt'))
})

it('bricht der Aufrufer mitten im Schreiben ab, steht die Änderung ganz in der Datei und nichts daneben', async () => {
  await put(environment, text('A'))
  const gone = new AbortController()
  const files: EnvironmentFiles = {
    ...environmentFiles,
    update: (at, entry, change, options) =>
      environmentFiles.update(
        ...([at, entry] as const),
        async (...given) => {
          const next = await change(...given)
          gone.abort()
          return next
        },
        options as { expect?: { version: string } }
      )
  }
  const services = servicesOf(boardServicesOver(boardParts(files)))
  await gateOfBoard(services).answer({
    ...{ operation: 'board.add-criterion', caller: { ...codex, environment }, signal: gone.signal },
    input: { ticket: TICKET, revision: sha256OfText(text('A')), label: 'c' }
  })
  expect(gone.signal.aborted).toBe(true)
  expect(await contentOf(environment)).toBe(`${text('A')}- [ ] c\n`)
  expect(await readdir(dirname(join(environment, TICKET)))).toEqual(['01-a.md'])
})
