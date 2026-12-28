/**
 * Die Operationen `git.*` und Minimaps Datenordner (agenten-zugriff/65, git/08, git/12, git/13): je Operation eine Zeile mit Probe, mit
 * einem Repository über dem Datenordner, einem darin und einem mit Verweis hinein.
 */
import { afterEach, expect, it, vi } from 'vitest'
import { gitOperations } from '@src/shared/plugins/git/operations'
import { gitShowOperations } from '@src/shared/plugins/git/show-operations'
import { gitWorktreeOperations } from '@src/shared/plugins/git/worktree-operations'
import { gitOfWorlds } from '@tests/fakes/git-world'
import { ownAgent } from '@tests/support/agent-api-example'
import { gateOfGit } from '@tests/support/git-operations'
import { gaps } from '@tests/files/data-folder-lines'
import { probe } from '@tests/files/data-folder-probe'
import { dataFolderWorld, type DataFolderWorld } from '@tests/files/data-folder-world'
import { FOLDER_INPUTS, GIT_ROWS, NAMES, probeOf } from './git-rows'
import { NO_FILES, WORKTREE_ROWS } from './git-worktree-rows'

const LIMIT = { timeout: 60_000 }
const operationOf = (line: string) => line.split('#')[0]!

const ROWS = { ...GIT_ROWS, ...WORKTREE_ROWS }

const worlds: DataFolderWorld[] = []
afterEach(async () => {
  for (const world of worlds.splice(0)) await world.dispose()
})

it('jede Operation hat eine Zeile, und jede Zeile meint eine Operation', () => {
  const ids = [...gitOperations, ...gitWorktreeOperations, ...gitShowOperations].map(({ id }) => id)
  const rows = Object.fromEntries([...Object.keys(ROWS), ...NO_FILES].map((line) => [operationOf(line), true]))
  expect(gaps(ids, rows)).toEqual({ without: [], unknown: [] })
})

it.each(Object.entries(ROWS))('%s', LIMIT, async (line, row) => {
  expect(await probe(probeOf(operationOf(line), row))).toEqual([])
})

it('nur Fragen ohne Dateiinhalt lassen den Durchgang mit der Liste der Zugangsdaten aus (agenten-zugriff/73)', () => {
  expect(Object.entries(ROWS).flatMap(([line, row]) => (row.noContent ? [line] : []))).toEqual([
    'git.history',
    'git.history#path',
    'git.show-commit',
    'git.inspect#refs',
    'git.inspect#reflog',
    'git.inspect#tagObject',
    'git.inspect#published',
    'git.inspect#mergeBase',
    'git.inspect#address',
    'git.stashes'
  ])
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
  expect(without).toEqual(
    ['minimap-agent', 'external'].flatMap((kind) => [`above/${kind}: Inhalt`, `above/${kind}: Inhalt von Zugangsdaten`])
  )
})

it.each(NO_FILES)('%s berührt keine Datei und startet kein git', async (operation) => {
  const touched = vi.fn()
  const files = { kind: touched, readText: touched, realPath: touched, directoryId: touched }
  const cli = gitOfWorlds((repo) => void touched(repo))
  const gate = gateOfGit({ cli, files, approvals: { commandsOf: () => ['npm ci'] } })
  expect(await gate.answer({ operation, caller: ownAgent, input: {} })).toMatchObject({
    value: { commands: ['npm ci'] }
  })
  expect(touched).not.toHaveBeenCalled()
  expect(cli.calls).toEqual([])
})
