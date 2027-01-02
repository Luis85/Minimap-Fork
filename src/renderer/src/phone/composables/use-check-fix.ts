/** Rote Prüfungen oder einen Konflikt beheben lassen: wo der Auftrag dazu stehen kann und ob das gerade geht (remote-control/299, 320). */
import { computed } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import { useRemoteText } from './use-remote-text'

interface Fix {
  /** Die Namen der gescheiterten Prüfungen. */
  failed: () => readonly string[]
  /** Der Chat dazu, in dem man weiterschreibt. */
  chat: () => RemoteRow | undefined
  /** Ohne ihn beginnt am Pull Request eine neue Session. */
  begins: () => boolean
  /** Das Eingabefeld des Pull Requests nimmt gerade keinen Vorschlag an. */
  locked: () => boolean
  toChat: (chat: RemoteRow, text: string) => void
  toPull: (text: string) => void
}

export function useCheckFix({ failed, chat, begins, locked, toChat, toPull }: Fix) {
  const t = useRemoteText()
  /** Fehlt, wo niemand einen Auftrag bekäme. */
  const solve = computed(() => {
    if (!(chat() || begins())) return undefined
    return chat() || !locked() ? 'ready' : 'waits'
  })
  const fix = computed(() => (failed().length ? solve.value : undefined))
  /** Legt den Auftrag nur in ein Eingabefeld; abschicken tut ihn der Nutzer. */
  function suggest(text: string): void {
    const at = chat()
    if (at) toChat(at, text)
    else toPull(text)
  }
  return {
    fix,
    solve,
    suggestFix: (): void => suggest(t.value.pulls.fixChecks(failed().join(', '))),
    suggestSolution: (base: string | undefined): void => suggest(t.value.pulls.fixConflict(base))
  }
}
