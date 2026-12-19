/**
 * Die Preise für die geschätzten Kosten im Hauptprozess (kosten/03): die eingebaute
 * Tabelle (`src/shared/costs/prices.ts`) und darüber die eigenen Preise aus
 * `userData/prices.json` (Format und Prüfung in `src/shared/costs/price-file.ts`).
 * Gelesen wird erst, wenn jemand fragt, und dann einmal. Ist die Datei kaputt, von
 * einer neueren Fassung oder sind Einträge ungültig, gelten die eingebauten Preise
 * (für diese Einträge) mit `invalid`, und das Protokoll sagt es. Ist sie nur gerade
 * nicht lesbar, gilt die eingebaute Tabelle ohne Hinweis, und der nächste Aufruf
 * liest erneut; ein Schreiber (kosten/08) darf dann nicht schreiben.
 */
import { builtInPrices, readPriceFile, type PriceRead } from '../../shared/costs/price-file'
import { APP_FILES, type AppData } from '../ports/app-data'
import type { Logger } from '../ports/logger'

export function createPrices({
  appData,
  log
}: {
  appData: Pick<AppData, 'readChecked'>
  log: Pick<Logger, 'info' | 'warn'>
}) {
  let read: PriceRead | undefined

  function load(): PriceRead {
    const stored = appData.readChecked(APP_FILES.prices)
    if (!stored.ok && stored.reason === 'io') {
      log.warn('prices.read', { reason: stored.reason })
      return builtInPrices()
    }
    if (!stored.ok) {
      log.info('prices.invalid', { reason: stored.reason })
      read = builtInPrices({ invalid: true })
      return read
    }
    read = readPriceFile(stored.value)
    if (read.invalid) log.info('prices.invalid', { reason: 'entries' })
    return read
  }

  return {
    /** Die Preistabelle und ob `prices.json` ungültig war (für den Hinweis der Ansicht, kosten/06). */
    current: (): PriceRead => read ?? load()
  }
}

export type Prices = ReturnType<typeof createPrices>
