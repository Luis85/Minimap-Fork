import { describe, expect, it } from 'vitest'
import { APP_FILES } from '@src/main/ports/app-data'
import { failingAppData, memoryAppData } from '@tests/fakes/app-data'

describe('App-Daten im Speicher (Fake) verhalten sich wie der Adapter', () => {
  it('setzt Schlüssel und lässt die übrigen stehen; undefined entfernt einen', () => {
    const { appData } = memoryAppData()
    appData.setKey(APP_FILES.newSession, '/a', { folder: '' })
    appData.setKey(APP_FILES.newSession, '/b', { folder: 'x' })
    appData.setKey(APP_FILES.newSession, '/a', undefined)
    expect(appData.read(APP_FILES.newSession)).toEqual({ '/b': { folder: 'x' } })
  })

  it('ändert die Datei mit update aus ihrem Inhalt; ohne Datei ist er undefined', () => {
    const { appData } = memoryAppData()
    appData.update(APP_FILES.environments, (current) => {
      expect(current).toBeUndefined()
      return { entries: [1] }
    })
    expect(appData.read(APP_FILES.environments)).toEqual({ entries: [1] })
  })

  it('gibt Kopien: Wer das Gelesene ändert, ändert die Datei nicht', () => {
    const { appData, files } = memoryAppData({ 'autopilot.json': { '/repo': { on: true } } })
    const read = appData.read(APP_FILES.autopilot) as Record<string, unknown>
    read['/repo'] = { on: false }
    appData.update(APP_FILES.autopilot, (current) => {
      ;(current as Record<string, unknown>)['/x'] = 1
      return { '/repo': { on: true } }
    })
    expect(files.get(APP_FILES.autopilot)).toEqual({ '/repo': { on: true } })
  })

  it('wirft beim Lesen oder Schreiben, wenn der Fake scheitern soll', () => {
    const broken = failingAppData({ read: new Error('EACCES'), write: new Error('ENOSPC') })
    expect(() => broken.read(APP_FILES.settings)).toThrow('EACCES')
    expect(() => broken.setKey(APP_FILES.settings, 'k', 1)).toThrow('ENOSPC')
    expect(() => broken.update(APP_FILES.settings, () => ({}))).toThrow('ENOSPC')
  })
})
