/** Wie ein Pull Request vom Handy heißt: `planned`, sonst wie sein Chat, sonst `fallback`. Eine Zeile. */
import { nativeName } from '../../shared/sessions/native-name'
import { startOf } from '../../shared/util/cut-text'
import type { NativeItem } from './sources'

const TITLE_CHARS = 200

export function publishTitle({ entry }: NativeItem, planned: string | undefined, fallback: string): string {
  const name = planned ?? nativeName(entry.title, entry.conversation.history[0]?.prompt) ?? fallback
  return startOf(name.replace(/\s+/g, ' ').trim(), TITLE_CHARS)
}
