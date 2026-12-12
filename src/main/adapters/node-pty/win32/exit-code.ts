import { isRecord } from '../../../../shared/util/as-object'

/** In der Beta kann der Socket vor dem nativen Exit-Callback schließen. Nur genau
 * dieser Agent bekommt dessen Ergebnis. Eine PID wäre inzwischen wiederverwendbar. */
export function lateExitReader(pty: unknown, version: string): (() => number | undefined) | undefined {
  if (version !== '1.2.0-beta.19' || !isRecord(pty)) return
  const agent = pty['_agent']
  if (!isRecord(agent)) return
  return () => {
    try {
      const code = agent['exitCode']
      return typeof code === 'number' && Number.isSafeInteger(code) ? code : undefined
    } catch {
      return undefined
    }
  }
}

/** Normale Enden bleiben synchron. Ohne Nachweis endet nur die Verbindung. */
export function confirmExit(
  code: number | undefined,
  read: (() => number | undefined) | undefined,
  finish: (observed: number | undefined) => void
) {
  if (Number.isSafeInteger(code)) return finish(code)
  if (!read) return finish(undefined)
  const until = performance.now() + 500
  function check() {
    const observed = read?.()
    if (Number.isSafeInteger(observed)) return finish(observed)
    if (performance.now() >= until) return finish(undefined)
    setTimeout(check, 10)
  }
  check()
}
