/**
 * Was ein Chat außer Text kennt: Entscheidungen und Clickdummys. Beide stehen einmal im Verlauf, in der Reihe über dem Feld und in der
 * Projektsuche; geschrieben wird immer im Composer. Rechner und Handy teilen sich diesen Ablauf.
 */
import { computed, nextTick, ref, watch, type ComputedRef } from 'vue'
import type { Own, Running } from './lauf'
import type { texts } from './texte'

export interface Decision {
  kind: 'decision'
  id: string
  title: string
  question: string
  options: string[]
  chosen?: string | undefined
  result?: string | undefined
  state: 'open' | 'answered' | 'declined'
}
export interface Prototype {
  kind: 'prototype'
  id: string
  title: string
  version: number
  state: 'new' | 'noted' | 'accepted'
}
interface Run<Chat> {
  begin: (chat: Chat) => void
  send: (chat: Chat, row: Own) => void
}
/** Eine eigene Antwort oder Rückfrage: Sie belegt das Feld, der angefangene Text kommt danach zurück. */
interface Intent {
  kind: 'own' | 'ask'
  id: string
  title: string
  kept: string
}
export function useParts<Chat extends Running>(parts: { chat: ComputedRef<Chat | undefined>; run: Run<Chat>; words: (typeof texts)['de']; field: () => { text: string } | undefined; focus: () => void }) {
  const { chat, run, words, field, focus } = parts
  const intent = ref<Intent>()
  const viewed = ref<string>()
  const find = (id: string | undefined) => chat.value?.messages.find((row): row is Decision | Prototype => (row.kind === 'decision' || row.kind === 'prototype') && row.id === id)
  const decision = (id: string): Decision | undefined => {
    const row = find(id)
    return row?.kind === 'decision' && row.state === 'open' ? row : undefined
  }
  function end(): void {
    const box = field()
    if (intent.value && box) box.text = intent.value.kept
    intent.value = undefined
  }
  // Wer den Chat wechselt, nimmt die Absicht nicht mit; der Text bleibt beim alten.
  watch(chat, (now, before) => {
    if (now === before) return
    intent.value = undefined
    viewed.value = undefined
  }, { flush: 'sync' })
  function settle(id: string, state: 'answered' | 'declined', result?: string): void {
    const row = decision(id)
    if (!row || !chat.value) return
    Object.assign(row, { state, result })
    run.begin(chat.value)
    focus()
  }
  return {
    intent,
    end: () => (end(), focus()),
    start(id: string, kind: Intent['kind']): void {
      const row = decision(id)
      const box = field()
      if (!row || !box) return
      end()
      intent.value = { kind, id, title: row.title, kept: box.text }
      box.text = ''
      focus()
    },
    /** Nimmt den Text des Felds, wenn gerade eine Absicht läuft. */
    take(): boolean {
      const now = intent.value
      const text = field()?.text.trim()
      if (!now || !text || !chat.value) return false
      end()
      if (now.kind === 'own') settle(now.id, 'answered', text)
      else run.send(chat.value, { kind: 'own', text, carried: { from: undefined, files: [], ticket: '', extra: words.card.about(now.title) } })
      return true
    },
    choose(id: string, option: string): void {
      const row = decision(id)
      if (row) row.chosen = option
    },
    answer: (id: string) => settle(id, 'answered', decision(id)?.chosen),
    decline: (id: string) => settle(id, 'declined'),
    viewed: computed(() => {
      const row = find(viewed.value)
      return row?.kind === 'prototype' ? row : undefined
    }),
    view: (id: string | undefined) => void (viewed.value = id),
    accept(id: string): void {
      const row = find(id)
      if (row?.kind !== 'prototype' || !chat.value) return
      row.state = 'accepted'
      viewed.value = undefined
      run.send(chat.value, { kind: 'own', text: words.card.accepted(row.title, row.version) })
    },
    /** Aus der Reihe zur Karte im Verlauf. */
    goTo(id: string): void {
      if (find(id)?.kind === 'prototype') return void (viewed.value = id)
      viewed.value = undefined
      void nextTick(() => {
        const card = document.querySelector<HTMLElement>(`[data-card="${id}"]`)
        card?.scrollIntoView({ block: 'center' })
        card?.focus({ preventScroll: true })
      })
    }
  }
}
