import { nativeHistoryGuard } from '@src/main/app/native-lifecycle'
import { deferred } from '@tests/support/deferred'
import { sandboxAtQuit } from '../sandbox/at-quit.testutil'
import { agent, changed, tempPlace } from '../sandbox/deletion.testutil'
import { ask } from '../sandbox/quit-notice.testutil'
import { describe, expect, it, vi } from 'vitest'
import { pending, setup } from './quit-flow.testutil'

describe('Der Ablauf beim Beenden nach der Antwort (sandbox-projekt/09)', () => {
  it('ein weiteres Beenden während des Verschiebens unterbricht nichts und fragt nach einem Abbruch nicht noch einmal', async () => {
    const answer = pending<boolean>()
    let decided = () => {}
    const { requestQuit, flow, options, log } = setup(() => [])
    options.ask.mockImplementation((done?: () => void) => {
      decided = done!
      return answer.promise
    })
    requestQuit()
    decided()
    const cancelled = vi.fn()
    requestQuit()
    flow.request(cancelled)
    answer.resolve(false)
    await vi.waitFor(() => expect(cancelled).toHaveBeenCalledOnce())
    expect(options.ask).toHaveBeenCalledOnce()
    expect(log).not.toContain('beendet')
  })

  it('sagt beim Ende der Sitzung Bescheid, bevor die Schritte laufen, und bei jedem Abbruch', async () => {
    const { requestQuit, passes, options, log } = setup(
      (log) => [{ name: 'eins', run: () => void log.push('eins') }],
      async () => false
    )
    options.cancelled.mockImplementation(() => log.push('abgebrochen'))
    options.sessionEnds.mockImplementation(() => log.push('Sitzung endet'))
    requestQuit()
    await vi.waitFor(() => expect(log).toContain('abgebrochen'))
    passes('session-end')
    expect(log.slice(-4)).toEqual(['Sitzung endet', 'eins', 'app.quit', 'beendet'])
  })
})

it.each(['erneut beenden', 'letztes Fenster schließen'])(
  'nimmt während des ausstehenden Stopps nach „Abbrechen“ einen neuen Wunsch an (%s)',
  async (action) => {
    const { root, temp, clean } = await tempPlace()
    const result = deferred<void>()
    try {
      const target = sandboxAtQuit(root)
      const path = await target.sandbox()
      target.work.changes = async () => changed(1)
      target.work.started.add('aaaa1111')
      target.work.agents = [agent(path)]
      target.chooseFolder.mockResolvedValue(temp)
      const started = deferred<void>()
      target.work.onStop = () => {
        started.resolve()
        return result.promise
      }
      const { options, flow, requestQuit, quitted } = setup(() => [])
      options.cancelled.mockImplementation(target.quitting.withdraw)
      options.ask.mockImplementationOnce(async (decided) => (await ask(target, [path], () => true, decided)).accepted)
      requestQuit()
      await started.promise
      target.quitting.stopMoving()
      if (action === 'erneut beenden') requestQuit()
      else {
        const history = nativeHistoryGuard(
          { stop: vi.fn(), flushHistory: () => true, historyRevision: vi.fn() },
          { pages: () => [], focusedPage: () => null },
          { message: vi.fn() }
        )
        history.lastWindowClosed(flow.request)
      }
      expect(options.ask).toHaveBeenCalledOnce()
      result.resolve()
      await vi.waitFor(() => expect(quitted()).toBe(true))
      expect(options.ask).toHaveBeenCalledTimes(2)
      expect(options.cancelled).toHaveBeenCalledOnce()
    } finally {
      result.resolve()
      await clean()
    }
  }
)
