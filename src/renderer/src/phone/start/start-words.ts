/** Wie Berechtigungen und Aufwand einer neuen Session heißen, im Eingabefeld und in der Meldung darüber. */
import type { Messages } from '../../../../shared/i18n'
import { targets } from '../../../../shared/provider-settings'
import type { StartChoice } from './start-choice'

export const accessWords = ({ nativeOptions, nativeDecision }: Messages): Record<StartChoice['profile'], string> => ({
  'read-only': nativeOptions.profiles['read-only'],
  approval: nativeOptions.fileApproval,
  'ask-first': nativeOptions.askFirst,
  'allow-all': nativeDecision.all
})

/** Bei Ollama heißt der Aufwand „Denken“, wie in der App. */
export const canThink = (provider: string): boolean => provider === targets.ollama.instanceId

/** Leer: Anbieterstandard. */
export function effortWord({ nativeOptions: words }: Messages, provider: string, id: string): string {
  if (canThink(provider)) return id ? words.thinking.on : words.thinking.off
  if (!id) return words.providerDefault
  return Object.entries(words.efforts).find(([key]) => key === id)?.[1] ?? id
}
