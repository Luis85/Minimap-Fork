/**
 * Der Dienst der Tickets ohne Fenster an Verweisen und an Namen, die Windows nicht kennt (workflow-board/67). Eigene
 * Datei, weil es beides unter Windows nicht gibt (Verweise nicht ohne Rechte); alles andere steht in
 * `workflow.board-tickets.test.ts`.
 */
import { mkdir, mkdtemp, readdir, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { createBoardTickets } from '@src/main/workflow'
import { absolutePath } from '@src/shared/brands'
import { boardGate } from '@tests/support/board-gate'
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

it.skipIf(process.platform === 'win32').each([
  ['ein Feature-Ordner', 'zwei', 'eins'],
  ['nur sein issues/', 'zwei/issues', '../eins/issues']
])('%s ist ein Verweis auf einen anderen: Jede Nummer gibt es einmal, auch zugleich (M2-8)', async (_, link, to) => {
  const folder = absolutePath(join(temp, 'a'))
  const issues = join(folder, '.scratch', 'eins', 'issues')
  await mkdir(issues, { recursive: true })
  if (link.includes('/')) await mkdir(join(folder, '.scratch', 'zwei'))
  await symlink(to, join(folder, '.scratch', link))
  const service = createBoardTickets(boardParts(environmentFiles, []))
  const titles = Array.from({ length: 12 }, (_one, at) => `Ticket ${at}`)
  const made = await Promise.all(
    titles.map((title, at) =>
      service.create(folder, { feature: at % 2 ? 'eins' : 'zwei', title, type: 'task', description: '' })
    )
  )
  expect(made.map(({ kind }) => kind)).toEqual(titles.map(() => 'created'))
  const numbers = (await readdir(issues)).map((name) => Number(name.slice(0, 2))).toSorted((a, b) => a - b)
  expect(numbers).toEqual(titles.map((_one, at) => at + 1))
})

it
  .skipIf(process.platform === 'win32')
  .each([
    '.scratch/karten/issues/05-was?.md',
    '.scratch/karten/issues/05-a: b.md',
    '.scratch/was?/issues/05-a.md',
    '.scratch/punkt./issues/05-a.md'
  ])('%s steht auf dem Board und lässt sich verschieben (M2-8)', async (path) => {
  const folder = absolutePath(join(temp, 'a'))
  await mkdir(join(folder, path, '..'), { recursive: true })
  await writeFile(join(folder, path), '# 05: Was\n\n**Status:** ready-for-agent\n')
  const { ask, move, show } = boardGate(folder, { files: environmentFiles })
  expect((await show()).tickets.map(({ ticket }) => ticket)).toEqual([path])
  expect(await move(path, { column: 'build' })).toMatchObject({ ok: true, value: { ticket: path, column: 'build' } })
  expect(await move(path, { status: 'needs-info' })).toMatchObject({ ok: true, value: { status: 'needs-info' } })
  expect(await readFile(join(folder, path), 'utf8')).toContain('**Status:** needs-info')
  const to = { revision: 'x', column: 'build' }
  for (const ticket of [`${path}x`, `../a/${path}`, join(folder, path), path.replace('.md', '\0.md')])
    expect(await ask('board.move-ticket', { ...to, ticket }), ticket).toEqual({ reason: 'not-found' })
})
