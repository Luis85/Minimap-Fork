/**
 * Zeilen aus einem Strom, mit einer Obergrenze je Zeile (agenten-zugriff/46): für die Leitung zur CLI (`core-channel.ts`)
 * und das Terminal (`terminal-input.ts`). Eine zu lange Zeile fällt ganz weg, auch ihr Ende, das sonst wie eine eigene
 * Zeile aussähe. Ein Rest ohne Zeilenende am Ende des Stroms ist keine Zeile: Niemand hat ihn abgeschickt.
 */
export function boundedLines(max: number, onLine: (line: string) => void): (chunk: string) => void {
  let kept = ''
  let tooLong = false
  return (chunk) => {
    const parts = chunk.split('\n')
    for (const [at, part] of parts.entries()) {
      if (!tooLong && kept.length + part.length > max) {
        tooLong = true
        kept = ''
      }
      if (!tooLong) kept += part
      if (at === parts.length - 1) return
      const line = kept.replace(/\r$/, '')
      const whole = !tooLong
      kept = ''
      tooLong = false
      if (whole) onLine(line)
    }
  }
}
