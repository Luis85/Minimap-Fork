/**
 * Welche Session ihre eigene Datei für `--mcp-config` hat (Studio-Werkzeug, `minimap-interactions`), gemerkt in einer
 * Datei der App-Daten: die jüngsten `limit` Sessions. Unlesbares fällt beim Lesen weg; Lesen und Merken werfen nie, ein
 * Fehler beim Merken steht im Protokoll.
 */
import * as v from 'valibot'
import { sessionIdSchema, type SessionId } from '../../shared/brands'
import { isRecord } from '../../shared/util/as-object'
import type { AppData, AppFile } from '../ports/app-data'
import type { Logger } from '../ports/logger'

interface SessionConfigParts<T> {
  appData: AppData
  file: AppFile
  schema: v.GenericSchema<unknown, T>
  limit: number
  log: Pick<Logger, 'error'>
  /** Der Eintrag im Protokoll, wenn das Merken scheitert. */
  failed: string
}

export function sessionConfigs<T>({ appData, file, schema, limit, log, failed }: SessionConfigParts<T>) {
  return {
    all(): Record<string, T> {
      try {
        const stored = appData.read(file)
        if (!isRecord(stored)) return {}
        const out: Record<string, T> = {}
        for (const [id, entry] of Object.entries(stored).slice(-limit)) {
          const parsed = v.safeParse(schema, entry)
          if (v.is(sessionIdSchema, id) && parsed.success) out[id] = parsed.output
        }
        return out
      } catch {
        return {}
      }
    },
    remember(session: SessionId, entry: T): void {
      try {
        appData.update(file, (now) => {
          const kept = Object.entries(isRecord(now) ? now : {}).filter(([id]) => id !== session)
          return Object.fromEntries([...kept.slice(-(limit - 1)), [session, entry]])
        })
      } catch (error) {
        log.error(failed, error)
      }
    }
  }
}
