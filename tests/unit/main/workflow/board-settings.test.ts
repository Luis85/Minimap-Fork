/**
 * Was der Dienst hinter „Workflow konfigurieren“ selbst entscheidet, ohne Router und an echten Dateien
 * (vertrag-und-ipc/05): welcher Ordner der Tickets geht, welche Vorlagen er anlegt
 * und ob die Prompts noch in `.minimap/workflow.json` stehen.
 */
import { mkdir, readdir, readFile, symlink } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonBoardConfig } from '@src/main/adapters/app-data/board-config'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { createBoardSettings } from '@src/main/workflow'
import { revisedConfig } from '@src/main/workflow/follow'
import { absolutePath } from '@src/shared/brands'
import { REPO_CONFIG_PATH } from '@src/shared/workflow/model'
import { REPO_TEMPLATES_PATH } from '@src/shared/workflow/templates'
import { config, counter, environment, put, state, temp, useWorkflowEnvironment } from './workflow.testutil'

useWorkflowEnvironment()

function world() {
  const appData = createAppData((name) => join(temp, `settings-${counter}`, name))
  const configChanged = vi.fn()
  const templatesChanged = vi.fn()
  const parts = {
    boardConfig: jsonBoardConfig(appData),
    files: environmentFiles,
    appFiles: { file: (...names: string[]) => absolutePath(join(temp, `settings-${counter}`, ...names)) },
    registry: { environmentPages: () => [] },
    pathPlatform: 'posix' as const,
    board: { state, watch: { configChanged, templatesChanged } }
  }
  const settings = createBoardSettings(parts)(environment).for({ kind: 'owner', environment })
  const save = async (change: Partial<typeof config>) =>
    settings.saveConfig({ ...config, ...change }, (await revisedConfig(parts, environment)).revision)
  return { settings, save, configChanged, templatesChanged }
}

describe('Ordner der Tickets speichern', () => {
  it('nimmt einen Ordner, den es gibt, und einen, den „Neues Feature“ erst anlegt', async () => {
    const { save, configChanged } = world()
    await put('tickets/a.md', '')
    expect(await save({ root: 'tickets' })).toMatchObject({ kind: 'saved' })
    expect(await save({ root: 'gibt/es/noch/nicht' })).toMatchObject({ kind: 'saved' })
    expect(configChanged).toHaveBeenCalledTimes(2)
  })

  it('weist eine Datei und einen Pfad nach draußen ab und speichert nichts', async () => {
    const { save, configChanged } = world()
    await put('datei.md', '')
    expect(await save({ root: 'datei.md' })).toEqual({ kind: 'invalid', problem: 'not-folder' })
    expect(await save({ root: '../draussen' })).toMatchObject({ kind: 'invalid' })
    expect(configChanged).not.toHaveBeenCalled()
  })

  it('weist auch einen fehlenden Ordner ab, wenn er hinter einem Verweis nach draußen läge', async () => {
    const { save } = world()
    const outside = join(temp, `draussen-${counter}`)
    await mkdir(outside)
    await symlink(outside, join(environment, 'verweis'), 'junction')
    expect(await save({ root: 'verweis/neu' })).toEqual({ kind: 'invalid', problem: 'outside' })
  })
})

it('legt die eingebauten Vorlagen mit den eigenen Prompts der Konfiguration an, und nur einmal', async () => {
  const { settings, save, templatesChanged } = world()
  expect(await save({ prompt: 'Mein eigener Prompt für {ticket}' })).toMatchObject({ kind: 'saved' })
  const entries = await settings.seedTemplates('repo')
  expect(entries.some(({ action }) => action === 'create')).toBe(true)
  const folder = join(environment, REPO_TEMPLATES_PATH)
  const texts = await Promise.all((await readdir(folder)).map((name) => readFile(join(folder, name), 'utf8')))
  expect(texts.filter((text) => text.includes('Mein eigener Prompt für {ticket}'))).toHaveLength(1)
  expect(templatesChanged).toHaveBeenCalledExactlyOnceWith('repo', environment)
  expect((await settings.seedTemplates('repo')).some(({ action }) => action === 'create')).toBe(false)
  expect(templatesChanged).toHaveBeenCalledOnce()
})

it.each([
  ['ohne Vorlagen im Projekt stehen die Prompts in der Datei', false],
  ['gibt es Vorlagen, die sie übernehmen, stehen sie nicht mehr dort', true]
])('„Im Repository speichern“: %s', async (_case, seeded) => {
  const { settings, save } = world()
  await save({ prompt: 'Mein eigener Prompt' })
  if (seeded) await settings.seedTemplates('repo')
  expect(await settings.storeConfigInRepo()).toMatchObject({ kind: 'saved' })
  const file = JSON.parse(await readFile(join(environment, REPO_CONFIG_PATH), 'utf8'))
  expect(file).toHaveProperty('root')
  expect('prompt' in file).toBe(!seeded)
})
