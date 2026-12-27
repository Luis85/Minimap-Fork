/** Die Angaben der Erweiterung zur Sperre des Datenordners (agenten-zugriff/65). */
import { expect, it } from 'vitest'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import { probe, untouchable, type ProbeEntry } from '@tests/files/data-folder-probe'
import { complete, gaps, only } from '@tests/files/data-folder-lines'
const LIMIT = { timeout: 60_000 }
const nowhere = (touched: string[]) => untouchable<EnvironmentFiles>('files', touched)
import { CHECK_TOOL_NAMES } from '@src/shared/studio/check-tab'
import { DEV_TOOL_NAMES } from '@src/shared/studio/dev-browser'
import { callEcs, ecsOperations } from '@src/shared/studio/ecs-operations'
import { REPORT_RESULT } from '@src/shared/studio/studio-tool'

import { existsSync } from 'node:fs'
import { absolutePath } from '@src/shared/brands'
import { record } from '@tests/files/data-folder-operations'
import type { ToolRow } from '@tests/files/data-folder-tools'
import { CHECK_TAB_ROWS, DEV_BROWSER_ROWS, studioOver, type StudioRow } from './data-folder-studio'
const root = absolutePath(process.cwd())
/** Der Server „studio“ ohne die öffentlichen ECS-Werkzeuge, die gleich hier laufen. */
const STUDIO_ROWS: Readonly<Record<string, ToolRow | StudioRow>> = {
  report_result: { files: 'rule', test: 'tests/unit/main/studio/tool-data-folder.platform.test.ts' },
  ...DEV_BROWSER_ROWS,
  ...CHECK_TAB_ROWS,
  ecs_list: { files: 'none', input: {} },
  ecs_inspect: { files: 'none', input: {} },
  ecs_draft: { files: 'none', input: { expectedRevision: 0, gap: 20 } },
  ecs_simulate: { files: 'none', input: { top: 95, second: 64, keyed: true } },
  ecs_explain: { files: 'none', input: { top: 95, second: 64, keyed: true } },
  ecs_replay: { files: 'none', input: undefined }
}
it('jedes Werkzeug des Studios hat genau eine Angabe', () => {
  const studio = [REPORT_RESULT, ...CHECK_TOOL_NAMES, ...DEV_TOOL_NAMES, ...ecsOperations.map(({ tool }) => tool)]
  expect(gaps(studio, STUDIO_ROWS)).toEqual(complete)
  for (const [name, row] of Object.entries(STUDIO_ROWS))
    if ('test' in row) expect(existsSync(row.test), name).toBe(true)
})
it.each(only(STUDIO_ROWS, 'none', 'dev'))('Studio: %s', async (name, row) => {
  const touched: string[] = []
  const studio = await studioOver({ environment: root, files: nowhere(touched) })
  const reply = await studio.call(name, (row as { dev: object }).dev)
  expect(reply).toMatchObject({ ok: true })
  expect(touched).toEqual([])
  // Gegenprobe: Mit derselben Verbindung fällt ein Werkzeug auf, das eine Datei liest.
  await studio.call('open_dev_browser').catch(() => undefined)
  expect(touched).toEqual(['files.readText'])
})

it.each(only(STUDIO_ROWS, 'none', 'input'))('Studio: %s', async (name, row) => {
  const operation = ecsOperations.find(({ tool }) => tool === name)!
  const { input = { record } } = row as { input: unknown }
  expect(await callEcs(operation.id, input)).not.toHaveProperty('reason')
})

it.each(only(STUDIO_ROWS, 'rule', 'probe'))('Studio: %s', LIMIT, async (_name, row) => {
  expect(await probe((row as { probe: ProbeEntry }).probe)).toEqual([])
})
