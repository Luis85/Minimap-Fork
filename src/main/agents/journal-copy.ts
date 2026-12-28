import * as v from 'valibot'
import { absolutePathSchema, type AbsolutePath } from '../../shared/brands'
import type { JournalEntry } from '../../shared/agents/world'

type Mask = (text: string) => string
export type JournalMask = () => (environments: ReadonlySet<AbsolutePath>) => Mask | 'unavailable' | undefined

/** Ein Journal kann Nachrichten aus mehreren Arbeitskopien enthalten. */
export function rememberEnvironments(entry: JournalEntry, environments: Set<AbsolutePath>) {
  if (entry.kind === 'tick' && entry.input.type === 'message')
    environments.add(v.parse(absolutePathSchema, entry.input.environment))
  if (entry.kind === 'world')
    for (const chat of Object.values(entry.world.chats))
      for (const message of chat.messages) environments.add(v.parse(absolutePathSchema, message.environment))
}

/** E359. Nur Nutztexte in der Kopie schwärzen. Kennungen, Vorlagen und Zustellschlüssel bleiben erhalten. */
export function journalCopy(entry: JournalEntry, mask: Mask | undefined): JournalEntry {
  if (!mask) return entry
  const copy = structuredClone(entry)
  let changed = false
  const hide = (text: string) => {
    const safe = mask(text)
    if (text !== safe) changed = true
    return safe
  }
  if (copy.kind === 'sent') {
    if (copy.text) copy.text = hide(copy.text)
  } else if (copy.kind === 'tick') {
    const input = copy.input
    if (input.type === 'message') input.text = hide(input.text)
    if (input.type === 'effect-ended' && input.value) input.value = hide(input.value)
    if (input.type === 'thought-ended' && input.answer) input.answer = hide(input.answer)
    for (const effect of copy.effects) if ('view' in effect && effect.view) effect.view = hide(effect.view)
    if (changed && !copy.interventions?.includes('redacted'))
      copy.interventions = ['redacted', ...(copy.interventions ?? [])]
  } else {
    for (const chat of Object.values(copy.world.chats)) {
      for (const message of chat.messages) {
        message.text = hide(message.text)
        if (message.reply) message.reply = hide(message.reply)
      }
      for (const thought of chat.thoughts) if (thought.answer) thought.answer = hide(thought.answer)
      for (const receipt of Object.values(chat.receipts)) {
        if (receipt.text) receipt.text = hide(receipt.text)
        if (receipt.value) receipt.value = hide(receipt.value)
        if ('view' in receipt.effect && receipt.effect.view) receipt.effect.view = hide(receipt.effect.view)
      }
    }
  }
  return copy
}
