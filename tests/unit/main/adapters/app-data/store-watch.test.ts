// Jeder Zugriff auf eine Datei der App trägt den Namen seines Bestands; langsame und große melden sich (remote-control/381).
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { watchStores } from '@src/main/adapters/app-data/store-watch'
import { processLog } from '@src/main/diagnostics'
import { APP_FILES, type AppFile } from '@src/main/ports/app-data'
import { storeOf } from '@src/main/ports/app-data-stores'

const ID = '7c3828148ef371e5496c1fac306f04c9'
const SERIES: AppFile[] = [
  `inbox-roles-${ID}.json`,
  `inbox-access-${ID}.json`,
  `inbox-setup-${ID}.json`,
  `inbox-stop-${ID}.json`,
  `inbox-history-${ID}.json`,
  `cost-book-${ID}.json`,
  'settings-before-3.json',
  `markdown-history/${ID}/index.json`,
  `markdown-history/${ID}/v-${ID}.json`,
  `extension-data/${ID}/settings.json`,
  `extension-data/${ID}/data.json`
]
const log = { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }
beforeEach(() => vi.clearAllMocks())

describe('Namen der Bestände', () => {
  it.each([...Object.values(APP_FILES), ...SERIES])('%s bekommt einen Namen ohne Pfad und Kennung', (file) => {
    const { name } = storeOf(file)
    expect(name).toMatch(/^[a-z]+(-[a-z]+)*$/)
    expect(name).not.toBe('unknown')
    expect(file.startsWith(name)).toBe(true)
  })
})

describe('Dateien auf der Platte', () => {
  let folder: string
  let names: string[]
  const during = <T>(name: string, run: () => T): T => {
    names.push(name)
    return run()
  }
  const open = () => createAppData((file) => join(folder, file.replaceAll('/', '_')), { ...log, during })
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'minimap-store-watch-'))
    names = []
  })
  afterEach(() => rmSync(folder, { recursive: true, force: true }))

  it('benennt Lesen, Ändern und Setzen eines Schlüssels je einmal, für jeden Bestand', () => {
    const data = open()
    for (const file of [...Object.values(APP_FILES), ...SERIES]) {
      names = []
      data.setKey(file, 'a', 1)
      data.update(file, () => ({ b: 2 }), { onCorrupt: 'preserve' })
      expect(data.read(file)).toEqual({ ok: true, value: { b: 2 } })
      const store = storeOf(file).name
      expect(names).toEqual([`store.${store}.write`, `store.${store}.write`, `store.${store}.read`])
    }
    expect(log.warn).not.toHaveBeenCalledWith('app-data.large', expect.anything())
  })

  it('steht mit dem Protokoll des Prozesses in der Aufzeichnung der Leistung', () => {
    const { log: own, mainThread } = processLog(undefined, undefined, {}, false)
    const work = vi.fn(mainThread.during)
    createAppData((file) => join(folder, file), { ...own, during: work }).setKey(APP_FILES.prices, 'a', 1)
    expect(own.during).toBe(mainThread.during)
    expect(work.mock.calls.map(([name]) => name)).toEqual(['store.prices.write'])
  })

  it('meldet eine zu große Datei einmal je Richtung, ohne Pfad und Inhalt', () => {
    const data = open()
    const file: AppFile = `cost-book-${ID}.json`
    for (let i = 0; i < 3; i++) data.setKey(file, 'geheim', 'x'.repeat(4_000_001))
    data.read(file)
    const large = log.warn.mock.calls.filter(([operation]) => operation === 'app-data.large')
    expect(large).toEqual([
      ['app-data.large', { store: 'cost-book', action: 'write', bytes: expect.any(Number) }],
      ['app-data.large', { store: 'cost-book', action: 'read', bytes: expect.any(Number) }]
    ])
    expect(JSON.stringify(log.warn.mock.calls)).not.toMatch(/geheim|xxx|7c38/)
  })

  it('misst jeden Bestand an dem, womit er wächst: Einstellungen fallen früher auf als Sessions', () => {
    const data = open()
    for (const file of [APP_FILES.prices, APP_FILES.startedFrom]) data.setKey(file, 'a', 'x'.repeat(300_000))
    const large = log.warn.mock.calls.filter(([operation]) => operation === 'app-data.large')
    expect(large.map(([, { store }]) => store)).toEqual(['prices'])
  })

  it.each([`cost-book-${ID}.json`, APP_FILES.interactions] as const)(
    '%s: liest den alten, eingerückten Bestand und schreibt ihn ohne Einrückung',
    (file) => {
      const old = { version: 1, sessions: { a: { kosten: [1, 2, 3], namen: ['Übersicht'] } } }
      const path = join(folder, file)
      writeFileSync(path, JSON.stringify(old, null, 2))
      const before = readFileSync(path).length
      const data = open()
      expect(data.read(file)).toEqual({ ok: true, value: { sessions: old.sessions } })
      data.setKey(file, 'neu', true)
      expect(readFileSync(path, 'utf8')).toBe(JSON.stringify({ ...old, neu: true }))
      expect(readFileSync(path).length).toBeLessThan(before)
    }
  )
})

describe('langsame Zugriffe', () => {
  const file = APP_FILES.reviewTimes
  let at = 0
  const taking = (ms: number) => () => {
    at += ms
    return 'Wert'
  }
  const line = (action: string, ms: number) => ['app-data.slow', { store: 'review-times', action, ms }]

  it('stehen ab 0,1 s im Protokoll, höchstens alle zehn Minuten je Bestand und Richtung', () => {
    const watch = watchStores(log, () => at)
    expect(watch.during(file, 'read', taking(100))).toBe('Wert')
    expect(log.warn).not.toHaveBeenCalled()
    for (let i = 0; i < 5; i++) watch.during(file, 'read', taking(120))
    watch.during(file, 'write', taking(300))
    expect(log.warn.mock.calls).toEqual([line('read', 120), line('write', 300)])
    at += 10 * 60_000
    watch.during(file, 'read', taking(150))
    expect(log.warn.mock.lastCall).toEqual(line('read', 150))
  })

  it('melden sich auch, wenn der Zugriff scheitert, und reichen den Fehler weiter', () => {
    const watch = watchStores(log, () => at)
    const failing = () => {
      at += 200
      throw new Error('Platte')
    }
    expect(() => watch.during(file, 'write', failing)).toThrow('Platte')
    expect(log.warn.mock.calls).toEqual([line('write', 200)])
  })

  it('brauchen kein Protokoll', () => {
    expect(watchStores(undefined, () => at).during(file, 'read', taking(500))).toBe('Wert')
  })
})
