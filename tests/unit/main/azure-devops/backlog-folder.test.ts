import { expect, it } from 'vitest'
import { createBacklogFolder } from '@src/main/azure-devops/backlog-folder'
import { nord, range, root, setUp } from './backlog.testutil'

it('viele Dateien belegen den Prozess nicht am Stück: Zwischen je zweien kommt anderes dran (azure-devops/03)', async () => {
  const setting = await setUp()
  await setting.fetch()
  for (const id of range(100)) await setting.put(id, setting.text(1).replace('id: 1\n', `id: ${id}\n`))
  let turns = 0
  let reading = true
  const other = (): void => {
    turns++
    if (reading) setImmediate(other)
  }
  setImmediate(other)
  const items = await createBacklogFolder(setting.files).all(root, nord)
  reading = false
  expect(items).toHaveLength(100)
  expect(turns).toBeGreaterThanOrEqual(99)
})
