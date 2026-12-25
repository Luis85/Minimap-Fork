/**
 * Der Dienst der Tickets ohne Fenster an einem Verweis auf den Ordner (workflow-board/67). Eigene Datei, weil es unter
 * Windows ohne Rechte keine Verweise gibt; alles andere steht in `workflow.board-tickets.test.ts`.
 */
import { mkdir, mkdtemp, readdir, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { createBoardTickets } from '@src/main/workflow'
import { absolutePath } from '@src/shared/brands'
import { boardParts } from '@tests/fakes/agent-board'
import { fakePage } from '@tests/fakes/connection'

let temp: string
beforeEach(async () => {
  temp = await realpath(await mkdtemp(join(tmpdir(), 'minimap-board-verweis-')))
})
afterEach(() => rm(temp, { recursive: true, force: true }))

it.skipIf(process.platform === 'win32')('schreibt nichts über einen Verweis auf den Ordner', async () => {
  const folder = absolutePath(join(temp, 'a'))
  const issues = join(folder, '.scratch', 'karten', 'issues')
  await mkdir(issues, { recursive: true })
  await writeFile(join(issues, '01-eins.md'), '# 01: Eins\n\n**Status:** ready-for-agent\n')
  const link = absolutePath(join(temp, 'verweis'))
  await symlink(folder, link)
  const service = createBoardTickets(
    boardParts(environmentFiles, [{ page: fakePage(1), environment: { path: folder, name: '' } }])
  )
  const input = { feature: 'karten', title: 'Zwei', type: 'task', description: '' }
  // Der Datei-Port nimmt eine Umgebung nur unter ihrem aufgelösten Pfad an; eine zweite Nummer entsteht so nicht.
  expect(await service.create(link, input)).toEqual({ kind: 'invalid', reason: 'root' })
  expect(await readdir(issues)).toEqual(['01-eins.md'])
})
