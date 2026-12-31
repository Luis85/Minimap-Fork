import { watch, type Ref } from 'vue'
import { consume, type Draft } from '../sessions/native-queue'
import { latest } from '../util/latest'

/** Eine späte Bestätigung räumt nur die seither unveränderten Teile der aktuellen Eingabe ab. */
export function useNativeInput(draft: Draft, observing: Ref<boolean>, active: () => boolean) {
  // Der Verbindungsabbruch entwertet den Klick vor dem Start. Nach dem Start
  // zählt für jeden Teil der Eingabe auch eine Änderung zurück zum alten Wortlaut.
  const nextInput = latest()
  // Der Beobachter erfasst auch Änderungen aus dem Store. Eine erneute Wahl
  // ohne Wertwechsel melden Textfeld und Zitat zusätzlich selbst.
  const edits = { text: 0, quote: 0 }
  function edited(part: keyof typeof edits) {
    edits[part]++
  }
  watch(
    [() => draft.text, () => draft.quote, observing],
    ([text, quote, readOnly], [oldText, oldQuote]) => {
      if (text !== oldText) edited('text')
      if (quote !== oldQuote) edited('quote')
      if (readOnly) nextInput()
    },
    { flush: 'sync' }
  )
  function trackInput(message: Parameters<typeof consume>[1]) {
    const current = nextInput()
    const { text, quote } = edits
    return () => {
      if (!current() || !active()) return
      consume(draft, message, { text: text === edits.text, quote: quote === edits.quote })
    }
  }
  return { edited, nextInput, trackInput }
}
