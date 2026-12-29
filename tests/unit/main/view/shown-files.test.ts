/** Die Frage an ein Fenster, welche Dateien es zeigt, vor und nach einer Aufnahme (agenten-zugriff/65). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { createShownFiles } from '@src/main/view'
import { view } from '@src/shared/contract/view'
import { fakePage } from '@tests/fakes/connection'

const shown = { environment: '/repo', entries: ['a.md'], other: false }

function setup() {
  const page = fakePage(1)
  const other = fakePage(2)
  const files = createShownFiles({
    registry: { pages: () => [page, other] },
    scopeOf: createConnectionScopes(vi.fn()).scopeOf
  })
  const question = (index: number) =>
    page.send.mock.calls[index] as unknown as [string, { requestId: number; capture: number; last: boolean }]
  return { files, page, other, question }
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
