/**
 * Der Entwicklermodus der Nutzer-Erweiterungen (erweiterungen/13, Q25, Q36): ein Schalter und ein Entwicklungsordner,
 * den der Nutzer ausdrücklich wählt. Nur solange beides gilt, deckt er die Ordner der Erweiterungen darin; Wurzel und
 * Benutzerordner (oder ein Ordner, der ihn enthält) lassen sich nicht wählen. Gespeichert in den Nutzerdaten.
 */
import { describe, expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { APP_FILES } from '@src/main/ports/app-data'
import { createExtensionDevelopment } from '@src/main/ipc/plugins/extension-development'
import { failingAppData, memoryAppData } from '@tests/fakes/app-data'

const home = absolutePath('/home/ada')
const project = absolutePath('/home/ada/code/kosten')

function development(initial?: unknown) {
  const memory = memoryAppData(initial === undefined ? {} : { [APP_FILES.extensionDevelopment]: initial })
  return { memory, development: createExtensionDevelopment({ data: memory.appData, home, platform: 'posix' }) }
}

describe('Entwicklermodus und Entwicklungsordner', () => {
  it('ist ohne Datei aus und ohne Ordner', () => {
    const { development: one } = development()
    expect(one.state()).toEqual({ on: false })
    expect(one.folder()).toBeUndefined()
  })

  it('deckt nur, solange der Modus an ist und ein Ordner gewählt ist', () => {
    const { development: one, memory } = development()
    expect(one.choose(project)).toEqual({ folder: project })
    expect(one.covers(`${project}/.minimap/extensions/kosten`)).toBe(false)
    expect(one.setOn(true)).toEqual({ saved: true })
    expect(one.folder()).toBe(project)
    expect(one.covers(`${project}/.minimap/extensions/kosten`)).toBe(true)
    expect(one.covers('/home/ada/code/andere/.minimap/extensions/kosten')).toBe(false)
    expect(memory.files.get(APP_FILES.extensionDevelopment)).toEqual({ on: true, folder: project })
    one.setOn(false)
    expect(one.covers(`${project}/.minimap/extensions/kosten`)).toBe(false)
    expect(one.state()).toEqual({ on: false, folder: project })
  })

  it('lässt weder Wurzel noch Benutzerordner noch einen Ordner darüber wählen', () => {
    const { development: one } = development()
    expect(one.choose(absolutePath('/'))).toEqual({ reason: 'too-broad' })
    expect(one.choose(home)).toEqual({ reason: 'too-broad' })
    expect(one.choose(absolutePath('/home'))).toEqual({ reason: 'too-broad' })
    expect(one.choose('relativ/ordner')).toEqual({ reason: 'too-broad' })
    expect(one.state()).toEqual({ on: false })
  })

  it('folgt den Pfadregeln von platform, nicht denen des Rechners (Windows)', () => {
    const memory = memoryAppData()
    const windows = createExtensionDevelopment({
      data: memory.appData,
      home: 'C:\\Users\\ada',
      platform: 'win32'
    })
    expect(windows.choose(absolutePath('D:\\'))).toEqual({ reason: 'too-broad' })
    const folder = absolutePath('C:\\Users\\ada\\code')
    expect(windows.choose(folder)).toEqual({ folder })
    windows.setOn(true)
    expect(windows.covers('c:\\users\\ada\\code\\kosten', '.minimap', 'extensions')).toBe(true)
    expect(windows.covers('C:\\Users\\ada\\andere', '.minimap', 'extensions')).toBe(false)
  })

  it('liest eine fremde oder kaputte Datei als aus', () => {
    expect(development({ on: 'ja', folder: 7 }).development.state()).toEqual({ on: false })
    expect(development({ on: true, folder: '/' }).development.folder()).toBeUndefined()
    const unreadable = createExtensionDevelopment({
      data: failingAppData({ read: new Error('EIO'), write: new Error('EIO') }),
      home,
      platform: 'posix'
    })
    expect(unreadable.state()).toEqual({ on: false })
    expect(unreadable.setOn(true)).toEqual({ reason: 'failed' })
  })
})
