import { expect, it } from 'vitest'
import { jsonAgentActivations } from '@src/main/adapters/app-data/agent-activations'
import { absolutePath } from '@src/shared/brands'
import { memoryAppData } from '@tests/fakes/app-data'

it('trennt Ordner nach ihrem Hash, beachtet die Plattform und schützt beschädigte Dateien', () => {
  const { appData, files } = memoryAppData()
  const records = jsonAgentActivations(appData, 'win32')
  const folder = absolutePath('C:/Projekt')
  const value = { format: 1, agents: [] }
  expect(records.update(folder, () => value)).toEqual({ ok: true })
  expect(records.read(absolutePath('c:\\projekt'))).toEqual({ ok: true, value })
  expect(records.read(absolutePath('C:/Projekt-Kopie'))).toEqual({ ok: true, value: undefined })
  expect([...files.keys()]).toEqual([expect.stringMatching(/^agent-activations-[0-9a-f]{64}\.json$/)])
  expect(appData.update).toHaveBeenCalledWith(expect.any(String), expect.any(Function), { onCorrupt: 'preserve' })
})
