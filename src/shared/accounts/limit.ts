/**
 * Ob ein Konto am Limit ist, rein und nur aus Gelesenem (mehrere-konten/09, Q5, Q14). Verglichen wird nichts: Jedes
 * Konto steht für sich.
 */
import type { AccountLimit, QuotaWindow } from '../provider-quota'

/** Was über ein Konto bekannt ist; abgelehnte Turns kommen mit mehrere-konten/10 dazu. */
interface LimitEvidence {
  windows: readonly QuotaWindow[]
}

/** Je Zeitfenster die jüngste Meldung, gleich ob vom Konto oder aus einem Chat. */
export function latestWindows(windows: readonly QuotaWindow[]): QuotaWindow[] {
  const latest = new Map<string, QuotaWindow>()
  for (const window of windows) {
    const key = JSON.stringify([window.group, window.minutes])
    const known = latest.get(key)
    if (!known || window.reportedAt > known.reportedAt) latest.set(key, window)
  }
  return [...latest.values()]
}

/**
 * Am Limit ist ein Konto, solange ein Fenster zu 100 % verbraucht und nicht zurückgesetzt ist. `until` ist der
 * späteste Zeitpunkt: Vorher sperrt noch ein Fenster. Nennt eins keinen, fehlt `until`, und das Limit endet erst mit
 * einer neueren Meldung. Fenster einer Modellgruppe sperren nicht das ganze Konto.
 */
export function accountLimit({ windows }: LimitEvidence, now: number): AccountLimit | undefined {
  const resets = windows
    .filter(({ group, used, resetsAt }) => !group && used >= 100 && (resetsAt === null || resetsAt > now))
    .map(({ resetsAt }) => resetsAt)
  if (!resets.length) return undefined
  const known = resets.filter((time) => time !== null)
  return known.length === resets.length ? { until: Math.max(...known) } : {}
}
