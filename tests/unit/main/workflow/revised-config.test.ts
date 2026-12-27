/** Fassung und Konfiguration gehören zusammen, auch wenn jemand während des Lesens speichert (workflow-board/95). */
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonBoardConfig } from '@src/main/adapters/app-data/board-config'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { saveWorkflowConfig } from '@src/main/workflow/config-store'
import { revisedConfig, type ConfigParts } from '@src/main/workflow/follow'
import { config, counter, environment, temp, useWorkflowEnvironment } from './workflow.testutil'

useWorkflowEnvironment()

function world() {
  const boardConfig = jsonBoardConfig(createAppData((name) => join(temp, `local-${counter}`, name)))
  const parts: ConfigParts = { boardConfig, files: environmentFiles }
  const save = (root: string) => saveWorkflowConfig(boardConfig, environment, { ...config, root }, 'de')
  return { parts, save }
}

it('speichert jemand, während die Datei im Projekt gelesen wird, trägt die neue Konfiguration auch die neue Fassung', async () => {
  const { parts, save } = world()
  save('alt')
  const old = await revisedConfig(parts, environment)
  const files: typeof environmentFiles = {
    ...environmentFiles,
    async readText(...asked) {
      const read = await environmentFiles.readText(...asked)
      save('neu')
      return read
    }
  }
  const seen = await revisedConfig({ ...parts, files }, environment)
  const now = await revisedConfig(parts, environment)
  expect(now.revision).not.toBe(old.revision)
  expect(seen).toEqual(now)
  expect(seen.config.root).toBe('neu')
})

it('speichert ein anderer Prozess zwischen zwei Blicken ins Profil, passen Konfiguration und Fassung trotzdem zusammen', async () => {
  const { parts, save } = world()
  save('alt')
  const old = await revisedConfig(parts, environment)
  // Nach jedem einzelnen Lesen des Profils schreibt ein anderer.
  const after = <Result>(result: Result): Result => {
    save('neu')
    return result
  }
  const { read, exportEntry } = parts.boardConfig
  const boardConfig: ConfigParts['boardConfig'] = {
    ...parts.boardConfig,
    read: (...asked) => after(read(...asked)),
    exportEntry: (root) => after(exportEntry(root))
  }
  expect(await revisedConfig({ ...parts, boardConfig }, environment)).toEqual(old)
})
