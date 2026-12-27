/** E355: derselbe geschlossene Grund bei Einzelturn, Studio-Vorschlag und Commit-Nachricht. */
export const HARNESS_REFUSALS = ['step-limit', 'time-limit', 'cost-limit', 'redaction-unavailable'] as const
export type HarnessRefusal = (typeof HARNESS_REFUSALS)[number]
export const isHarnessRefusal = (reason: string): reason is HarnessRefusal =>
  HARNESS_REFUSALS.some((item) => item === reason)
