/**
 * Ein Terminal für `terminalInput` (`src/main/adapters/terminal-input.ts`), das angefangene Zeilen hält wie das echte
 * (agenten-zugriff/46): Zeilenweise kommt erst die ganze Zeile an, beim Umschalten auf Zeichen auch ihr Anfang. Unter
 * Windows geht der Anfang verloren, wenn das Lesen endet, und die nächste Zeile, wenn das Terminal zweimal umschaltet,
 * ohne dass dazwischen jemand Zeilen las (remote-control/517); beides ist am echten nachgesehen.
 */
import { PassThrough } from 'node:stream'
import type { ReadStream } from 'node:tty'
import type { PlatformId } from '@src/main/ports/host-platform'

export function fakeTty(system: PlatformId) {
  const stream = new PassThrough()
  let raw = false
  let reading = false
  let held = ''
  /** Wie oft auf Zeilen umgeschaltet wurde, seit zuletzt jemand Zeilen las. */
  let switched = 0

  /** Gibt heraus, was in dieser Betriebsart ankommt. */
  function deliver(): void {
    const end = raw ? held.length : held.lastIndexOf('\r') + 1
    if (!end || (system === 'win32' && !reading)) return
    const ready = held.slice(0, end)
    held = held.slice(end)
    if (raw) stream.write(ready)
    else writeLines(ready.replaceAll('\r', '\n'))
  }
  function writeLines(lines: string): void {
    const lost = system === 'win32' && switched > 1
    switched = 0
    if (!lost) stream.write(lines)
  }

  const stdin = {
    on: (...args: Parameters<PassThrough['on']>) => stream.on(...args),
    off: (...args: Parameters<PassThrough['off']>) => stream.off(...args),
    setEncoding: (encoding: BufferEncoding) => stream.setEncoding(encoding),
    setRawMode(on: boolean) {
      if (raw && !on) switched += 1
      raw = on
      deliver()
    },
    resume() {
      reading = true
      stream.resume()
      deliver()
    },
    pause() {
      if (system === 'win32' && reading && !raw) held = ''
      if (reading && !raw) switched = 0
      reading = false
      stream.pause()
    }
  }
  return {
    stdin: stdin as unknown as ReadStream,
    /** Tasten; `\r` ist Enter. */
    type(keys: string): void {
      held += keys
      deliver()
    }
  }
}
