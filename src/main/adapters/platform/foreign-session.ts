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

/** `base` ohne diese Kennungen, für macOS und Linux; unter Windows filtert `withoutForeignTerminal` sie mit. */
export function withoutForeignSession<T extends string | undefined>(
  base: Readonly<Record<string, T>>
): Record<string, T> {
  return Object.fromEntries(Object.entries(base).filter(([name]) => !FOREIGN_SESSION.includes(name)))
}
