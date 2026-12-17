import type { NativeRow } from './native-timeline'

/**
 * Der Entwurf einer Abzweigung (infrastructure/24): das Gespräch bis zur Frage `commandId`, jede frühere
 * Nachricht mit ihrem Absender davor, die Frage selbst ohne. Spätere Antworten fehlen; ohne die
 * Frage im Verlauf bleibt der Entwurf leer.
 */
export function forkSeed(
  rows: readonly NativeRow[],
  texts: ReadonlyMap<string, string>,
  commandId: string,
  labels: { user: string; agent: string }
): string {
  const parts: string[] = []
  for (const row of rows) {
    if (row.kind === 'event') continue
    const body = row.text ?? texts.get(row.id) ?? ''
    if (row.id === 'u' + commandId) return [...parts, body].join('\n\n')
    const author = row.kind === 'user' ? labels.user : labels.agent
    if (body) parts.push(author + '\n' + body)
  }
  return ''
}
