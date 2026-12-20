import type { NativeAnswer } from '../../../shared/sessions/native-answer'

/** Eine Antwort als Zeile der Zeitleiste (native-agent-sessions/57): Text und Zustand stehen in der Zeile selbst. */
export type AnswerRow = NativeAnswer & { id: string; kind: 'assistant'; cwd?: string | undefined }

/**
 * Schreibt Textfragmente in die offene Antwort. Jedes Fragment ersetzt ihre Zeile durch eine mit längerem Text, das
 * Ende setzt sie auf `done`; Zeilen werden nie verändert, damit eine Kopie (die Anzeigepause) ihren Stand behält.
 */
export function createAnswerPlacement<Row>(rows: (Row | AnswerRow)[]) {
  let open: number | undefined
  const current = () => (open === undefined ? undefined : (rows[open] as AnswerRow | undefined))
  return {
    /** Hängt Text an die offene Antwort oder beginnt mit `id` eine neue. */
    write(id: string, text: string) {
      const row = current()
      if (row) {
        rows[open!] = { ...row, text: row.text + text }
        return
      }
      open = rows.length
      rows.push({ id, kind: 'assistant', text, state: 'streaming' })
    },
    /** Beendet die offene Antwort; ohne sie geschieht nichts. */
    end() {
      const row = current()
      if (row) rows[open!] = { ...row, state: 'done' }
      open = undefined
    },
    /** Ob die offene Antwort die letzte Zeile ist. */
    last: () => open !== undefined && open === rows.length - 1,
    reset() {
      open = undefined
    }
  }
}
