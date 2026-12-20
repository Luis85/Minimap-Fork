/** Die Ansicht des Dev-Browsers im Fenster der Umgebung (agent-driven-interactions/61): Frage und Antwort. */
import { describe, expect, it, vi } from 'vitest'
import type { AbsolutePath } from '@src/shared/brands'
import { createDevViews } from '@src/main/studio/dev-view'

const env = '/projekt' as AbsolutePath
const target = { prototypeId: 'pr-01m9fht620fjwa6c2v', source: { kind: 'file' as const, path: 'docs/a.html' } }
const page = (pageId: number) => ({ pageId, isClosed: () => false, send: vi.fn() })

function rig(pages: ReturnType<typeof page>[], focused?: number) {
  let expire: (() => void) | undefined
  const views = createDevViews({
    pagesOf: () => pages,
    focused: () => focused,
    timer: (_ms, done) => {
      expire = done
      return { dispose: () => (expire = undefined) }
    }
  })
  return { views, expire: () => expire?.() }
}

describe('Ansicht des Dev-Browsers im Fenster (agent-driven-interactions/61)', () => {
  it('fragt nur das Fenster mit dem Fokus und zählt nur dessen Antwort für diese Ansicht', async () => {
    const [one, two] = [page(1), page(2)]
    const { views } = rig([one, two], 2)
    const shown = views.show(env, target, 'dv-1')
    expect(one.send).not.toHaveBeenCalled()
    expect(two.send).toHaveBeenCalledExactlyOnceWith('studio-dev.show', { view: 'dv-1', ...target })
    views.shown({ pageId: 1 }, 'dv-1', 'shown')
    views.shown({ pageId: 2 }, 'dv-9', 'shown')
    views.shown({ pageId: 2 }, 'dv-1', 'shown')
    expect(await shown).toEqual({ ok: true })
  })

  it('ohne Fenster der Umgebung no-window; ein offener Entwurf bleibt und heißt draft-open', async () => {
    expect(await rig([]).views.show(env, target, 'dv-1')).toEqual({ reason: 'no-window' })
    const { views } = rig([page(1)])
    const shown = views.show(env, target, 'dv-1')
    views.shown({ pageId: 1 }, 'dv-1', 'draft-open')
    expect(await shown).toEqual({ reason: 'draft-open' })
  })

  it('ohne Antwort in der Frist view-failed; eine späte Antwort ändert nichts mehr', async () => {
    const { views, expire } = rig([page(1)])
    const shown = views.show(env, target, 'dv-1')
    expire()
    views.shown({ pageId: 1 }, 'dv-1', 'shown')
    expect(await shown).toEqual({ reason: 'view-failed' })
    const again = views.show(env, target, 'dv-2')
    views.shown({ pageId: 1 }, 'dv-2', 'failed')
    expect(await again).toEqual({ reason: 'view-failed' })
  })
})
