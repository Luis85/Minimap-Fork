import { FOREIGN_SESSION } from '../../../shared/cli-calls/foreign-session'

/**
 * `base` ohne die Kennungen einer fremden Session (`FOREIGN_SESSION`), für Prozesse, deren Umgebung nicht
 * `launchEnvironment` baut: die der Plattform und Vorbereitungsbefehle; für `claude` unter Windows filtert sie
 * `withoutForeignTerminal` mit. Windows (`win32`) unterscheidet Groß und Klein in den Namen nicht;
 * das System nennt der Aufrufer.
 */
export function withoutForeignSession<T extends string | undefined>(
  base: Readonly<Record<string, T>>,
  platform: string
): Record<string, T> {
  const known = (name: string) => FOREIGN_SESSION.includes(platform === 'win32' ? name.toUpperCase() : name)
  return Object.fromEntries(Object.entries(base).filter(([name]) => !known(name)))
}
