/** Die Windows-Prüfung mit den Feldern der CIM-Aufnahme, auch auf anderen Systemen. */
import { expect, it, vi } from 'vitest'
import { programsInPackage } from '@src/main/adapters/electron-updater/windows-processes'
import { ownUpdateProcesses } from '@src/main/adapters/electron/update-processes'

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

it('lässt nur die eigenen GPU- und Netzwerkprozesse mit derselben Programmdatei aus', () => {
  const processes = [owner, { ...owner, ProcessId: 11 }, { ...owner, ProcessId: 12 }]
  expect(programsInPackage({ files, processes }, app, owner.ProcessId, [7, 11, 12])).toEqual([])
  const other = { ...owner, ProcessId: 13 }
  expect(programsInPackage({ files, processes: [...processes, other] }, app, owner.ProcessId, [7, 11, 12])).toEqual([
    'Minimap.exe'
  ])
})

it('zählt den gleichnamigen Agentenserver im Unterordner auch bei einer wiederverwendeten PID', () => {
  const agent = {
    ProcessId: 11,
    Name: 'minimap.exe',
    ExecutablePath: 'C:\\Programme\\Minimap\\resources\\bin\\minimap.exe'
  }
  expect(programsInPackage({ files, processes: [owner, agent, helper] }, app, owner.ProcessId, [11, 9])).toEqual([
    helper.Name,
    agent.Name
  ])
})

it('erkennt die eigene Anwendung über den 8.3-Pfad und einen Helfer über eine Junction', () => {
  const short = 'C:\\PROGRA~1\\Minimap\\Minimap.exe'
  const junction = 'D:\\Verweis\\resources\\bin\\MINIMA~1.EXE'
  const canonical = (path: string) => (path === short ? app : path === junction ? helper.ExecutablePath : path)
  const aliased = { ...helper, Name: 'MINIMA~1.EXE', ExecutablePath: junction }
  expect(programsInPackage({ files, processes: [owner, aliased] }, short, owner.ProcessId, [], canonical)).toEqual([
    helper.Name
  ])
  expect(programsInPackage({ files, processes: [owner, aliased] }, app, owner.ProcessId, [], canonical)).toEqual([
    helper.Name
  ])
})

it('gibt eine unauflösbare mögliche Paketdatei nicht zum Beenden frei', () => {
  const blocked = 'D:\\Verweis\\resources\\bin\\minimap-inbox.exe'
  const canonical = (path: string) => (path === blocked ? undefined : path)
  expect(
    programsInPackage(
      { files, processes: [owner, { ...helper, ExecutablePath: blocked }] },
      app,
      owner.ProcessId,
      [],
      canonical
    )
  ).toBeUndefined()
})

const metrics = vi.hoisted(() => vi.fn())
vi.mock('electron', () => ({ app: { getAppMetrics: metrics } }))

it('fragt die PIDs der eigenen Electron-Instanz für jede Prüfung neu ab', () => {
  metrics
    .mockReturnValueOnce([
      { pid: 7, type: 'Browser' },
      { pid: 11, type: 'GPU' },
      { pid: 12, type: 'Utility', serviceName: 'network.mojom.NetworkService' }
    ])
    .mockReturnValueOnce([{ pid: 7, type: 'Browser' }])
  expect(ownUpdateProcesses()).toEqual([7, 11, 12])
  expect(ownUpdateProcesses()).toEqual([7])
})
