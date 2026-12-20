/**
 * Die Ansicht des Dev-Browsers im Fenster (agent-driven-interactions/61): Der Hauptprozess bittet genau ein Fenster
 * der Umgebung (das mit dem Fokus, sonst das erste), den Prototyp zu zeigen, und wartet auf dessen Antwort. Ohne
 * Fenster `no-window`; meldet das Fenster einen offenen Entwurf, `draft-open`; sonst und ohne Antwort in der Frist
 * `view-failed`.
 * Eine Antwort zählt nur vom gefragten Fenster und nur für die gefragte Ansicht.
 */
import type { AbsolutePath } from '../../shared/brands'
import { studioDev, type DEV_SHOWN } from '../../shared/contract/studio-dev'
import type { StudioRefusal } from '../../shared/studio/studio-refusal'
import { publish } from '../page/publish'
import type { WindowConnection } from '../ports/connection'
import type { Disposable } from '../ports/disposable'
import type { DevShow } from './dev-browser'

type Page = Pick<WindowConnection, 'pageId' | 'isClosed' | 'send'>
type Shown = { ok: true } | { reason: StudioRefusal }

/** So lange wartet der Hauptprozess auf die Antwort des Fensters. */
const SHOW_WAIT_MS = 10_000

interface DevViewParts {
  /** Die offenen Fenster dieser Umgebung. */
  pagesOf(environment: AbsolutePath): Page[]
  /** Die Nummer der Seite mit dem Fokus, wenn eine. */
  focused(): number | undefined
  timer?: (ms: number, done: () => void) => Disposable
}

const defaultTimer = (ms: number, done: () => void): Disposable => {
  const handle = setTimeout(done, ms)
  handle.unref?.()
  return { dispose: () => clearTimeout(handle) }
}

export function createDevViews(parts: DevViewParts) {
  const timer = parts.timer ?? defaultTimer
  const waiting = new Map<string, { pageId: number; done: (shown: Shown) => void }>()

  const show: DevShow = (environment, target, view) =>
    new Promise<Shown>((resolve) => {
      const pages = parts.pagesOf(environment).filter((page) => !page.isClosed())
      const focused = parts.focused()
      const page = pages.find(({ pageId }) => pageId === focused) ?? pages[0]
      if (!page) return resolve({ reason: 'no-window' })
      const expiry = timer(SHOW_WAIT_MS, () => done({ reason: 'view-failed' }))
      function done(shown: Shown): void {
        if (waiting.get(view)?.done !== done) return
        waiting.delete(view)
        expiry.dispose()
        resolve(shown)
      }
      waiting.get(view)?.done({ reason: 'view-failed' })
      waiting.set(view, { pageId: page.pageId, done })
      publish(page, studioDev.show, { view, prototypeId: target.prototypeId, source: target.source })
    })

  return {
    show,
    /** Die Antwort des Fensters auf `show`. */
    shown(sender: Pick<WindowConnection, 'pageId'>, view: string, outcome: (typeof DEV_SHOWN)[number]): void {
      const entry = waiting.get(view)
      if (entry?.pageId !== sender.pageId) return
      entry.done(outcome === 'shown' ? { ok: true } : { reason: outcome === 'draft-open' ? outcome : 'view-failed' })
    }
  }
}

export type DevViews = ReturnType<typeof createDevViews>
