/**
 * Die Kennungen der Claude-Code-Session, aus der Minimap selbst gestartet wurde (security/11): Sitzung, Einstieg und
 * die Nachrichtenverbindung mit ihrem Token. Sie gehören nicht zu den Sessions, die Minimap startet, und fallen auf
 * jeder Plattform weg. Anmeldung und Einstellungen (`ANTHROPIC_*`, `CLAUDE_CONFIG_DIR`, `CLAUDE_CODE_USE_*`) bleiben.
 *
 * Die eine Liste: `launchEnvironment` lässt sie auf jedem Weg weg, die Plattform (`adapters/platform/`) und
 * `setup-shell` nehmen sie von hier. Eigene Datei ohne Importe: `win32-launch.ts` lädt sie, und die Mess-Skripte unter
 * `scripts/measure/` laden jene mit Node direkt.
 */
export const FOREIGN_SESSION: readonly string[] = [
  'CLAUDECODE',
  'CLAUDE_CODE_ENTRYPOINT',
  'CLAUDE_CODE_SESSION_ID',
  'CLAUDE_CODE_MESSAGING_SOCKET',
  'CLAUDE_CODE_MESSAGING_TOKEN'
]
