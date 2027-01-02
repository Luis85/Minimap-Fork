/**
 * Woran der Leser scheiterte, für das Protokoll (remote-control/461): die Stelle und eine Art aus festen Listen. Was
 * Claude sendet, steht nie darin, auch kein Name eines Werkzeugs.
 */

/** Die Blöcke und Deltas der Messages API; alles andere heißt `unknown`. */
const known = {
  event: [
    ...['message_start', 'message_delta', 'message_stop', 'ping', 'error'],
    ...['content_block_start', 'content_block_delta', 'content_block_stop']
  ],
  block: [
    ...['text', 'thinking', 'redacted_thinking', 'image', 'document', 'search_result', 'container_upload'],
    ...['tool_use', 'server_tool_use', 'mcp_tool_use', 'tool_result', 'mcp_tool_result', 'tool_reference'],
    ...['web_search_tool_result', 'web_fetch_tool_result', 'tool_search_tool_result', 'advisor_tool_result'],
    ...['code_execution_tool_result', 'bash_code_execution_tool_result', 'text_editor_code_execution_tool_result'],
    ...['fallback', 'compaction']
  ],
  delta: ['text_delta', 'thinking_delta', 'signature_delta', 'input_json_delta', 'citations_delta', 'compaction_delta']
} as const

/**
 * Die Arten eines abgelehnten Werkzeugs. `form`: der Aufruf ist unlesbar. `unlisted`: Der Lauf nannte es nicht.
 * `renamed`, `retargeted`: Unter derselben Kennung kam ein anderes Werkzeug oder Ziel. `unmatched`: Ergebnis ohne Aufruf.
 */
type ToolFault = 'form' | 'unlisted' | 'renamed' | 'retargeted' | 'unmatched'
/** `message`: Die ganze Nachricht passt nicht. */
export interface Fault {
  place: keyof typeof known | 'message' | 'tool'
  kind: string
}

/** Ein Merker je Lauf; jede Methode gibt `false` zurück, damit der Leser sie dort ruft, wo er ablehnt. */
export function faults() {
  let first: Fault | undefined
  function note(place: Fault['place'], kind: string): false {
    first ??= { place, kind }
    return false
  }
  return {
    /** `data`: das Abgelehnte; gelesen wird nur sein `type`, und genannt nur ein bekannter. */
    data(place: keyof typeof known, data: unknown): false {
      const type = typeof data === 'object' && data !== null && 'type' in data ? data.type : undefined
      return note(place, known[place].find((name) => name === type) ?? 'unknown')
    },
    message: (): false => note('message', 'form'),
    tool: (kind: ToolFault): false => note('tool', kind),
    first: () => first
  }
}
export type Faults = ReturnType<typeof faults>
