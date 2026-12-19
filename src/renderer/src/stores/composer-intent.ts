import { defineStore } from 'pinia'
import { shallowRef } from 'vue'
import type { ComposerIntent } from '../sessions/composer-intent'

/** Eine offene Absicht mit ihrem eigenen Feld; der Nachrichtenentwurf der Session bleibt unberührt. */
export interface OpenIntent {
  intent: ComposerIntent
  text: string
  /** Das Wort, warum die letzte Aktion nicht ging; fehlt ohne. */
  problem?: string | undefined
}

/**
 * Je Session höchstens eine Absicht im Composer (native-agent-sessions/47): eigene Antwort, Rückfrage oder Bitte um
 * Darstellung. Sie überdauert einen Wechsel der Ansicht, nicht aber einen Neustart: Ihr Text gehört nicht zum
 * gespeicherten Nachrichtenentwurf, eine eigene Antwort steht erst nach „Übernehmen“ im lokalen Entwurf.
 */
export const useComposerIntentStore = defineStore('composer-intent', () => {
  const open = shallowRef<Record<string, OpenIntent>>({})

  function begin(sessionId: string, intent: ComposerIntent): void {
    open.value = { ...open.value, [sessionId]: { intent, text: intent.text ?? '' } }
  }

  function update(sessionId: string, parts: Partial<Omit<OpenIntent, 'intent'>>): void {
    const current = open.value[sessionId]
    if (current) open.value = { ...open.value, [sessionId]: { ...current, ...parts } }
  }

  function end(sessionId: string): void {
    const { [sessionId]: _old, ...rest } = open.value
    open.value = rest
  }

  return { open, begin, update, end }
})
