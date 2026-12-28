/** Ein Tab mit geänderter Datei während einer Rückfrage, mit und ohne Ansichten im Register (oberflaechen-architektur/23). */
import { beforeEach, describe } from 'vitest'
import { settle, slowSave, typedFile } from '../frame/leave-probe.testutil'
import { followWindow, w } from './old-guards.leave.testutil'

/** In beiden Betriebsarten dieselben Fälle ausführen. */
export function duringLeave(tests: () => void): void {
  beforeEach(() => followWindow(true))
  describe.each(['ohne Ansicht mit `leave`', 'mit einer'])('Während eines Weges, %s', (how) => {
    beforeEach(() => {
      if (how !== 'mit einer') w.offer()
    })
    tests()
  })
}

export const isOpen = (path: string) => w.viewTabs.paneOfFile(path) !== undefined

/** Eine geänderte Datei in ihrem Feld; mit `slow` wartet jedes Sichern auf `done`. */
export function edited(path: string, slow = false) {
  const typed = typedFile(path, 'neu')
  const waiting: ReturnType<typeof slowSave>[] = []
  const save = (): Promise<boolean> => {
    const text = typed.text
    const next = slowSave(() => (typed.disk = text))
    const saved = next.decision.save()
    if (slow) waiting.push(next)
    else next.done()
    return saved
  }
  Object.assign(typed.guard, { save, autoSave: save })
  const pane = w.viewTabs.paneOfFile(path)!
  w.editing.register(pane, typed.guard)
  return Object.assign(typed, {
    done: async () => (waiting.shift()?.done(), settle()),
    /** Was die Vorschau beim Abbau tut (`use-preview-feed.ts`). */
    unmount(): void {
      if (!w.editing.park(pane, typed.guard, () => isOpen(path))) w.editing.unregister(pane, typed.guard)
    },
    /** Und beim Aufbau, wenn der Tab zurückkommt: Ein neuer Wächter nimmt den gehaltenen Entwurf auf. */
    remount(): ReturnType<typeof typedFile> {
      // Die Felder haben eigene Wächter, schreiben aber dieselbe Datei.
      const again = typedFile(path, w.editing.takeParked(path)!.draft, typed)
      w.editing.register(pane, again.guard)
      return again
    }
  })
}
