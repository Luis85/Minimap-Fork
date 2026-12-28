/** Die Windows-Prüfung mit den Feldern der CIM-Aufnahme, auch auf anderen Systemen. */
import { expect, it } from 'vitest'
import { programsInPackage } from '@src/main/adapters/electron-updater/windows-processes'

const app = 'C:\\Programme\\Minimap\\Minimap.exe'
const owner = { ProcessId: 7, Name: 'Minimap.exe', ExecutablePath: app }
const helper = {
  ProcessId: 9,
  Name: 'minimap-inbox.exe',
  ExecutablePath: 'c:\\Programme\\minimap\\resources\\bin\\minimap-inbox.exe'
}
const files = ['Minimap.exe', helper.Name]
const known = (...more: object[]) => programsInPackage({ files, processes: [owner, ...more] }, app, owner.ProcessId)

it('zählt Programme im Paket je Name einmal, auch in Unterordnern und bei anderer Schreibung', () => {
  expect(known(helper, { ...helper, ProcessId: 10 })).toEqual([helper.Name])
  expect(known({ ...owner, ProcessId: 11 })).toEqual(['Minimap.exe'])
})

it('lässt den eigenen Prozess, Systemprozesse und gleichnamige Programme neben dem Ordner außen vor', () => {
  expect(
    known(
      { ProcessId: 4, Name: 'System', ExecutablePath: null },
      { ...helper, ExecutablePath: 'C:\\Programme\\Minimap-Test\\minimap-inbox.exe' },
      { ...helper, ProcessId: 11, ExecutablePath: 'D:\\Programme\\Minimap\\minimap-inbox.exe' }
    )
  ).toEqual([])
})

it('hält eine unvollständige Aufnahme oder einen unlesbaren möglichen Helfer für unbekannt', () => {
  expect(known({ ...helper, ExecutablePath: null })).toBeUndefined()
  expect(known({ ProcessId: 0 })).toBeUndefined()
  expect(programsInPackage({ files, processes: [] }, app, 7)).toBeUndefined()
  expect(programsInPackage({ files: [], processes: [owner] }, app, 7)).toBeUndefined()
  expect(programsInPackage(null, app, 7)).toBeUndefined()
})
