/** Was der Löschschutz sich merkt, darf nur schützen, nie freigeben (remote-control/538). */
import { expect, it, onTestFinished } from 'vitest'
import { jsonPullRequests } from '@src/main/adapters/app-data/pull-request-profile'
import { jsonWorkflows } from '@src/main/adapters/app-data/workflow-profile'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { createRemovalProtection } from '@src/main/app/pr-removal'
import { createWorkContexts } from '@src/main/work-contexts'
import { absolutePath, entryPath, type AbsolutePath } from '@src/shared/brands'
import { memoryAppData } from '@tests/fakes/app-data'
import { memoryFiles } from '@tests/fakes/memory-files'
import { githubOnly } from '@tests/fakes/pull-request-git'
import { memoryWorkContextStore } from '@tests/fakes/work-context-store'
import { gitWithTrees } from '@tests/support/project-map-passes'
import { recorded } from '@tests/support/pull-request-records'

const trees = {
  main: absolutePath('/shop'),
  pruefung: absolutePath('/shop-pruefung'),
  anderer: absolutePath('/shop-b')
}
const offline = async () => ({ reason: 'offline' as const })
const at = (id: string) => entryPath(`.minimap/pull-requests/${id}.md`)
const texts = Object.assign({}, ...['pr-a', 'pr-b'].map((id) => recorded(id).file)) as Record<string, string>

function setup() {
  const copies = new Map<AbsolutePath, ReturnType<typeof memoryFiles>>(
    Object.values(trees).map((path) => [path, memoryFiles(texts)])
  )
  const of = (folder: AbsolutePath) => copies.get(folder)!
  const reads: string[] = []
  /** Mit `stuck` nennt jede Auflistung denselben Stempel, als hätte sich nie etwas getan. */
  const world = { stuck: false, broken: false }
  const files: ReturnType<typeof memoryFiles> = {
    ...of(trees.main),
    async list(folder, ...rest) {
      if (world.broken) throw new Error('Platte')
      const listed = await of(folder).list(folder, ...rest)
      return world.stuck && Array.isArray(listed) ? listed.map((one) => ({ ...one, stamp: 'g0' })) : listed
    },
    readText(folder, path, ...rest) {
      reads.push(`${folder}/${path}`)
      return of(folder).readText(folder, path, ...rest)
    }
  }
  const { appData } = memoryAppData()
  const workContexts = createWorkContexts(memoryWorkContextStore(), nodeGitFiles)
  onTestFinished(() => workContexts.dispose())
  workContexts.projectId = async () => ({ value: 'projekt' })
  workContexts.assignments = async () => ({ value: [] })
  const protect = createRemovalProtection(
    {
      ...{ files, workContexts, prProfile: jsonPullRequests(appData), workflows: jsonWorkflows(appData) },
      ports: { pullRequestGit: { ...githubOnly, inspect: offline, sync: offline, run: offline } }
    },
    () => gitWithTrees(trees)
  )
  async function ask(branch = 'pruefung') {
    reads.length = 0
    const answer = await protect(trees.main, branch, trees.pruefung)
    return { answer, reads: reads.length }
  }
  const write = (folder: AbsolutePath, id: string, text: string) => of(folder).update(folder, at(id), () => text)
  return { ask, write, world }
}
const other = (id: string, branch: string) => recorded(id, { title: 'Anders', branch }).file[at(id)]!

it('schützt aus dem Gemerkten, ohne eine Akte zu lesen', async () => {
  const { ask, write } = setup()
  await write(trees.pruefung, 'pr-a', other('pr-a', 'feature/pr-a'))
  expect((await ask()).answer).toBe(true)
  expect(await ask()).toEqual({ answer: true, reads: 0 })
})

it('gibt nur frei, was es in derselben Frage selbst gelesen hat', async () => {
  const { ask } = setup()
  for (let i = 0; i < 3; i++) {
    const { answer, reads } = await ask()
    expect(answer).toBe(false)
    // Je zwei Akten aus allen drei Ordnern, dazu der Vergleich mit dem Hauptordner.
    expect(reads).toBeGreaterThanOrEqual(6 + 4)
  }
})

it('ein gemerktes Nein gilt nicht: Ein neuer Pull Request schützt, auch wenn kein Stempel sich änderte', async () => {
  const { ask, write, world } = setup()
  world.stuck = true
  expect((await ask()).answer).toBe(false)
  await write(trees.anderer, 'pr-b', other('pr-b', 'pruefung'))
  await write(trees.main, 'pr-b', other('pr-b', 'pruefung'))
  await write(trees.pruefung, 'pr-b', other('pr-b', 'pruefung'))
  expect((await ask()).answer).toBe(true)
})

it('ein gemerktes Ja gilt nur, solange beide Fassungen dieselben sind', async () => {
  const { ask, write } = setup()
  await write(trees.pruefung, 'pr-a', other('pr-a', 'feature/pr-a'))
  for (let i = 0; i < 2; i++) expect((await ask()).answer).toBe(true)
  await write(trees.pruefung, 'pr-a', texts[at('pr-a')]!)
  expect((await ask()).answer).toBe(false)
  await write(trees.main, 'pr-b', other('pr-b', 'feature/pr-b'))
  expect((await ask()).answer).toBe(true)
})

it('ein Fehler beim Lesen schützt und wird nicht gemerkt', async () => {
  const { ask, world } = setup()
  expect((await ask()).answer).toBe(false)
  world.broken = true
  expect((await ask()).answer).toBe(true)
  world.broken = false
  expect((await ask()).answer).toBe(false)
})
