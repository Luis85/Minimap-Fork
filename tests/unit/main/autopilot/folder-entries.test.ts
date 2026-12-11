import { describe, expect, it, vi } from 'vitest'
import { folderEntries } from '@src/main/autopilot/folder-entries'
import type { AppData } from '@src/main/ports/app-data'

describe('Ein Eintrag je Ordner in den App-Daten', () => {
  it('liest und ändert nur den Eintrag des Ordners, unter Windows ohne Groß und klein', () => {
    let stored: unknown = { 'c:/anderer': 1, 'c:/repo': { a: 1 } }
    const appData: AppData = {
      read: () => stored,
      setKey: vi.fn(),
      update: (_file, change) => {
        stored = change(stored)
      }
    }
    const entries = folderEntries(appData, 'autopilot.json', { platform: 'win32', log: { error: vi.fn() }, name: 'x' })

    expect(entries.read('C:\\Repo')).toEqual({ a: 1 })
    entries.update('C:\\Repo', (entry) => ({ ...(entry as object), b: 2 }))
    expect(stored).toEqual({ 'c:/anderer': 1, 'c:/repo': { a: 1, b: 2 } })
  })

  it('wirft nie: Lesen ergibt nichts, Schreiben bleibt aus, beides steht im Protokoll', () => {
    const error = vi.fn()
    const broken: AppData = {
      read: () => {
        throw new Error('kaputt')
      },
      setKey: vi.fn(),
      update: () => {
        throw new Error('voll')
      }
    }
    const entries = folderEntries(broken, 'autopilot.json', { platform: 'posix', log: { error }, name: 'x' })

    expect(entries.read('/repo')).toBeUndefined()
    entries.update('/repo', () => 1)
    expect(error.mock.calls.map(([name]) => name)).toEqual(['x.read', 'x.write'])
  })
})
