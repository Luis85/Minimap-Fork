import { describe, expect, it, vi } from 'vitest'
import { createPrices } from '@src/main/costs'
import { APP_FILES, type AppData } from '@src/main/ports/app-data'
import { findPrice } from '@src/shared/costs/estimate'
import { builtInPrices } from '@src/shared/costs/price-file'
import { failingAppData, fakeAppData, memoryAppData } from '@tests/fakes/app-data'

const log = () => ({ info: vi.fn(), warn: vi.fn() })
const full = { input: 1, output: 2, cacheWrite5m: 3, cacheWrite1h: 4, cacheRead: 0.5 }

describe('Preise im Hauptprozess', () => {
  it('ohne prices.json gelten die eingebauten Preise, ohne Hinweis', () => {
    const prices = createPrices({ appData: memoryAppData().appData, log: log() })
    expect(prices.current()).toEqual(builtInPrices())
  })

  it('liest eigene Preise aus prices.json im Benutzerdatenordner', () => {
    const { appData } = memoryAppData({ [APP_FILES.prices]: { models: { 'claude-neu-1': full } } })
    const read = createPrices({ appData, log: log() }).current()
    expect(read.invalid).toBe(false)
    expect(findPrice(read.table, 'claude-neu-1', 'anthropic')?.own).toBe(true)
  })

  it('liest die Datei erst, wenn jemand fragt, und dann nur einmal', () => {
    const readChecked = vi.fn<AppData['readChecked']>(() => ({ ok: true, value: undefined }))
    const prices = createPrices({ appData: fakeAppData({ readChecked }), log: log() })
    expect(readChecked).not.toHaveBeenCalled()
    prices.current()
    prices.current()
    expect(readChecked).toHaveBeenCalledTimes(1)
    expect(readChecked).toHaveBeenCalledWith('prices.json')
  })

  it('meldet ungültige Einträge und schreibt sie ins Protokoll, ohne Inhalte', () => {
    const { appData } = memoryAppData({ [APP_FILES.prices]: { models: { 'claude-neu-1': { input: -1 } } } })
    const logger = log()
    expect(createPrices({ appData, log: logger }).current()).toEqual(builtInPrices({ invalid: true }))
    expect(logger.info).toHaveBeenCalledWith('prices.invalid', { reason: 'entries' })
  })

  it.each(['corrupt', 'unsupported-version'] as const)(
    'eine Datei mit Grund %s gibt die eingebauten Preise mit Hinweis',
    (reason) => {
      const logger = log()
      const appData = fakeAppData({ readChecked: () => ({ ok: false, reason }) })
      expect(createPrices({ appData, log: logger }).current()).toEqual(builtInPrices({ invalid: true }))
      expect(logger.info).toHaveBeenCalledWith('prices.invalid', { reason })
    }
  )

  it('eine gerade nicht lesbare Datei gilt nicht als ungültig und wird beim nächsten Mal neu gelesen', () => {
    const logger = log()
    const appData = failingAppData({ read: new Error('EACCES') })
    const readChecked = vi.spyOn(appData, 'readChecked')
    const prices = createPrices({ appData, log: logger })
    expect(prices.current()).toEqual(builtInPrices())
    prices.current()
    expect(readChecked).toHaveBeenCalledTimes(2)
    expect(logger.warn).toHaveBeenCalledWith('prices.read', { reason: 'io' })
  })
})
