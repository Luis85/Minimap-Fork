/**
 * Die Kennungen der Claude-Code-Session, aus der Minimap selbst gestartet wurde (security/11): Sitzung, Einstieg und
 * die Nachrichtenverbindung mit ihrem Token. Sie gehören nicht zu den Sessions, die Minimap startet, und fallen auf
 * jeder Plattform weg. Anmeldung und Einstellungen (`ANTHROPIC_*`, `CLAUDE_CONFIG_DIR`, `CLAUDE_CODE_USE_*`) bleiben.
 */
export const FOREIGN_SESSION: readonly string[] = [
  'CLAUDECODE',
  'CLAUDE_CODE_ENTRYPOINT',
  'CLAUDE_CODE_SESSION_ID',
  'CLAUDE_CODE_MESSAGING_SOCKET',
  'CLAUDE_CODE_MESSAGING_TOKEN'
]

/**
 * `base` ohne diese Kennungen, für jeden Prozess, den Minimap startet; für `claude` unter Windows filtert sie
 * `withoutForeignTerminal` mit. Windows unterscheidet Groß und Klein in den Namen nicht.
 */
export function withoutForeignSession<T extends string | undefined>(
  base: Readonly<Record<string, T>>,
  platform: string = process.platform
): Record<string, T> {
  const known = (name: string) => FOREIGN_SESSION.includes(platform === 'win32' ? name.toUpperCase() : name)
  return Object.fromEntries(Object.entries(base).filter(([name]) => !known(name)))
}
