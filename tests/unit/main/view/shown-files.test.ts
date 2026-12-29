/** Die Frage an ein Fenster, welche Dateien es zeigt, vor und nach einer Aufnahme (agenten-zugriff/65). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { createShownFiles } from '@src/main/view'
import { absolutePath } from '@src/shared/brands'
import { view } from '@src/shared/contract/view'
import { fakePage } from '@tests/fakes/connection'

const shown = { environment: '/repo', entries: ['a.md'], other: false }

function setup() {
  const page = fakePage(1)
  const other = fakePage(2)
  const scopes = createConnectionScopes(vi.fn())
  const registry = {
    pages: () => [page, other],
    environmentOf: () => ({ path: absolutePath('/repo'), name: 'repo' })
  }
  const files = createShownFiles({ registry, scopeOf: scopes.scopeOf })
  const question = (index: number) =>
    page.send.mock.calls[index] as unknown as [string, { requestId: number; capture: number; last: boolean }]
  return { files, page, other, question, scopes, registry }
}

describe('createShownFiles', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('fragt nur das gemeinte Fenster, zweimal mit derselben Aufnahme; nur dessen Antwort zählt', async () => {
    const { files, page, other, question } = setup()
    const watch = files.watchShown(page.id)
    const first = watch.next(false)
    const [channel, asked] = question(0)
    expect(channel).toBe(view.askShownFiles.channel)
    expect(asked).toMatchObject({ last: false })
    files.answered(other, { requestId: asked.requestId, shown: { ...shown, entries: ['fremd'] } })
    files.answered(page, { requestId: asked.requestId, shown })
    await expect(first).resolves.toEqual(shown)
    const second = watch.next(true)
    const [, again] = question(1)
    expect(again).toMatchObject({ capture: asked.capture, last: true })
    files.answered(page, { requestId: again.requestId, shown })
    await expect(second).resolves.toEqual(shown)
    expect(other.send).not.toHaveBeenCalled()
  })

  it('bindet die zweite Frage an dieselbe Seite und denselben Verbindungsbereich', async () => {
    for (const change of ['Neuladen', 'andere Seite', 'anderer Ordner']) {
      const { files, page, question, scopes, registry } = setup()
      const watch = files.watchShown(page.id)
      const first = watch.next(false)
      files.answered(page, { requestId: question(0)[1].requestId, shown })
      await expect(first).resolves.toEqual(shown)
      if (change === 'Neuladen') scopes.endScopeOf(page, 'reload')
      if (change === 'andere Seite') registry.pages = () => [{ ...page, pageId: 7 }]
      if (change === 'anderer Ordner') registry.environmentOf = () => ({ path: absolutePath('/neu'), name: 'neu' })
      const last = watch.next(true)
      expect(page.send, change).toHaveBeenCalledTimes(1)
      await expect(last).resolves.toBeUndefined()
    }
  })

  it('verwirft eine gerade eingetroffene Antwort beim Ende der Verbindung', async () => {
    const { files, page, scopes, question } = setup()
    const first = files.watchShown(page.id).next(false)
    files.answered(page, { requestId: question(0)[1].requestId, shown })
    scopes.endScopeOf(page, 'reload')
    await expect(first).resolves.toBeUndefined()
  })

  it('zwei Aufnahmen desselben Fensters haben eigene Nummern', () => {
    const { files, page, question } = setup()
    void files.watchShown(page.id).next(false)
    void files.watchShown(page.id).next(false)
    expect(question(0)[1].capture).not.toBe(question(1)[1].capture)
  })

  it('ein unbekanntes und ein stummes Fenster antworten nicht', async () => {
    const { files, page } = setup()
    await expect(files.watchShown('window-9').next(false)).resolves.toBeUndefined()
    const silent = files.watchShown(page.id).next(false)
    await vi.advanceTimersByTimeAsync(2_500)
    await expect(silent).resolves.toBeUndefined()
  })
})
