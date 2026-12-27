/** Schwärzt nur die Kopie für die Ablage. Das sichtbare Gespräch und die Freigabe bleiben unverändert. */
import type { NativeEntry } from './native-store'
import { redact, redactionStream } from './harness-interceptors'
import type { RulesFor } from './harness-native'

function maskChunks(chunks: { text: string }[], patterns: readonly string[]) {
  if (!chunks.length) return
  const stream = redactionStream(patterns)
  const text = chunks.map((chunk) => stream.push(chunk.text)).join('') + stream.finish()
  let offset = 0
  for (const chunk of chunks) {
    const end = offset + chunk.text.length
    chunk.text = text.slice(offset, end)
    offset = end
  }
}

export function journalCopy(entry: NativeEntry, rules?: RulesFor) {
  const patterns = rules?.(entry.environment).patterns
  if (!patterns?.length) return entry
  const copy = structuredClone(entry)
  const mask = (text: string) => redact(text, patterns)
  for (const turn of copy.conversation.history) {
    turn.prompt = mask(turn.prompt)
    if (turn.promptPrefix) turn.promptPrefix = mask(turn.promptPrefix)
    for (const ref of turn.references) if ('text' in ref) ref.text = mask(ref.text)
    maskChunks(
      turn.events.filter((e) => e.kind === 'text-delta'),
      patterns
    )
    maskChunks(
      turn.events.filter((e) => e.kind === 'reasoning'),
      patterns
    )
    for (const event of turn.events) {
      if (event.kind === 'steered') event.text = mask(event.text)
      if (event.kind === 'block' && 'text' in event.block) event.block.text = mask(event.block.text)
      if (event.kind !== 'tool') continue
      const { tool } = event
      if (tool.target) tool.target = mask(tool.target)
      if (tool.output) tool.output.text = mask(tool.output.text)
      if (tool.diff) tool.diff.text = mask(tool.diff.text)
    }
  }
  return copy
}
