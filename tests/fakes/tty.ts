/**
 * Ein Terminal für `terminalInput` (`src/main/adapters/terminal-input.ts`), das angefangene Zeilen hält wie das echte
 * (agenten-zugriff/46): Zeilenweise kommt erst die ganze Zeile an, beim Umschalten auf Zeichen auch ihr Anfang. Unter
 * Windows geht der Anfang verloren, wenn das Lesen endet; das ist am echten nachgesehen.
 */
import { PassThrough } from 'node:stream'
import type { terminalInput } from '@src/main/adapters/terminal-input'
import type { PlatformId } from '@src/main/ports/host-platform'

export function fakeTty(system: PlatformId) {
  const stream = new PassThrough()
  let raw = false
  let reading = false
  let held = ''

  /** Gibt heraus, was in dieser Betriebsart ankommt. */
  function deliver(): void {
    const end = raw ? held.length : held.lastIndexOf('\r') + 1
    if (!end || (system === 'win32' && !reading)) return
    const ready = held.slice(0, end)
    held = held.slice(end)
    stream.write(raw ? ready : ready.replaceAll('\r', '\n'))
  }

  const stdin = {
    on: (...args: Parameters<PassThrough['on']>) => stream.on(...args),
    off: (...args: Parameters<PassThrough['off']>) => stream.off(...args),
    setEncoding: (encoding: BufferEncoding) => stream.setEncoding(encoding),
    setRawMode(on: boolean) {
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
      reading = false
      stream.pause()
    }
  }
  return {
    stdin: stdin as unknown as Parameters<typeof terminalInput>[0],
    /** Tasten; `\r` ist Enter. */
    type(keys: string): void {
      held += keys
      deliver()
    }
  }
}
