import { describe, expect, it, vi } from 'vitest'
import { createRunsStore } from '@src/main/autopilot/runs-store'
import type { AppData } from '@src/main/ports/app-data'
import { MAX_RUNS, type AutopilotRun } from '@src/shared/autopilot/runs'
import { sid } from '@tests/fakes/session-id'

function memoryAppData(initial: Record<string, unknown> = {}) {
  const files = new Map<string, unknown>(Object.entries(initial))
  const appData: AppData = {
    read: (file) => structuredClone(files.get(file)),
    setKey: vi.fn(),
    update: vi.fn((file, change) => {
      files.set(file, structuredClone(change(structuredClone(files.get(file)))))
    })
  }
  return { appData, files }
}

const run = (start: number, fields: Partial<AutopilotRun> = {}): AutopilotRun => ({
  ticket: '.scratch/f/issues/01-t.md',
  sessionId: sid('s-01'),
  start,
  result: 'running',
  ...fields
})

describe('Verlauf der Läufe im Benutzerdatenordner', () => {
  it('schreibt je Ordner unter seinem Schlüssel in autopilot-runs.json und liest es wieder', () => {
    const { appData, files } = memoryAppData({ 'autopilot-runs.json': { 'c:/anderer': [run(1)] } })
    const store = createRunsStore(appData, { error: vi.fn() }, 'win32')
    store.update('C:\\Repo', (runs) => [...runs, run(5)])
    expect(files.get('autopilot-runs.json')).toEqual({ 'c:/anderer': [run(1)], 'c:/repo': [run(5)] })
    expect(store.runs('C:\\Repo')).toEqual([run(5)])
  })

  it('schreibt nicht, wenn sich nichts ändert', () => {
    const { appData } = memoryAppData({ 'autopilot-runs.json': { '/repo': [run(1)] } })
    const store = createRunsStore(appData, { error: vi.fn() }, 'posix')
    store.update('/repo', (runs) => runs)
    expect(appData.update).not.toHaveBeenCalled()
  })

  it('begrenzt beim Schreiben auf die letzten Einträge', () => {
    const { appData } = memoryAppData()
    const store = createRunsStore(appData, { error: vi.fn() }, 'posix')
    store.update('/repo', () => Array.from({ length: MAX_RUNS + 3 }, (_, at) => run(at)))
    const runs = store.runs('/repo')
    expect(runs).toHaveLength(MAX_RUNS)
    expect(runs[0]?.start).toBe(3)
  })

  it('liest eine ungültige oder nicht lesbare Datei als leeren Verlauf', () => {
    const log = { error: vi.fn() }
    const broken = memoryAppData({ 'autopilot-runs.json': { '/repo': 'kaputt' } })
    expect(createRunsStore(broken.appData, log, 'posix').runs('/repo')).toEqual([])
    const unreadable: AppData = {
      read: () => {
        throw new Error('EACCES')
      },
      setKey: vi.fn(),
      update: vi.fn()
    }
    expect(createRunsStore(unreadable, log, 'posix').runs('/repo')).toEqual([])
    expect(log.error).toHaveBeenCalledWith('autopilot.runs.read', expect.any(Error))
  })

  it('hält ein gescheitertes Schreiben im Protokoll fest, statt zu werfen', () => {
    const log = { error: vi.fn() }
    const failing: AppData = {
      read: () => undefined,
      setKey: vi.fn(),
      update: () => {
        throw new Error('ENOSPC')
      }
    }
    expect(() => createRunsStore(failing, log, 'posix').update('/repo', () => [run(1)])).not.toThrow()
    expect(log.error).toHaveBeenCalledWith('autopilot.runs.write', expect.any(Error))
  })
})
