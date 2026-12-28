/**
 * Einen Workflow als Skill schreiben im Kern ohne Fenster mit zwei Ordnern (workflow-board/87): Die CLI erreicht keine der
 * Operationen, und was der Mensch schreibt, landet nur unter `.claude/skills/` und `.agents/skills/` seines Ordners. Ein
 * Ordner ohne Marker und ein Verweis nach draußen bleiben unberührt.
 */
import { mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { expect, it, vi } from 'vitest'
import type * as EnvironmentModule from '@src/main/environment'
import type { EnvironmentServices } from '@src/main/ports/environment-services'
import { absolutePath } from '@src/shared/brands'
import type { SkillTarget } from '@src/shared/workflows/skill'
import { workflow } from '@tests/support/autopilot-world'
import { skillExamples } from '@tests/support/skill-examples'
import { gateOfBoard } from '@tests/support/window-operations'
import { started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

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

const contentsOf = (folder: string) =>
  Object.fromEntries(
    readdirSync(folder, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name))
      .toSorted()
      .map((file) => [relative(folder, file).split(sep).join('/'), readFileSync(file, 'base64')])
  )

interface Shown {
  target: SkillTarget
  folder: string
  token: string
  removeToken: string
}
/** Der Besitzer am Tor über den Diensten dieses Kerns; ein Fenster gibt es nicht. */
async function human<T>(folder: string, operation: string, input: object): Promise<T> {
  if (!built.services) throw new Error('Der Zusammenbau hat keinen Auflöser gebaut.')
  const caller = { kind: 'owner', environment: absolutePath(folder) } as const
  const answer = await gateOfBoard(built.services).forWindow.answer({ operation, caller, input })
  if (!('value' in answer)) throw new Error(answer.reason)
  return answer.value as T
}
const OF = { id: 'pruefen', version: '1' }
async function published(folder: string) {
  const definition = { ...workflow('Pruefen'), id: OF.id }
  const { file, revision } = await human<{ file: string; revision: string }>(folder, 'workflows.create', {
    ...{ file: 'Pruefen.bpmn', definition }
  })
  await human(folder, 'workflows.publish', { file, revision, version: OF.version })
}
const shownIn = async (folder: string) =>
  (await human<{ targets: Shown[] }>(folder, 'workflows.skill-state', OF)).targets

it('die CLI bekommt human-only; der Mensch schreibt und entfernt nur in den Skill-Ordnern seines Projekts', async () => {
  const [own, foreign] = [project(), project()]
  const { ask } = await serveFolders([own, foreign])
  for (const folder of [own, foreign]) await published(folder)
  const [before, elsewhere] = [contentsOf(own), contentsOf(foreign)]
  for (const [operation, input] of Object.entries(skillExamples(OF)))
    expect(await ask(own, [...operation.split('.'), JSON.stringify(input)]), operation).toMatchObject({
      ...{ ok: false, reason: 'human-only' }
    })
  expect(contentsOf(own)).toEqual(before)

  const done = {
    results: [
      { target: 'claude', ok: true },
      { target: 'agents', ok: true }
    ]
  }
  const targets = (await shownIn(own)).map(({ target, token }) => ({ target, token }))
  expect(await human(own, 'workflows.skill-write', { ...OF, replace: false, targets })).toEqual(done)
  const written = Object.keys(contentsOf(own)).filter((path) => !(path in before))
  expect(written).toEqual(
    expect.arrayContaining(['.agents/skills/pruefen/SKILL.md', '.claude/skills/pruefen/SKILL.md'])
  )
  for (const path of written) expect(path).toMatch(/^\.(?:claude|agents)\/skills\/pruefen\//)

  const removal = (await shownIn(own)).map(({ target, folder, removeToken }) => ({
    target,
    folder,
    token: removeToken
  }))
  expect(await human(own, 'workflows.skill-remove', { id: OF.id, replace: false, targets: removal })).toEqual(done)
  expect(contentsOf(own)).toEqual(before)
  expect(contentsOf(foreign)).toEqual(elsewhere)
  expect(started.order).not.toContain('fenster.start')
}, 30_000)

it('ein Ordner gleichen Namens ohne Marker und ein Verweis in den anderen Ordner bleiben unberührt', async () => {
  const [own, foreign] = [project(), project()]
  await serveFolders([own, foreign])
  await published(own)
  const mine = join(own, '.claude/skills/pruefen')
  mkdirSync(mine, { recursive: true })
  writeFileSync(join(mine, 'SKILL.md'), '---\nname: pruefen\ndescription: Von Hand\n---\n\nMeiner.\n')
  mkdirSync(join(foreign, 'skills'))
  mkdirSync(join(own, '.agents'))
  // Unter Windows eine Verzeichnisverbindung, die ohne besondere Rechte geht.
  symlinkSync(join(foreign, 'skills'), join(own, '.agents/skills'), 'junction')
  const [before, elsewhere] = [contentsOf(own), contentsOf(foreign)]

  const shown = await shownIn(own)
  const targets = shown.map(({ target, token }) => ({ target, token }))
  const removal = shown.map(({ target, folder, removeToken }) => ({ target, folder, token: removeToken }))
  const refused = {
    results: [
      { target: 'claude', reason: 'foreign' },
      { target: 'agents', reason: 'foreign' }
    ]
  }
  for (const operation of ['workflows.skill-write', 'workflows.skill-rename'])
    expect(await human(own, operation, { ...OF, replace: true, targets }), operation).toEqual(refused)
  expect(await human(own, 'workflows.skill-remove', { id: OF.id, replace: true, targets: removal })).toEqual(refused)
  expect(contentsOf(own)).toEqual(before)
  expect(contentsOf(foreign)).toEqual(elsewhere)
}, 30_000)
