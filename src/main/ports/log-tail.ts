/** Port „Protokoll mitlesen“ (remote-control/482). Umgesetzt in `src/main/adapters/log-tail.ts`. */
import type { Disposable } from './disposable'

/** Liest das Ende der Datei und danach jede neue Zeile, bis zum Abmelden, auch wenn das Protokoll neu beginnt. */
export type LogTail = (file: string, onLine: (line: string) => void) => Disposable
