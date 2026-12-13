import * as v from 'valibot'
import { parsedJson } from '../../../shared/workflow/repo-config'
import type { SessionId } from '../../../shared/brands'
import type { ClaudePrintResult } from '../../ports/claude-cli'
import type { NativeReason } from '../../../shared/sessions/native-values'

const lineLimit = 512 * 1024
const replyLimit = 256 * 1024
const header = v.object({ type: v.string(), subtype: v.optional(v.string()), session_id: v.optional(v.string()) })
const initialization = v.object({
  tools: v.pipe(v.array(v.unknown()), v.empty()),
  mcp_servers: v.optional(v.pipe(v.array(v.unknown()), v.empty()))
})
const streaming = v.object({
  event: v.object({
    type: v.string(),
    delta: v.optional(v.object({ type: v.string(), text: v.optional(v.string()) })),
    content_block: v.optional(v.object({ type: v.string() }))
  })
})
const final = v.object({
  is_error: v.boolean(),
  subtype: v.string(),
  result: v.optional(v.string()),
  permission_denials: v.optional(v.array(v.unknown()), [])
})
type Outcome =
  | { kind: 'completed' }
  | { kind: 'interrupted' }
  | { kind: 'connection-lost' }
  | { kind: 'failed'; reason: NativeReason; reusable: boolean }
const lost = { kind: 'connection-lost' } as const

/** Ein Parser je Prozess. Erst eine bestätigte Bindung erlaubt Text, erst das Prozessende einen Abschluss. */
export function readOutput(id: SessionId, send: (text: string) => void, stop: () => void) {
  let pending = ''
  let bound = false
  let invalid = false
  let finalResult: v.InferOutput<typeof final> | undefined
  let length = 0
  let count = 0
  let streamed = 0

  function invalidate() {
    invalid = true
    stop()
  }
  function delta(text: string) {
    if (!text) return
    streamed += text.length
    if (streamed > replyLimit) return invalidate()
    for (let i = 0; i < text.length; i += 100000) send(text.slice(i, i + 100000))
  }
  function content(data: unknown) {
    const read = v.safeParse(streaming, data)
    if (!read.success) return invalidate()
    const event = read.output.event
    if (event.content_block?.type === 'tool_use') return invalidate()
    if (event.delta?.type !== 'text_delta') return
    if (event.delta.text === undefined) return invalidate()
    delta(event.delta.text)
  }
  function initialize(data: unknown, key: string | undefined) {
    if (bound || key !== id || !v.is(initialization, data)) return invalidate()
    bound = true
  }
  function parse(line: string) {
    const data = parsedJson(line)
    const read = v.safeParse(header, data)
    if (!read.success) return invalidate()
    const { type, subtype, session_id } = read.output
    if (session_id !== undefined && session_id !== id) return invalidate()
    if (type === 'system' && subtype === 'init') return initialize(data, session_id)
    if (type !== 'stream_event' && type !== 'result') return
    if (!bound || finalResult || session_id !== id) return invalidate()
    if (type === 'stream_event') return content(data)
    const result = v.safeParse(final, data)
    if (!result.success) return invalidate()
    finalResult = result.output
  }
  function read(part: string) {
    if (invalid) return
    length += part.length
    if (length > 8 * 1024 * 1024) return invalidate()
    const lines = (pending + part).split('\n')
    pending = lines.pop() ?? ''
    if (pending.length > lineLimit) return invalidate()
    for (const line of lines) {
      if (invalid) return
      if (line.length > lineLimit || ++count > 50000) return invalidate()
      if (line.trim()) parse(line)
    }
  }
  function end(result: ClaudePrintResult): Outcome {
    if (invalid) return lost
    if ('reason' in result) return result.reason === 'canceled' ? { kind: 'interrupted' } : lost
    if (pending) read('\n')
    if (invalid || !finalResult) return lost
    return confirmed(finalResult, result.exitCode)
  }
  function confirmed(response: v.InferOutput<typeof final>, exitCode: number): Outcome {
    if (response.permission_denials.length) return { kind: 'failed', reason: 'permission-required', reusable: false }
    if (response.is_error) return { kind: 'failed', reason: 'failed', reusable: true }
    if (exitCode !== 0 || response.subtype !== 'success') return lost
    if (!streamed && response.result) delta(response.result)
    return streamed && !invalid ? { kind: 'completed' } : lost
  }
  return { read, end }
}
