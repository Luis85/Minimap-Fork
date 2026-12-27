/**
 * Die Workflows lesen, gegen den Kern ohne Fenster mit zwei Ordnern (workflow-board/73): Jede Operation antwortet mit
 * der Bibliothek des eigenen Ordners, auch wenn beide einen gleichnamigen Workflow haben, und keine schreibt.
 */
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, it } from 'vitest'
import { workflowProject } from '@tests/support/workflow-project'
import { parts, started, useComposeFolder } from './compose-fakes'
import { project, serveFolders } from './serve-core.board.testutil'

useComposeFolder()

/** Ein Ordner mit einem Workflow dieses Namens, seiner Fassung und seinem Skill. */
async function withWorkflows(name: string) {
  const folder = project()
  const workflows = await workflowProject(name)
  for (const [path, text] of Object.entries(workflows.files)) {
    mkdirSync(dirname(join(folder, path)), { recursive: true })
    writeFileSync(join(folder, path), text)
  }
  return { folder, ...workflows }
}

/** Jeder Pfad unter `folder` mit Inhalt und Zeit der letzten Änderung. */
const snapshot = (folder: string) =>
  Object.fromEntries(
    readdirSync(folder, { recursive: true, withFileTypes: true }).map((entry) => {
      const path = join(entry.parentPath, entry.name)
      return [path, entry.isFile() ? `${statSync(path).mtimeMs} ${readFileSync(path, 'utf8')}` : 'Ordner']
    })
  )

it('jede Antwort gehört zum Ordner des Tokens, ohne Fenster, ohne Dialog und ohne eine geänderte Datei', async () => {
  const projects = [await withWorkflows('Eins'), await withWorkflows('Zwei')]
  const { system, logged } = parts()
  const before = projects.map(({ folder }) => snapshot(folder))
  const { ask } = await serveFolders(
    projects.map(({ folder }) => folder),
    { level: 'see', over: { logged } }
  )
  for (const { folder, id, name, draft, published, revision, xml, skill } of projects) {
    const said = async (verb: string, input: object = {}) => {
      const answer = await ask(folder, ['workflows', verb, JSON.stringify(input)])
      expect(answer, verb).toMatchObject({ ok: true })
      return answer.result
    }
    const { items } = await said('list')
    expect((items as { name: string }[]).map((item) => item.name)).toEqual([name, name])
    expect(await said('open', { file: draft })).toMatchObject({ revision, definition: { id, name } })
    expect(await said('version', { id, version: '1' })).toMatchObject({ file: published, definition: { name } })
    expect(await said('inspect', { text: xml })).toMatchObject({ name })
    const exported = await said('export-file', { file: draft, revision, personal: false, format: 'markdown' })
    expect(exported).toEqual({ text: expect.stringContaining(`# ${name}`) })
    const state = await said('skill-state', { id, version: '1', language: 'de' })
    expect(state).toMatchObject({
      name: skill,
      targets: [
        { target: 'claude', status: { state: 'missing' }, changes: [{ path: 'SKILL.md', change: 'added' }] },
        { target: 'agents', status: { state: 'current' }, changes: [] }
      ]
    })
  }
  const [one, two] = projects as [(typeof projects)[0], (typeof projects)[0]]
  // Der Workflow des anderen Ordners ist hier keiner.
  const foreign = await ask(one.folder, ['workflows', 'version', JSON.stringify({ id: two.id, version: '1' })])
  expect(foreign).toMatchObject({ ok: false, reason: 'binding' })
  const outside = await ask(one.folder, [
    'workflows',
    'open',
    JSON.stringify({ file: join(two.folder, '.minimap/workflows', two.draft) })
  ])
  expect(outside).toMatchObject({ ok: false, reason: 'outside-scope' })

  expect(projects.map(({ folder }) => snapshot(folder))).toEqual(before)
  expect(system.dialog.chooseSaveFile).not.toHaveBeenCalled()
  expect(system.dialog.message).not.toHaveBeenCalled()
  expect(started.order).not.toContain('fenster.start')
}, 20_000)

it('ein Ordner ohne Bibliothek hat eine leere Liste, und keine Operation legt etwas an', async () => {
  const folder = project()
  const before = snapshot(folder)
  const { ask } = await serveFolders([folder], { level: 'see' })
  expect((await ask(folder, ['workflows', 'list'])).result).toEqual({ items: [], problems: [] })
  const state = await ask(folder, ['workflows', 'skill-state', JSON.stringify({ id: 'a', version: '1' })])
  expect(state.result).toEqual({ name: null, targets: [], removable: [] })
  expect(snapshot(folder)).toEqual(before)
})
