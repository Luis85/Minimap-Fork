import type { NativeEvent, NativeSnapshot } from '../../shared/sessions/native-session'
import type { NativeEntry } from './native-store'

/** Der Puffer hält die unveränderten Ereignisse, der Anzeigeverlauf nur kompakte Werkzeugdaten. */
function display(event: NativeEvent): NativeEvent {
  if (event.kind !== 'tool') return event
  const { diff: _diff, output, ...tool } = event.tool
  if (!output) return { ...event, tool }
  const text = output.text.slice(0, 2000)
  return { ...event, tool: { ...tool, output: { text, truncated: output.truncated || text !== output.text } } }
}

type Listener = (event: NativeEvent) => void
export function nativeEvents(entry: NativeEntry) {
  const listeners = new Set<Listener>()
  const resets = new Set<(state: NativeSnapshot) => void>()
  const buffer: NativeEvent[] = []
  function subscribe(listener: Listener, reset?: (state: NativeSnapshot) => void) {
    listeners.add(listener)
    if (reset) resets.add(reset)
    return {
      dispose() {
        listeners.delete(listener)
        if (reset) resets.delete(reset)
      }
    }
  }
  function refresh(snapshot: NativeSnapshot) {
    entry.conversation.snapshot = snapshot
    for (const listener of resets) listener(snapshot)
  }
  function replay(after: number) {
    const events = buffer.filter((event) => event.sequence > after)
    if (entry.conversation.snapshot.sequence - after !== events.length) return entry.conversation
    return { events }
  }
  function record(event: NativeEvent) {
    entry.conversation.history.at(-1)?.events.push(display(event))
    buffer.push(event)
    if (buffer.length > 128) buffer.shift()
  }
  return {
    subscribe,
    refresh,
    replay,
    record,
    reset() {
      buffer.length = 0
    },
    publish(event: NativeEvent) {
      for (const listener of listeners) listener(event)
    },
    dispose() {
      listeners.clear()
      resets.clear()
    }
  }
}
