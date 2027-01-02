/** Eine erste Abfrage pro Formular. Auch eine bereits fällige Sicherung wartet auf
 * die geladene Revision. Nach einem Schreibkonflikt bleibt die eigene Eingabe stehen. */
export function prPromptQueue<T extends { prompt: string }>(
  read: (draft: T) => Promise<void>,
  write: (draft: T, submitting: boolean) => Promise<boolean>
) {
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
      await reading
    } finally {
      if (!draft.prompt && queue.get(draft) === reading) queue.delete(draft)
    }
  }

  function savePrompt(draft: T, submitting = false) {
    const text = draft.prompt
    const saved = (queue.get(draft) ?? Promise.resolve())
      .then(async () => {
        // Erst nach dem Klick hinzugekommenen Text sichern, vor dem Versand aber zeigen.
        const changed = submitting && draft.prompt !== text
        const ok = await write(draft, submitting && !changed)
        return ok && !changed
      })
      .catch(() => false)
    queue.set(draft, saved)
    return saved
  }
  return { restorePrompt, savePrompt }
}
