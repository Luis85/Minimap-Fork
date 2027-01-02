/** Eine erste Abfrage pro Formular. Auch eine bereits fällige Sicherung wartet auf
 * die geladene Revision. Nach einem Schreibkonflikt bleibt die eigene Eingabe stehen. */
export function prPromptQueue<T extends { prompt: string }>(
  read: (draft: T) => Promise<boolean>,
  write: (draft: T, submitting: boolean) => Promise<boolean>
) {
  const unread = new WeakSet<T>()
  const queue = new WeakMap<T, Promise<unknown>>()

  async function restorePrompt(draft: T) {
    const pending = queue.get(draft)
    if (pending) {
      await pending
      return
    }
    const reading = read(draft)
    queue.set(draft, reading)
    try {
      if (await reading) unread.delete(draft)
      else unread.add(draft)
    } finally {
      if ((!draft.prompt || unread.has(draft)) && queue.get(draft) === reading) queue.delete(draft)
    }
  }

  function savePrompt(draft: T, submitting = false) {
    const text = draft.prompt
    // Nur eine neue Aktion versucht das Lesen erneut. Eine wartende Sicherung
    // darf nach einem Lesefehler weder überschreiben noch versenden.
    if (unread.has(draft) && !queue.has(draft)) void restorePrompt(draft)
    const saved = (queue.get(draft) ?? Promise.resolve())
      .then(async () => {
        if (unread.has(draft)) return false
        // Erst nach dem Klick hinzugekommenen Text sichern, vor dem Versand aber zeigen.
        const changed = submitting && draft.prompt !== text
        const ok = await write(draft, submitting && !changed)
        return ok && changed ? ('promptChanged' as const) : ok
      })
      .catch(() => false)
      .finally(() => {
        if (unread.has(draft) && queue.get(draft) === saved) queue.delete(draft)
      })
    queue.set(draft, saved)
    return saved
  }
  return { restorePrompt, savePrompt }
}
