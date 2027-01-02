// `npm run server:debug`: Protokoll auswerten, lauschen, messen und der Aufruf. Der Server ist nachgebaut.
import { mkdirSync, mkdtempSync, renameSync, rmSync, symlinkSync, writeFileSync, appendFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished } from 'vitest'
import { callFrom, profileFolder } from '../../../scripts/server-debug/aufruf.ts'
import { measurementText, reportText } from '../../../scripts/server-debug/ausgabe.ts'
import { followLog } from '../../../scripts/server-debug/folgen.ts'
import { measurementIn, measurementOf, stepper, type Step } from '../../../scripts/server-debug/messung.ts'
import { entriesIn, entryIn, lastStart, reportOf } from '../../../scripts/server-debug/protokoll.ts'
import { isAgent, phonesIn, readServer, type Reading, type ServerState } from '../../../scripts/server-debug/prozess.ts'
import { sessionOn } from '../../../scripts/server-debug/sitzung.ts'
import { createWatch, LIMITS } from '../../../scripts/server-debug/waechter.ts'

const START = Date.parse('2026-12-29T12:00:00.000Z')
const line = (second: number, operation: string, fields: object = {}, level = 'info'): string =>
  JSON.stringify({ at: new Date(START + second * 1000).toISOString(), level, operation, ...fields })
const stall = (second: number, ms: number, cpuMs: number, during: string[]): string =>
  line(second, 'main-thread.blocked', { ms, cpuMs, during }, 'warn')

function folder(): string {
  const path = mkdtempSync(join(tmpdir(), 'minimap-server-debug-'))
  onTestFinished(() => rmSync(path, { recursive: true, force: true }))
  return path
}

describe('Protokoll', () => {
  const LOG = [
    line(0, 'app.start'),
    line(1, 'app.quit'),
    line(2, 'app.start'),
    stall(3, 1200, 1100, ['chats.save', 'board.read']),
    line(4, 'app.start'),
    stall(5, 2000, 100, ['board.read']),
    line(6, 'Git lesen', { message: 'kaputt\n  im Detail' }, 'error'),
    line(7, 'Git lesen', { message: 'kaputt\n  anders' }, 'error'),
    '{"at":"2026-12-29T12:0'
  ].join('\n')

  it('zählt Starts, Abbrüche, Stillstände und Fehler', () => {
    const report = reportOf(entriesIn(LOG), START)
    expect(report.starts).toHaveLength(3)
    expect(report.afterCrash).toEqual([START + 4000])
    expect(report.stalls).toMatchObject({ count: 2, totalMs: 3200 })
    expect(report.stalls.longest[0]).toMatchObject({ ms: 2000, during: ['board.read'] })
    expect(report.stalls.operations).toEqual([
      { name: 'board.read', count: 2, ms: 3200 },
      { name: 'chats.save', count: 1, ms: 1200 }
    ])
    expect(report.problems).toEqual([
      { level: 'error', operation: 'Git lesen', count: 2, last: START + 7000, message: 'kaputt' }
    ])
  })

  it('erkennt einen Abbruch auch, wenn der abgebrochene Lauf vor dem Zeitraum begann', () => {
    const entries = entriesIn(LOG)
    expect(lastStart(entries)).toBe(START + 4000)
    expect(reportOf(entries, START + 4000).afterCrash).toEqual([START + 4000])
  })

  it('nennt im Text, ob der Prozess rechnete oder wartete', () => {
    const text = reportText(reportOf(entriesIn(LOG), START), START)
    expect(text).toContain('2 s, der Prozess wartete: board.read')
    expect(text).toContain('1,2 s, der Prozess rechnete: chats.save, board.read')
    expect(text).toContain('Davor ohne geordnetes Ende')
  })

  it.each(['', 'Text', 'null', '{"at":"gestern","operation":"x"}', '{"at":"2026-12-29T12:00:00Z"}'])(
    'übergeht „%s“',
    (text) => expect(entryIn(text)).toBeUndefined()
  )

  it('nimmt eine Zeile ohne Stufe als Fehler', () => {
    expect(entryIn('{"at":"2026-12-29T12:00:00Z","operation":"x"}')?.level).toBe('error')
  })
})

describe('Wächter', () => {
  const heard = (text: string, limits = LIMITS): string | undefined => createWatch(limits).heard(entryIn(text)!)
  const saw = (watch: ReturnType<typeof createWatch>, steps: Partial<Step>[]): string[] =>
    steps.flatMap((step, index) => watch.saw({ at: START + index * 10_000, ...step }))

  it('meldet Stillstände erst ab der Schwelle', () => {
    const text = stall(0, 1500, 1400, [])
    expect(heard(text)).toMatch(/^STILLSTAND .* 1,5 s, der Prozess rechnete: ohne Namen$/)
    expect(heard(text, { ...LIMITS, stallMs: 2000 })).toBeUndefined()
  })

  it('meldet Start, Ende, Warnung und Fehler, sonst nichts', () => {
    expect(heard(line(0, 'app.start'))).toMatch(/^START/)
    expect(heard(line(0, 'app.quit'))).toMatch(/^ENDE .* geordnet$/)
    expect(heard(line(0, 'chats', { reason: 'storage' }, 'warn'))).toMatch(/^WARNUNG .* chats: storage$/)
    expect(heard(line(0, 'chats', {}, 'error'))).toMatch(/^FEHLER .* chats$/)
    expect(heard(line(0, 'window.open'))).toBeUndefined()
  })

  it('meldet Dauerlast einmal und einmal ihr Ende', () => {
    const loads = [90, 95, 99, 90, 90, 10, 10]
    const said = saw(
      createWatch(),
      loads.map((load) => ({ load, memoryMb: 500 }))
    )
    expect(said).toHaveLength(2)
    expect(said[0]).toContain('seit 30 s über 80 %')
    expect(said[1]).toContain('LAST VORBEI')
  })

  it('eine kurze Spitze ist keine Dauerlast', () => {
    expect(
      saw(
        createWatch(),
        [90, 90, 10, 90, 90].map((load) => ({ load, memoryMb: 500 }))
      )
    ).toEqual([])
  })

  it('meldet knappen Speicher nicht im Wechsel', () => {
    const said = saw(
      createWatch(),
      [900, 590, 620, 590, 800].map((freeMb) => ({ freeMb, memoryMb: 500 }))
    )
    expect(said.map((text) => text.split(' ')[1])).toEqual(['KNAPP', 'WIEDER'])
  })

  it('meldet, dass der Server weg und wieder da ist, je einmal', () => {
    const said = saw(createWatch(), [{ memoryMb: 1 }, {}, {}, { memoryMb: 1 }])
    expect(said.map((text) => text.slice(0, 10))).toEqual(['SERVER WEG', 'SERVER DA '])
  })
})

describe('Messung', () => {
  const reading = (cpuMs: number, pid = 7): { value: Reading } => ({
    value: { pid, cpuMs, memoryMb: 500, phones: 2, agents: 1, freeMb: 3000 }
  })

  it('rechnet die Last zwischen zwei Blicken aus, nicht über einen Neustart hinweg', () => {
    const step = stepper()
    const loads = [
      step(0, reading(0)),
      step(5000, reading(2500)),
      step(10_000, reading(100, 8)),
      step(15_000, { reason: 'not-running' }),
      step(20_000, reading(5000, 8)),
      step(25_000, reading(10_000, 8))
    ].map(({ load }) => load)
    expect(loads).toEqual([undefined, 50, undefined, undefined, undefined, 100])
  })

  it('fasst Schritte und Stillstände zusammen, speichert und vergleicht', () => {
    const steps: Step[] = [
      { at: 1, load: 20, memoryMb: 500, phones: 1, agents: 0, freeMb: 3000 },
      { at: 2, load: 90, memoryMb: 900, phones: 4, agents: 2, freeMb: 1000 },
      { at: 3 }
    ]
    const measured = measurementOf(steps, [{ ms: 1500 }, { ms: 1000 }], { from: START, to: START + 15_000 })
    expect(measured).toMatchObject({
      steps: 2,
      away: 1,
      meanLoad: 55,
      highestLoad: 90,
      over40: 1,
      over80: 1,
      highestMemoryMb: 900,
      lowestFreeMb: 1000,
      stalls: 2,
      stallMs: 2500,
      longestStallMs: 1500
    })
    const earlier = measurementIn(JSON.stringify({ ...measured, meanLoad: 30 }))
    expect(measurementText(measured, earlier)).toContain('| Last im Mittel | 30 % | 55 % |')
    expect(measurementText(measured).split('\n')[1]).toBe('| --- | --- |')
  })

  it('bleibt ohne einen einzigen Schritt bei Null', () => {
    expect(measurementOf([], [], { from: 0, to: 0 })).toMatchObject({ steps: 0, meanLoad: 0, lowestFreeMb: 0 })
  })

  it.each(['', 'null', '{"from":1}'])('nimmt „%s“ nicht als Messung', (text) =>
    expect(measurementIn(text)).toBeUndefined()
  )
})

describe('Prozess', () => {
  it('zählt nur bestehende Verbindungen zu den Ports von Remote Control', () => {
    const row = (port: number, state: string): string =>
      `   0: 3CB2A8C0:${port.toString(16).toUpperCase()} 0AB2A8C0:C350 ${state} 00000000:00000000`
    const tcp = ['  sl  local_address', row(47831, '01'), row(47832, '01'), row(47831, '0A'), row(443, '01'), ''].join(
      '\n'
    )
    expect(phonesIn(tcp)).toBe(2)
  })

  it.each([
    ['/home/a/.local/bin/claude\0-p\0', true],
    ['codex\0app-server\0', true],
    ['git\0log\0--author=claude\0x', false],
    ['/opt/minimap\0--type=renderer\0/x/claude\0', false]
  ])('erkennt Agenten an ihrem Programm: %j', (command, expected) => expect(isAgent(command)).toBe(expected))

  function server(command: string): { profile: string; proc: string } {
    const [profile, proc] = [folder(), folder()]
    symlinkSync('mein-rechner-42', join(profile, 'SingletonLock'))
    mkdirSync(join(proc, '42/task/42'), { recursive: true })
    mkdirSync(join(proc, '42/net'))
    mkdirSync(join(proc, '43'))
    writeFileSync(join(proc, '42/task/42/stat'), '42 (electron (x) y) S 1 1 1 0 -1 0 0 0 0 0 300 200 0 0')
    writeFileSync(join(proc, '42/task/42/children'), '43 44 ')
    writeFileSync(join(proc, '42/cmdline'), command)
    writeFileSync(join(proc, '42/status'), 'Name:\telectron\nVmRSS:\t  512000 kB\n')
    writeFileSync(join(proc, '43/cmdline'), 'claude\0-p\0')
    return { profile, proc }
  }

  it('findet den Server über das Schloss des Profils', () => {
    const { profile, proc } = server('/x/electron\0--serve-remote\0')
    expect(readServer(profile, 'linux', proc)).toMatchObject({
      value: { pid: 42, cpuMs: 5000, memoryMb: 500, phones: 0, agents: 1 }
    })
  })

  it('hält ein anderes Programm mit derselben Nummer nicht für den Server', () => {
    const { profile, proc } = server('/usr/bin/vim\0')
    expect(readServer(profile, 'linux', proc)).toEqual({ reason: 'not-running' })
  })

  it('sagt, wenn keiner läuft oder das System keine Werte gibt', () => {
    expect(readServer(folder(), 'linux')).toEqual({ reason: 'not-running' })
    expect(readServer(folder(), 'win32')).toEqual({ reason: 'not-measurable' })
  })
})

describe('Folgen', () => {
  it('gibt nur Neues, ganze Zeilen, auch über den Wechsel der Datei hinweg', () => {
    const logs = folder()
    const [current, previous] = [join(logs, 'main.log'), join(logs, 'main.previous.log')]
    writeFileSync(current, 'alt\n')
    const added = followLog(logs)
    expect(added()).toEqual([])
    const half = Buffer.from('zwei ä\n')
    appendFileSync(current, 'eins\n')
    appendFileSync(current, half.subarray(0, 6))
    expect(added()).toEqual(['eins'])
    appendFileSync(current, half.subarray(6))
    appendFileSync(current, 'drei\n')
    renameSync(current, previous)
    expect(added()).toEqual([])
    writeFileSync(current, 'vier\n')
    expect(added()).toEqual(['zwei ä', 'drei', 'vier'])
    expect(added()).toEqual([])
  })

  it('beginnt mit einer Datei, die es noch nicht gab', () => {
    const logs = folder()
    const added = followLog(logs)
    expect(added()).toEqual([])
    writeFileSync(join(logs, 'main.log'), 'eins\n')
    expect(added()).toEqual(['eins'])
  })
})

describe('Sitzung', () => {
  const running = (cpuMs: number): ServerState => ({
    value: { pid: 7, cpuMs, memoryMb: 500, phones: 1, agents: 0, freeMb: 3000 }
  })
  /** Eine Sitzung mit gestellter Uhr; `during` geschieht bei jedem Warten. */
  function session(read: (at: number) => ServerState, during: (at: number, log: string) => void = () => undefined) {
    const logs = folder()
    const log = join(logs, 'main.log')
    writeFileSync(log, line(0, 'app.start') + '\n')
    let at = START
    const printed: string[] = []
    const made = sessionOn({
      logs,
      read: () => read(at - START),
      now: () => at,
      sleep: async (ms) => {
        at += ms
        during(at - START, log)
      },
      // Wie `console.log`: Weitere Argumente ständen mit in der Zeile.
      print: (...texts: unknown[]) => printed.push(texts.join(' '))
    })
    return { ...made, printed }
  }

  it('zeigt, wer läuft, mit Last und Protokoll', async () => {
    const { showState, printed } = session((at) => running(at / 4))
    await showState('0.1.0+abc', entriesIn(line(0, 'app.start')))
    expect(printed[0]).toBe('Server läuft, Prozess 7, Stand 0.1.0+abc')
    expect(printed[1]).toContain('Hauptthread 25 %')
    expect(printed[2]).toContain('Stillstände ab 1 s: 0')
  })

  it('zeigt das Protokoll auch ohne Server', async () => {
    const { showState, printed } = session(() => ({ reason: 'not-running' }))
    await showState('x', [])
    expect(printed[0]).toBe('Kein Server läuft auf diesem Profil.')
    expect(printed).toHaveLength(2)
  })

  it('lauscht bis zum Ende der Zeit und meldet Protokoll und Prozess', async () => {
    const { listen, printed } = session(
      (at) => (at > 20_000 ? { reason: 'not-running' } : running(0)),
      (at, log) => at === 10_000 && appendFileSync(log, stall(10, 6000, 6000, ['chats.save']) + '\n')
    )
    await listen({ minutes: 1, once: false, stallMs: 1000 })
    expect(printed.map((text) => text.split(' ').slice(0, 2).join(' '))).toEqual([
      'LAUSCHT höchstens',
      expect.stringMatching(/^STILLSTAND/),
      'SERVER WEG',
      'ENDE DER'
    ])
  })

  it('endet auf Wunsch mit dem ersten Ereignis; ohne Server beim Andocken heißt es nicht „weg“', async () => {
    const { listen, printed } = session(() => ({ reason: 'not-running' }))
    await listen({ minutes: 60, once: true, stallMs: 1000 })
    expect(printed).toEqual([expect.stringMatching(/^LAUSCHT/), expect.stringMatching(/^KEIN SERVER [\d:]+$/)])
  })

  it('lauscht ohne Werte des Prozesses nur am Protokoll und sagt es', async () => {
    const { listen, printed } = session(() => ({ reason: 'not-measurable' }))
    await listen({ minutes: 1, once: false, stallMs: 1000 })
    expect(printed).toEqual([expect.stringContaining('nur unter Linux'), 'ENDE DER ZEIT'])
  })

  it('misst Last und Stillstände', async () => {
    const { measure } = session(
      (at) => running(at / 2),
      (at, log) => at === 30_000 && appendFileSync(log, stall(30, 1500, 1500, []) + '\n')
    )
    expect(await measure(1)).toMatchObject({ value: { steps: 12, meanLoad: 50, away: 0, stalls: 1, stallMs: 1500 } })
  })

  it('misst nicht ohne Server', async () => {
    expect(await session(() => ({ reason: 'not-running' })).measure(1)).toEqual({ reason: 'not-running' })
  })
})

describe('Aufruf', () => {
  const call = (...args: string[]) => callFrom(args, '/profil', START)

  it('hat je Befehl Vorgaben', () => {
    expect(call('lauschen')).toEqual({
      command: 'lauschen',
      profile: '/profil',
      minutes: 60,
      once: false,
      stallMs: 1000
    })
    expect(call('messen', '--minuten=8', '--vergleich=a.json')).toMatchObject({ minutes: 8, compare: 'a.json' })
    expect(call('lauschen', '--einmal', '--ab=5000', '--profil=x')).toMatchObject({
      once: true,
      stallMs: 5000,
      profile: 'x'
    })
  })

  it('versteht Zeiträume', () => {
    expect(call('auswerten', '--seit=30m')?.since).toBe(START - 1_800_000)
    expect(call('auswerten', '--seit=2h')?.since).toBe(START - 7_200_000)
    expect(call('auswerten', '--seit=2026-12-29T12:00:00Z')?.since).toBe(START)
    expect(call('auswerten')?.since).toBeUndefined()
  })

  it.each([
    [],
    ['toString'],
    ['stand', '--minuten=5'],
    ['lauschen', '--minuten=0'],
    ['lauschen', '--minuten=ewig'],
    ['lauschen', '--einmal=ja'],
    ['messen', '--vergleich'],
    ['auswerten', '--seit=gestern'],
    ['auswerten', 'alles']
  ])('lehnt ab: %j %j', (...args) => expect(call(...args.filter((arg) => arg !== undefined))).toBeUndefined())

  it('kennt den Ort des Profils je System', () => {
    expect(profileFolder('linux', {}, '/h')).toBe(join('/h', '.config', 'Minimap'))
    expect(profileFolder('linux', { XDG_CONFIG_HOME: '/c' }, '/h')).toBe(join('/c', 'Minimap'))
    expect(profileFolder('darwin', {}, '/h')).toBe(join('/h', 'Library/Application Support/Minimap'))
    expect(profileFolder('win32', { APPDATA: '/r' }, '/h')).toBe(join('/r', 'Minimap'))
  })
})
