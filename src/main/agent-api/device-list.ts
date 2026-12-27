/** Nur eine erfolgreiche Antwort darf die bisherige Liste auf dem Handy ersetzen. */
export function deviceList<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('unavailable')
  return value
}
