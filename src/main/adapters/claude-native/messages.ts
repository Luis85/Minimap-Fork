import * as v from 'valibot'
import type { activities } from './activities'
import type { contextUsage } from './context-usage'
import type { Faults } from './fault'
import { streamText } from './stream-text'

const block = v.object({ type: v.string() })
const textBlock = v.object({ text: v.string() })
const thinkingText = v.object({ thinking: v.string() })
/** Empfängt die Überlegung: leerer Text heißt Beginn oder Ende, `redacted` eine verschlüsselte Überlegung. */
type Think = (text: string, redacted?: true) => void
const streaming = v.object({
  uuid: v.optional(v.string()),
  parent_tool_use_id: v.nullish(v.string()),
  event: v.object({
    type: v.string(),
    delta: v.optional(v.unknown()),
    content_block: v.optional(v.unknown())
  })
})
const message = v.object({
  message: v.object({ content: v.union([v.string(), v.array(v.unknown())]) }),
  tool_use_result: v.optional(v.unknown()),
  uuid: v.optional(v.string())
})
/**
 * Ein Block, den Minimap nicht kennt, fällt weg, statt den Lauf zu beenden (remote-control/461). Was nach einem Werkzeug
 * klingt, gehört nicht dazu: Davon läuft nichts unbemerkt.
 */
const isForeign = (type: string) => !type.includes('tool')
type Actions = ReturnType<typeof activities>

/** Textdeltas sofort zeigen. Die CLI sendet denselben Block danach nochmals als assistant. */
export function messages(
  actions: Actions,
  send: (text: string) => void,
  context: ReturnType<typeof contextUsage>,
  fault: Faults,
  think: Think = () => undefined
) {
  let answered = false
  const thought = thinking(think)
  const answer = streamText(send)
  const received = new Set<string>()
  /** Der gerade gestreamte Block ist fremd; auch sein Text gehört nicht zur Antwort. */
  let isSkipping = false
  function duplicate(role: string, uuid: string | undefined) {
    if (!uuid) return false
    const key = role + ':' + uuid
    if (received.has(key)) return true
    received.add(key)
    return false
  }
  function text(data: unknown, part: 'begin' | 'add' | 'complete') {
    const read = v.safeParse(textBlock, data)
    if (!read.success) return fault.data(part === 'add' ? 'delta' : 'block', data)
    const value = read.output.text
    if (value) answered = true
    answer[part](value)
    return true
  }
  function start(data: unknown) {
    const read = v.safeParse(block, data)
    if (!read.success) return fault.data('block', data)
    thought.close()
    isSkipping = false
    switch (read.output.type) {
      case 'tool_use':
        return actions.use(data, true)
      case 'thinking':
      case 'redacted_thinking':
        thought.open(read.output.type === 'redacted_thinking')
        return true
      case 'text':
        return text(data, 'begin')
      default:
        isSkipping = isForeign(read.output.type)
        return isSkipping || fault.data('block', data)
    }
  }
  function stream(data: unknown) {
    const read = v.safeParse(streaming, data)
    if (!read.success) return fault.data('event', data)
    if (duplicate('stream', read.output.uuid)) return true
    const event = read.output.event
    if (['message_start', 'message_delta', 'message_stop'].includes(event.type)) context.partial(data)
    if (event.type === 'message_start' && !read.output.parent_tool_use_id) answer.next()
    if (event.type === 'content_block_start') return start(event.content_block)
    thought.stop(event.type)
    // message_delta enthält z.B. nur stop_reason, ohne delta.type.
    return event.type !== 'content_block_delta' || streamDelta(event.delta)
  }
  function streamDelta(data: unknown) {
    const delta = v.safeParse(block, data)
    if (!delta.success) return fault.data('delta', data)
    if (isSkipping) return true
    if (delta.output.type === 'thinking_delta') return thought.delta(data)
    return delta.output.type !== 'text_delta' || text(data, 'add')
  }
  function complete(data: unknown, user: boolean, rawOutput: unknown) {
    const read = v.safeParse(block, data)
    if (!read.success) return fault.data('block', data)
    return whole(data, read.output.type, user, rawOutput) || fault.data('block', data)
  }
  function whole(data: unknown, type: string, user: boolean, rawOutput: unknown) {
    switch (type) {
      case 'tool_use':
        return !user && actions.use(data, false)
      case 'tool_result':
        answered = false
        answer.reset()
        return user && actions.result(data, rawOutput)
      case 'image':
        return user
      case 'text':
        return user || text(data, 'complete')
      case 'thinking':
      case 'redacted_thinking':
        if (!user) thought.complete(data, type === 'redacted_thinking')
        return !user
      default:
        return isForeign(type)
    }
  }
  function accept(data: unknown, user: boolean) {
    const read = v.safeParse(message, data)
    if (!read.success) return fault.message()
    const {
      uuid,
      message: { content }
    } = read.output
    if (duplicate(user ? 'user' : 'assistant', uuid)) return true
    if (!user) context.assistant(data)
    if (typeof content === 'string') return user || text({ text: content }, 'complete')
    if (user) actions.observe(read.output.tool_use_result)
    // Bei mehreren Blöcken ist die Zuordnung der zusätzlichen Ausgabe nicht eindeutig.
    const rawOutput = content.length === 1 ? read.output.tool_use_result : undefined
    return content.every((item) => complete(item, user, rawOutput))
  }
  return { stream, accept, answered: () => answered }
}

/**
 * Die CLI sendet einen gestreamten Block danach nochmals vollständig; nur ein ungestreamter Block zählt dann.
 * Die Signatur bleibt beim Anbieter.
 */
function thinking(think: Think) {
  let open: { redacted: boolean } | undefined
  let streamed = 0
  const emit = (text: string, redacted: boolean) => (redacted ? think(text, true) : think(text))
  function close() {
    if (open) emit('', open.redacted)
    open = undefined
  }
  return {
    open(redacted: boolean) {
      open = { redacted }
      streamed++
      emit('', redacted)
    },
    delta(data: unknown) {
      // Die Form der Deltas ist nicht aufgezeichnet: Eine fremde Form fällt weg, statt den Lauf zu beenden.
      const read = v.safeParse(thinkingText, data)
      if (read.success && open && !open.redacted && read.output.thinking) emit(read.output.thinking, false)
      return true
    },
    close,
    stop(type: string) {
      if (type === 'content_block_stop') close()
    },
    complete(data: unknown, redacted: boolean) {
      if (streamed > 0) {
        streamed--
        return
      }
      const read = v.safeParse(thinkingText, data)
      emit(!redacted && read.success ? read.output.thinking : '', redacted)
    }
  }
}
