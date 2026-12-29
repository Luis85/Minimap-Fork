/** Die Windows-Prüfung mit den Feldern der CIM-Aufnahme, auch auf anderen Systemen. */
import { expect, it, vi } from 'vitest'
import { programsInPackage, windowsProcesses } from '@src/main/adapters/electron-updater/windows-processes'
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

const started = 1_798_500_000_000
const main = { ...owner, Started: started }
const terminal = {
  ProcessId: 31,
  ParentProcessId: main.ProcessId,
  Name: 'conhost.exe',
  ExecutablePath: 'C:\\Windows\\System32\\conhost.exe',
  Started: started + 100
}
const consoleHost = {
  ProcessId: 32,
  ParentProcessId: terminal.ProcessId,
  Name: 'OpenConsole.exe',
  ExecutablePath: String.raw`C:\Programme\Minimap\resources\app.asar.unpacked\node_modules\node-pty\prebuilds\win32-x64\conpty\OpenConsole.exe`,
  Started: started + 200
}

function inTerminal(processes: object[], own: number[] = [], previous = own) {
  return programsInPackage(
    { files: [...files, consoleHost.Name], processes },
    app,
    main.ProcessId,
    own,
    undefined,
    previous
  )
}

it('erkennt nur die paketierte OpenConsole als direktes Kind der App oder einer bestätigten Electron-PID', () => {
  // CIM garantiert keine Reihenfolge und zwei Prozesse können in derselben Millisekunde starten.
  expect(inTerminal([consoleHost, { ...terminal, Started: consoleHost.Started }, main])).toEqual([consoleHost.Name])
  expect(inTerminal([main, { ...consoleHost, ParentProcessId: main.ProcessId }])).toEqual([])
  const closing = {
    files: [...files, consoleHost.Name],
    processes: [main, { ...consoleHost, ParentProcessId: main.ProcessId }]
  }
  expect(programsInPackage(closing, app, main.ProcessId, [], undefined, [], undefined, true)).toEqual([
    consoleHost.Name
  ])
  const electron = { ...main, ProcessId: 33, ParentProcessId: 99 }
  const chain = [main, electron, { ...consoleHost, ParentProcessId: electron.ProcessId }]
  expect(inTerminal(chain, [electron.ProcessId])).toEqual([])
  expect(inTerminal(chain, [electron.ProcessId], [])).toEqual([consoleHost.Name])
  expect(inTerminal(chain, [], [electron.ProcessId])).toEqual([main.Name, consoleHost.Name])
  expect(inTerminal(chain)).toEqual([main.Name, consoleHost.Name])
})

it('zählt OpenConsole bei fehlenden Eltern, Kreisen und ungesicherten oder neu vergebenen PIDs', () => {
  for (const chain of [
    [main, consoleHost],
    [main, { ...terminal, ParentProcessId: consoleHost.ProcessId }, consoleHost],
    [main, { ...terminal, ParentProcessId: terminal.ProcessId }, consoleHost],
    [owner, { ...consoleHost, ParentProcessId: owner.ProcessId }],
    [main, { ...consoleHost, ParentProcessId: main.ProcessId, Started: null }],
    [main, { ...consoleHost, ParentProcessId: main.ProcessId, Started: started - 1 }]
  ]) {
    expect(inTerminal(chain, [electron.ProcessId], [])).toEqual([consoleHost.Name])
    expect(inTerminal(chain, [], [electron.ProcessId])).toEqual([main.Name, consoleHost.Name])
    expect(inTerminal(chain)).toEqual([consoleHost.Name])
  }
})

it('zählt fremde Konsolen und die aus dem eigenen Terminal gestartete CLI weiterhin einzeln', () => {
  const ownHost = { ...consoleHost, ParentProcessId: main.ProcessId }
  const other = { ...consoleHost, ProcessId: 34, ParentProcessId: 99 }
  expect(inTerminal([main, ownHost, other])).toEqual([consoleHost.Name])
  const wrongPath = consoleHost.ExecutablePath.replace('node-pty', 'anderes-paket')
  expect(inTerminal([main, { ...ownHost, ExecutablePath: wrongPath }])).toEqual([consoleHost.Name])
  const cli = {
    ProcessId: 35,
    ParentProcessId: consoleHost.ProcessId,
    Name: 'minimap.exe',
    ExecutablePath: 'C:\\Programme\\Minimap\\resources\\bin\\minimap.exe',
    Started: consoleHost.Started + 1
  }
  expect(inTerminal([main, ownHost, cli])).toEqual([cli.Name])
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

const crashpad = {
  ...owner,
  ProcessId: 16,
  ParentProcessId: owner.ProcessId,
  CommandLine: `"${app}" --type=crashpad-handler --database="C:\\App Data\\Crashpad"`
}

it('gibt die Windows-Prozessliste aus recheck mit offenem Terminal frei (Lauf 52427688898)', () => {
  const metricsPids = [41, 42, 43, 44] // GPU, zwei Utility-Prozesse und Renderer
  const children = metricsPids.map((ProcessId) => ({ ...main, ProcessId, ParentProcessId: main.ProcessId }))
  const processes = [{ ...main, ParentProcessId: 6 }, crashpad, ...children]
  for (const ParentProcessId of [main.ProcessId, 42]) {
    const host = { ...consoleHost, ParentProcessId }
    expect(inTerminal([...processes, host], metricsPids)).toEqual([])
    expect(inTerminal([...processes, { ...host, Name: 'other.exe' }], metricsPids)).toEqual([consoleHost.Name])
  }
})

it('erkennt den eigenen Crashpad-Prozess auch ohne Eintrag in getAppMetrics', () => {
  expect(known(crashpad)).toEqual([])
  expect(known({ ...crashpad, CommandLine: `"${app}" "--type=crashpad-handler"` }, helper)).toEqual([helper.Name])
})

it('zählt fremde Crashpad-Prozesse, andere Argumente und den Agentenserver weiter', () => {
  expect(known({ ...crashpad, ParentProcessId: 99 })).toEqual([owner.Name])
  for (const CommandLine of [
    null,
    `"${app}" --type=crashpad-handler-test`,
    `"${app}" "--note=Text --type=crashpad-handler "`,
    `"${app}" -- --type=crashpad-handler`
  ]) {
    expect(known({ ...crashpad, CommandLine })).toEqual([owner.Name])
  }
  expect(known({ ...crashpad, ExecutablePath: 'C:\\Programme\\Minimap\\resources\\bin\\minimap.exe' })).toEqual([
    'minimap.exe'
  ])
})

const execFile = vi.hoisted(() => vi.fn())
vi.mock('node:child_process', () => ({ execFile }))
vi.mock('node:fs', async (original) => ({
  ...(await original<object>()),
  realpathSync: { native: (path: string) => (path === process.execPath ? app : path) }
}))

it('liest die PIDs vor und nach CIM, damit gerade beendete und neu gestartete Kinder nicht blockieren', async () => {
  const calls: string[] = []
  const before = process.pid + 1
  const after = process.pid + 2
  const child = (ProcessId: number) => ({ ...owner, ProcessId, ParentProcessId: process.pid })
  const processes = [{ ...owner, ProcessId: process.pid }, child(before), child(after)]
  execFile.mockImplementationOnce((_file, _args, _options, done) => {
    calls.push('CIM')
    done(null, { stdout: JSON.stringify({ files, processes }) })
  })
  const running = await windowsProcesses(() => {
    calls.push('Electron')
    return calls.length === 1 ? [before] : [after]
  })
  expect(calls).toEqual(['Electron', 'CIM', 'Electron'])
  expect(running).toEqual([])
  const script = execFile.mock.calls[0]![1].at(-1)
  expect(script).toContain('ParentProcessId')
  expect(script).toContain('CreationDate')
  expect(script).toContain('Started')
  expect(script).toContain('CommandLine')
})

it('zählt eine fremde Instanz mit der früheren PID eines Electron-Kindes', () => {
  const other = { ...owner, ProcessId: 20, ParentProcessId: 123 }
  expect(
    programsInPackage({ files, processes: [owner, other] }, app, owner.ProcessId, [], undefined, [other.ProcessId])
  ).toEqual([owner.Name])
})

// Windows PowerShell, ConvertTo-Json -Compress: ohne else liefert die berechnete Spalte {}.
// Beispiel der Messung mit verkürzten Pfaden und ersetzten PIDs, der Absturzmelder hatte PID 1772.
function powershellOutput(empty: '{}' | 'null') {
  return String.raw`{"files":["Minimap.exe"],"processes":[
    {"ProcessId":${process.pid},"ParentProcessId":600,"Name":"Minimap.exe","ExecutablePath":"C:\\Programme\\Minimap\\Minimap.exe","CommandLine":${empty}},
    {"ProcessId":1772,"ParentProcessId":${process.pid},"Name":"Minimap.exe","ExecutablePath":"C:\\Programme\\Minimap\\Minimap.exe","CommandLine":"\"C:\\Programme\\Minimap\\Minimap.exe\" --type=crashpad-handler"},
    {"ProcessId":4,"ParentProcessId":0,"Name":"System","ExecutablePath":null,"CommandLine":${empty}}
  ]}`
}

function answer(stdout: string) {
  execFile.mockImplementationOnce((_file, _args, _options, done) => done(null, { stdout }))
}

it('zählt die eigene Konsole beim Beenden auch mit derselben Frist wie bei der Anzeige', async () => {
  const processes = [
    { ...main, ProcessId: process.pid },
    { ...consoleHost, ProcessId: process.pid + 1, ParentProcessId: process.pid }
  ]
  for (const closing of [false, true]) {
    answer(JSON.stringify({ files: [...files, consoleHost.Name], processes }))
    const active = await windowsProcesses(() => [], undefined, undefined, { closing, timeout: 1234 })
    expect(execFile.mock.lastCall?.[2].timeout).toBe(1234)
    expect(active).toEqual(closing ? [consoleHost.Name] : [])
  }
})

it('gibt für ausgeblendete Befehlszeilen ausdrücklich null zurück und lässt dem ersten Abruf 15 Sekunden', async () => {
  answer(powershellOutput('null'))
  const report = vi.fn()
  const onNull = vi.fn()
  expect(await windowsProcesses(() => [], report, onNull)).toEqual([])
  expect(onNull).toHaveBeenCalledExactlyOnceWith()
  expect(report).not.toHaveBeenCalled()
  const [, args, options] = execFile.mock.lastCall!
  expect(args.at(-1)).toMatch(/else\s*\{\s*\$null\s*\}/)
  expect(options.timeout).toBe(15_000)
})

it('meldet die frühere Ausgabe mit {} und andere unlesbare Antworten ohne Inhalte', async () => {
  for (const raw of [powershellOutput('{}'), 'kein JSON', '{"files":[],"processes":[]}']) {
    answer(raw)
    const report = vi.fn()
    const onNull = vi.fn()
    expect(await windowsProcesses(() => [], report, onNull)).toBeUndefined()
    expect(report).toHaveBeenCalledExactlyOnceWith('unreadable')
    expect(onNull).not.toHaveBeenCalled()
  }
})

it('wertet ein fehlendes Feld nicht als Nachweis eines ausdrücklich gesetzten null', async () => {
  answer(JSON.stringify({ files, processes: [{ ...owner, ProcessId: process.pid }] }))
  const onNull = vi.fn()
  expect(await windowsProcesses(() => [], undefined, onNull)).toEqual([])
  expect(onNull).not.toHaveBeenCalled()
})

it.each([
  [true, 'timeout'],
  [false, 'failed']
] as const)('meldet beim Abbruch (killed=%s) nur den Grund %s', async (killed, reason) => {
  const error = Object.assign(new Error(app), { killed, cmd: crashpad.CommandLine })
  execFile.mockImplementationOnce((_file, _args, _options, done) => done(error))
  const report = vi.fn()
  expect(await windowsProcesses(() => [], report)).toBeUndefined()
  expect(report).toHaveBeenCalledExactlyOnceWith(reason)
})
