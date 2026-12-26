/**
 * Ruft ein Programm auf und gibt seine Ausgabe zurück; für Befehle, die nur lesen. Als Wert übergeben, damit ein Test
 * Git und GitHub ersetzen kann.
 */
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const run = promisify(execFile)

export type SystemLauf = (file: string, args: readonly string[]) => Promise<string>

/** Wirft bei jedem Exitcode außer 0; `code` und `stdout` stehen dann am Fehler. */
export const systemLauf: SystemLauf = async (file, args) =>
  (await run(file, args, { timeout: 45_000, maxBuffer: 64 * 1024 * 1024 })).stdout

/** Eine Quelle, die scheitert, fehlt im Ergebnis; die übrigen gelten weiter. */
export const oder = <T>(lesen: Promise<T>): Promise<T | undefined> => lesen.catch(() => undefined)

export const zeilen = (text: string): string[] => text.split(/\r?\n/).filter(Boolean)

/** Fehlt ein Wert, fehlt das Feld: So bleibt „nicht gelesen“ von „nichts gefunden“ getrennt. */
export const vorhanden = <T extends object>(felder: T): { [K in keyof T]?: NonNullable<T[K]> } =>
  Object.fromEntries(Object.entries(felder).filter(([, wert]) => wert !== undefined)) as {
    [K in keyof T]?: NonNullable<T[K]>
  }
