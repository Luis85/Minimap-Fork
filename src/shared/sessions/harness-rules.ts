/** Grenzen je Lauf, von der Einstellungsschicht bis zur Übergabe an den Anbieter (E153). */
export interface RunLimits {
  /** Ein Schritt ist ein Werkzeugaufruf. */
  readonly steps?: number
  readonly timeMs?: number
  readonly costUSD?: number
}

export interface HarnessRules {
  readonly limits: RunLimits
  /** Leere Liste: keine Muster. Fehlende Liste: unlesbar. */
  readonly patterns: readonly string[] | undefined
}

export const dimensions = [
  ['steps', 'steps', 'step-limit'],
  ['timeMs', 'time', 'time-limit'],
  ['costUSD', 'cost', 'cost-limit']
] as const

/** Eine fehlende Grenze ist offen. Auch der Wert 0 darf nicht zur offenen Grenze werden. */
export function stricterLimits(a: RunLimits, b: RunLimits): RunLimits {
  const limits: { -readonly [K in keyof RunLimits]: number } = {}
  for (const [field] of dimensions) {
    const first = a[field]
    const second = b[field]
    if (first === undefined && second === undefined) continue
    limits[field] = Math.min(first ?? Infinity, second ?? Infinity)
  }
  return limits
}
