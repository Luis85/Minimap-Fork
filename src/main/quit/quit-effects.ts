/** Ein ruhiger Hinweis bei Widerruf, wenn ein Teil der Arbeit schon beendet wurde oder scheiterte. */
import type { SessionId } from '../../shared/brands'
import { app } from '../../shared/contract/app'
import { messages } from '../../shared/i18n/current'
import { publish } from '../page/publish'
import { readyToAsk } from '../page/window-question'
import type { QuitEffects } from '../ports/quit-effects'
import type { WindowRegistry } from '../ports/window-registry'

export function quitEffects(
  windows: Pick<WindowRegistry, 'focusedPage' | 'pages'>,
  isCurrent?: () => boolean
): QuitEffects {
  // Nach /bg können zwei Einträge dieselbe laufende Session bezeichnen.
  const stopped = new Set<SessionId>()
  const failed = new Set<SessionId>()
  let moved = 0
  let moveFailed = false
  let shown = false

  return {
    session(id, state) {
      if (state === 'stopped') stopped.add(id)
      else failed.add(id)
    },
    sandbox(state) {
      if (state === 'moved') moved++
      else moveFailed = true
    },
    notify() {
      // System oder Kern ziehen das Ende durch, auch während der Verlauf noch gesichert wird.
      if (isCurrent?.() === false) return
      if (shown || !(stopped.size || failed.size || moved || moveFailed)) return
      const focused = windows.focusedPage()
      const page = focused && readyToAsk(focused) ? focused : windows.pages().find(readyToAsk)
      if (!page) return
      const text = messages().dialogs.quit
      const message = [
        text.cancelled,
        stopped.size && text.alreadyStopped(stopped.size),
        failed.size && text.stopFailed(failed.size),
        moved && text.alreadyMoved(moved),
        moveFailed && text.moveFailed
      ]
        .filter(Boolean)
        .join(' ')
      shown = true
      publish(page, app.notice, { message, calm: true })
    }
  }
}
