import { expect, it } from 'vitest'
import { activationFile, jsonAgentActivations } from '@src/main/adapters/app-data/agent-activations'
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

it('verlangt für alte Freigaben ohne Pfad eine erneute Bestätigung und gibt den Profilpfad nicht weiter', () => {
  const { appData, files } = memoryAppData()
  const records = jsonAgentActivations(appData, 'posix')
  const root = absolutePath('/tmp/a/b')
  const name = activationFile(root, 'posix')
  const agent = { id: 'alice', revision: 'a'.repeat(64), level: 'see' }
  const value = { format: 1, folder: records.key(root), agents: [agent] }
  files.set(name, value)
  const suspended = { ...value, agents: [{ ...agent, suspended: true }] }
  expect(records.read(root)).toEqual({ ok: true, value: suspended })
  expect(
    records.update(root, (previous) => {
      expect(previous).toEqual(suspended)
      return value
    })
  ).toEqual({ ok: true })
  expect(files.get(name)).toEqual({ ...value, path: root })
  expect(records.read(root)).toEqual({ ok: true, value })
})

it.each(['/fremd', 'relativ', '/tmp/../tmp/a', '/tmp/a\0'])('schützt ungültige Zuordnungen (%s)', (path) => {
  const { appData, files } = memoryAppData()
  const records = jsonAgentActivations(appData, 'posix')
  const root = absolutePath('/tmp/a')
  const name = activationFile(root, 'posix')
  const value = { format: 1, folder: records.key(root), agents: [], path }
  files.set(name, value)
  expect(records.read(root)).toEqual({ ok: false, reason: 'corrupt' })
  expect(records.update(root, () => ({})).ok).toBe(false)
  expect(files.get(name)).toBe(value)
})
