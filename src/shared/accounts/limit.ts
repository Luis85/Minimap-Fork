/**
 * Ob ein Konto am Limit ist, rein und nur aus Gelesenem (mehrere-konten/09, Q5, Q14). Verglichen wird nichts: Jedes
 * Konto steht für sich.
 */
import type { AccountLimit, LimitReport, QuotaWindow } from '../provider-quota'

/** Was über ein Konto bekannt ist: die gelesenen Fenster und die jüngste Meldung eines Turns (mehrere-konten/10). */
interface LimitEvidence {
  windows: readonly QuotaWindow[]
  report?: LimitReport | undefined
}

/** Ein erreichtes Limit und wann es zuletzt gemeldet wurde. */
export interface ReachedLimit {
  limit: AccountLimit
  at: number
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

/** Was Minimap ohne Abfrage über das Limit eines Kontos weiß, für den Autopiloten (`autopilot/limit-wait.ts`). */
export interface AccountLimits {
  reached?: ReachedLimit | undefined
  /** Wann der Anbieter zuletzt einen Turn zuließ. */
  allowedAt?: number | undefined
  /** Seit wann die heutige Anmeldung gilt, wenn sie wechselte; älteres zählt nicht (D14). */
  since?: number | undefined
  /** Minimap liest das Kontingent gerade, etwa nach einem Turn. */
  reading: boolean
}

/** Die Ablehnung eines Turns, solange sie gilt; ohne Zeitpunkt nur, bis das Konto neuer gelesen ist. */
function rejection({ windows, report }: LimitEvidence): { resetsAt: number | null; reportedAt: number }[] {
  if (!report?.limited) return []
  const { until = null, at } = report
  const replaced = until === null && windows.some(({ group, reportedAt }) => !group && reportedAt > at)
  return replaced ? [] : [{ resetsAt: until, reportedAt: at }]
}

/**
 * Am Limit ist ein Konto, solange ein Fenster zu 100 % verbraucht und nicht zurückgesetzt ist oder der Anbieter zuletzt
 * einen Turn ablehnte. `until` ist der späteste Zeitpunkt: Vorher sperrt noch ein Fenster. Nennt eins keinen, fehlt
 * `until`, und das Limit endet erst mit einer neueren Meldung. Fenster einer Modellgruppe sperren nicht das ganze
 * Konto. Ließ der Anbieter einen Turn zu, sperrt kein Fenster von davor, auch kein volles.
 */
export function reachedLimit(evidence: LimitEvidence, now: number): ReachedLimit | undefined {
  const { windows, report } = evidence
  const allowedAt = report && !report.limited ? report.at : -Infinity
  const full = windows.filter(({ group, used, reportedAt }) => !group && used >= 100 && reportedAt > allowedAt)
  const reached = [...full, ...rejection(evidence)].filter(({ resetsAt }) => resetsAt === null || resetsAt > now)
  if (!reached.length) return undefined
  const known = reached.map(({ resetsAt }) => resetsAt).filter((time) => time !== null)
  return {
    limit: known.length === reached.length ? { until: Math.max(...known) } : {},
    at: Math.max(...reached.map(({ reportedAt }) => reportedAt))
  }
}
