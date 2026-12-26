/**
 * Die Operationen `git.*` und Minimaps Datenordner (agenten-zugriff/65, git/08): je Operation eine Zeile mit Probe, mit
 * einem Repository über dem Datenordner, einem darin und einem mit Verweis hinein.
 */
import { afterEach, expect, it } from 'vitest'
import { gitOperations } from '@src/shared/plugins/git/operations'
import { gaps } from '@tests/files/data-folder-lines'
import { probe } from '@tests/files/data-folder-probe'
import { dataFolderWorld, type DataFolderWorld } from '@tests/files/data-folder-world'
import { FOLDER_INPUTS, GIT_ROWS, NAMES, probeOf } from './git-rows'

const LIMIT = { timeout: 60_000 }
const operationOf = (line: string) => line.split('#')[0]!

const worlds: DataFolderWorld[] = []
afterEach(async () => {
  for (const world of worlds.splice(0)) await world.dispose()
})

it('jede Operation hat eine Zeile, und jede Zeile meint eine Operation', () => {
  const ids = gitOperations.map(({ id }) => id)
  const rows = Object.fromEntries(Object.keys(GIT_ROWS).map((line) => [operationOf(line), true]))
  expect(gaps(ids, rows)).toEqual({ without: [], unknown: [] })
})

it.each(Object.entries(GIT_ROWS))('%s', LIMIT, async (line, row) => {
  expect(await probe(probeOf(operationOf(line), row))).toEqual([])
})

it.each(Object.entries(FOLDER_INPUTS))('ein Ordner über dem Datenordner: %s', LIMIT, async (line, row) => {
  const entry = probeOf(operationOf(line), row)
  for (const caller of entry.callers!) {
    const world = await dataFolderWorld('above', entry.stored, { beside: entry.beside! })
    worlds.push(world)
    const said = JSON.stringify(await entry.call(world, caller))
    for (const name of NAMES) expect(said).not.toContain(name)
  }
})

it('Gegenprobe: ohne die Regel ist dieselbe Frage undicht', LIMIT, async () => {
  const entry = probeOf('git.diff', GIT_ROWS['git.diff#untracked']!)
  const without = await probe({
    ...entry,
    situations: ['above'],
    call(world, caller) {
      const { dataFolder: _rule, ...gitFiles } = world.gitFiles
      return entry.call({ ...world, gitFiles }, caller)
    }
  })
  expect(without).toEqual(['above/minimap-agent: Inhalt', 'above/external: Inhalt'])
})
