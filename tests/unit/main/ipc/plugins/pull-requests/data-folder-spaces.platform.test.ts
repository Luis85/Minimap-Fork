/**
 * Minimaps Datenordner unter einem Pfad mit Leerzeichen, wie auf macOS üblich (git/14): Jeder Text eines Pull Requests, den
 * ein Agent liest, verliert die Zeilen, die ihn nennen, und behält alle übrigen.
 */
import { afterEach, expect, it } from 'vitest'
import { pathPlatform } from '@src/main/adapters/platform'
import { repositoryView } from '@src/main/git/repository-view'
import { agentView } from '@src/main/ports/data-folder'
import type { PrInspection } from '@src/shared/pull-requests'
import { dataFolderWorld, type DataFolderWorld } from '@tests/files/data-folder-world'
import { codex, owner } from '@tests/support/agent-api-example'
import { gateOfPullRequests } from '@tests/support/pull-request-operations'
import { BASE, HEAD, recorded } from '@tests/support/pull-request-records'

const SPACES = 'Library/Application Support/Minimap'
const FILE = 'geheim.json'
const OPEN = 'src/csv.ts und Library/Application Support/Andere/offen.json'

const worlds: DataFolderWorld[] = []
afterEach(async () => {
  for (const world of worlds.splice(0)) await world.dispose()
})

/** Die Schreibweisen eines Pfads; `folder`: die Umgebung. */
const formsOf = (path: string, folder: string) => [
  `siehe ${path} dort`,
  `${folder}/${path}`,
  `[Datei](<${path}>)`,
  `[Datei](../../${path.replaceAll(' ', '%20')})`,
  `+++ b/${path}`,
  `a/${path}`,
  `file=${path}`
]

it.each([SPACES, 'daten'])('Texte nennen ihn in keiner Schreibweise: %s', { timeout: 60_000 }, async (dataName) => {
  const path = `${dataName}/${FILE}`
  const note = { head: HEAD, createdAt: 1, resolved: false }
  const texts = formsOf(path, '')
  const { pr, file } = recorded('pr-probe', {
    title: `${path} umbauen`,
    blockers: [`wartet auf ${path}`, 'wartet auf Ada'],
    notes: [
      { ...note, text: [OPEN, ...texts].join('\n'), replies: [{ text: `${path}\n${OPEN}`, at: 1 }] },
      { ...note, text: OPEN, excerpt: `+++ b/src/csv.ts · 5\n+${path}` }
    ]
  })
  const world = await dataFolderWorld(
    'above',
    { [FILE]: '{}' },
    { dataName, beside: { '.git/HEAD': 'ref: refs/heads/main\n', ...file } }
  )
  worlds.push(world)
  const { environment, files, gitFiles } = world
  const forms = formsOf(path, environment)
  const text = [OPEN, ...forms].join('\n')
  const inspection: PrInspection = {
    ...{ head: HEAD, base: BASE, dirty: false, diff: '', checks: [] },
    description: text,
    commits: [...forms, `Text\n\n${text}`],
    comments: [`Ada · ${text}`],
    messages: [{ author: 'Ada', body: text }],
    discussion: {
      ...{ repository: 'a/b', number: 1, login: 'Ada', head: HEAD, description: text },
      threads: forms.map((title, index) => ({ id: index + 1, title }))
    }
  }
  const gate = gateOfPullRequests({
    files,
    git: {
      view: (folder, viewer) =>
        repositoryView(folder, { files: agentView(gitFiles, viewer), platform: pathPlatform }, viewer)
    },
    remote: { inspect: async () => ({ value: inspection }) },
    personal: { root: environment, items: [pr] }
  })
  const caller = { ...codex, environment }
  const list = await gate.answer({ operation: 'pull-requests.list', caller, input: {} })
  expect(JSON.stringify(list)).not.toContain(FILE)
  expect(list).toMatchObject({
    value: {
      items: [
        { title: '', blockers: ['wartet auf Ada'], notes: [{ text: OPEN, replies: [{ text: OPEN }] }, { text: OPEN }] }
      ]
    }
  })
  const call = { operation: 'pull-requests.inspect', input: { id: 'pr-probe' } }
  const seen = await gate.answer({ ...call, caller })
  expect(JSON.stringify(seen)).not.toContain(FILE)
  expect(seen).toMatchObject({
    value: {
      description: OPEN,
      commits: [`Text\n\n${OPEN}`],
      comments: [`Ada · ${OPEN}`],
      messages: [{ body: OPEN }],
      discussion: { description: OPEN, threads: [] }
    }
  })
  const whole = await gate.forWindow.answer({ ...call, caller: { ...owner, environment } } as never)
  expect(whole).toMatchObject({ value: { description: text } })
})
