/**
 * Die Konfiguration im Profil speichern und ins Repository übernehmen, während ein anderer Prozess sie ändert
 * (workflow-board/95): Geprüft wird im selben Zug, der schreibt, und mitgenommen wird, was gelesen wurde.
 */
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonBoardConfig } from '@src/main/adapters/app-data/board-config'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { APP_FILES, type AppData } from '@src/main/ports/app-data'
import { revisedConfig } from '@src/main/workflow/follow'
import { saveConfigState, storeConfigState } from '@src/main/workflow/save-config'
import { absolutePath } from '@src/shared/brands'
import { asObject } from '@src/shared/util/as-object'
import { REPO_CONFIG_PATH } from '@src/shared/workflow/model'
import { config, counter, environment, state, temp, useWorkflowEnvironment } from './workflow.testutil'

useWorkflowEnvironment()

function world() {
  const appData = createAppData((name) => join(temp, `save-${counter}`, name))
  /** Was ein anderer Prozess tut, einmal, genau vor oder nach dem nächsten Zugriff aufs Profil. */
  const foreign: { beforeUpdate?: () => void; afterRead?: () => void } = {}
  const once = (when: keyof typeof foreign) => {
    const act = foreign[when]
    delete foreign[when]
    act?.()
  }
  const watched: AppData = {
    ...appData,
    read(file) {
      const read = appData.read(file)
      once('afterRead')
      return read
    },
    update(...asked) {
      once('beforeUpdate')
      return appData.update(...asked)
    }
  }
  const put = (entry: object) => {
    appData.setKey(APP_FILES.workflow, environment, entry)
  }
  const stored = () => {
    const read = appData.read(APP_FILES.workflow)
    return asObject(asObject(read.ok ? read.value : undefined)[environment])
  }
  const configChanged = vi.fn()
  const parts = {
    boardConfig: jsonBoardConfig(watched),
    files: environmentFiles,
    appFiles: { file: (...names: string[]) => absolutePath(join(temp, `save-${counter}`, ...names)) },
    board: { state, watch: { configChanged } }
  }
  return { parts, foreign, put, stored, configChanged }
}

it('speichert ein anderer Prozess zwischen Prüfen und Schreiben, bleibt sein Stand, und das Ergebnis ist „changed“', async () => {
  const { parts, foreign, put, stored, configChanged } = world()
  put({ ...config, root: 'alt' })
  const { revision } = await revisedConfig(parts, environment)
  foreign.beforeUpdate = () => put({ ...config, root: 'fremd' })
  const result = await saveConfigState(parts, environment, { ...config, root: 'meins' }, revision)
  expect(result).toMatchObject({ kind: 'changed', state: { config: { root: 'fremd' } } })
  expect(stored()).toMatchObject({ root: 'fremd' })
  expect(configChanged).toHaveBeenCalledWith(environment)
  // Mit dem neuen Stand geht es.
  const next = 'state' in result ? result.state.revision : ''
  expect(await saveConfigState(parts, environment, { ...config, root: 'meins' }, next)).toMatchObject({ kind: 'saved' })
  expect(stored()).toMatchObject({ root: 'meins' })
})

it('legt ein anderer Prozess den ersten Eintrag an, überschreibt das Speichern ihn nicht', async () => {
  const { parts, foreign, put, stored } = world()
  const { revision } = await revisedConfig(parts, environment)
  foreign.beforeUpdate = () => put({ ...config, root: 'fremd' })
  const result = await saveConfigState(parts, environment, { ...config, root: 'meins' }, revision)
  expect(result.kind).toBe('changed')
  expect(stored()).toMatchObject({ root: 'fremd' })
})

it('„Im Repository speichern“ nimmt Konfiguration und unbekannte Schlüssel aus demselben Lesen', async () => {
  const { parts, foreign, put } = world()
  put({ ...config, root: 'alt', eigenes: 'alt' })
  foreign.afterRead = () => put({ ...config, root: 'neu', eigenes: 'neu' })
  expect(await storeConfigState(parts, environment, async () => true)).toMatchObject({ kind: 'saved' })
  const file = await environmentFiles.readText(environment, REPO_CONFIG_PATH)
  expect('text' in file && JSON.parse(file.text)).toMatchObject({ root: 'alt', eigenes: 'alt' })
})

it('lässt sich das Profil nicht lesen, entsteht keine Datei aus den Vorgaben', async () => {
  const { parts } = world()
  const boardConfig = { ...parts.boardConfig, read: () => ({ reason: 'io' }) as const }
  const result = await storeConfigState({ ...parts, boardConfig }, environment, async () => true)
  expect(result).toEqual({ kind: 'unsaved' })
  expect(await environmentFiles.readText(environment, REPO_CONFIG_PATH)).toHaveProperty('reason')
})
