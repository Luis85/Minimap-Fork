import { existsSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { nativeHistoryGuard } from '@src/main/app/native-lifecycle'
import { setup } from '../app/quit-flow.testutil'
import { mayQuit } from '@src/main/quit/quit'
import { fakePage } from '@tests/fakes/connection'
import { deferred } from '@tests/support/deferred'
import { sandboxAtQuit } from './at-quit.testutil'
import { agent, changed, tempPlace } from './deletion.testutil'

async function ask(
  target: ReturnType<typeof sandboxAtQuit>,
  paths: string[],
  stillAllowed: () => boolean,
  decided?: () => void
) {
  const page = fakePage(7)
  const dialog = { message: vi.fn() }
  const accepted = await mayQuit({
    decided,
    openSessions: async () => [],
    runningShells: async () => 0,
    terminals: { stopsSucceeded: async () => true },
    windows: { environmentPages: () => [{ page }], focusedPage: () => page, pages: () => [page] },
    leave: { askToLeave: async () => true, stillAllowed },
    quitQuestion: {
      askQuit: async () => ({
        choice: 'keep',
        sandboxes: paths.map((path) => ({ id: path.slice(-6), choice: 'keep' }))
      })
    },
    sandboxes: target.quitting,
    dialog,
    log: target.log
  } as never)
  return { accepted, page, dialog }
}

it.each([
  ['verschoben', '1 Sandbox wurde schon verschoben.'],
  ['gescheitert', 'Eine Sandbox ließ sich nicht verschieben.'],
  ['gestoppt', '1 Session ist schon beendet.']
] as const)('meldet nach einem Widerruf während des Umzugs das Ergebnis (%s)', async (result, message) => {
  const { root, temp, clean } = await tempPlace()
  try {
    const target = sandboxAtQuit(root)
    const path = await target.sandbox()
    target.work.changes = async () => changed(1)
    target.chooseFolder.mockResolvedValue(temp)
    let valid = true
    if (result === 'verschoben') {
      target.forget.mockImplementationOnce(async () => {
        valid = false
        return true
      })
    } else if (result === 'gescheitert') {
      target.planData.mockImplementationOnce(async () => {
        valid = false
        throw new Error('IO')
      })
    } else {
      target.work.started.add('aaaa1111')
      target.work.agents = [agent(path)]
    }
    const { accepted, page, dialog } = await ask(target, [path], () => valid && target.work.stopped.length === 0)
    expect(accepted).toBe(false)
    expect(existsSync(path)).toBe(result !== 'verschoben')
    expect(page.send.mock.calls).toEqual([['app.notice', { calm: true, message: 'Beenden abgebrochen. ' + message }]])
    expect(target.refused).not.toHaveBeenCalled()
    expect(dialog.message).not.toHaveBeenCalled()
  } finally {
    await clean()
  }
})

it.each(['Vorbereitung', 'Abschluss'])('meldet beim Abbrechen eines Umzugs die Teilwirkung (%s)', async (when) => {
  const { root, temp, clean } = await tempPlace()
  try {
    const target = sandboxAtQuit(root)
    const paths = [await target.sandbox(), await target.sandbox()]
    target.work.changes = async () => changed(1)
    target.work.started.add('aaaa1111')
    target.work.agents = [agent(paths[0])]
    target.chooseFolder.mockResolvedValue(temp)
    if (when === 'Vorbereitung') {
      target.planData.mockResolvedValueOnce(target.forget).mockImplementationOnce(async () => {
        target.quitting.stopMoving()
        return target.forget
      })
    } else {
      target.forget.mockImplementationOnce(async () => {
        target.quitting.stopMoving()
        return true
      })
    }
    const { accepted, page } = await ask(target, paths, () => true)
    expect(accepted).toBe(false)
    expect(paths.map(existsSync)).toEqual([false, true])
    expect(target.work.stopped).toHaveLength(1)
    expect(page.send.mock.calls).toEqual([
      [
        'app.notice',
        {
          calm: true,
          message: 'Beenden abgebrochen. 1 Session ist schon beendet. 1 Sandbox wurde schon verschoben.'
        }
      ]
    ])
    expect(target.refused).not.toHaveBeenCalled()
  } finally {
    await clean()
  }
})

it.each(['gestoppt', 'gescheitert', 'ohne Antwort', 'paralleler Fehler'])(
  'beachtet beim Abbrechen den noch laufenden Stopp (%s)',
  async (state) => {
    const { root, temp, clean } = await tempPlace()
    const result = deferred<void>()
    try {
      const target = sandboxAtQuit(root, { lookMs: 1_000, removeMs: 5_000 })
      const path = await target.sandbox()
      target.work.changes = async () => changed(1)
      target.work.started.add('aaaa1111')
      target.work.agents = [agent(path)]
      target.chooseFolder.mockResolvedValue(temp)
      target.work.ends = state !== 'gescheitert'
      const started = deferred<void>()
      if (state === 'paralleler Fehler')
        target.work.onEnd = async () => {
          throw new Error('belegt')
        }
      target.work.onStop = () => {
        started.resolve()
        return result.promise
      }
      const quit = ask(target, [path], () => true)
      await started.promise
      target.quitting.stopMoving()
      expect(target.calls.at(-1)).toBe('zeigt 0')
      await new Promise((resolve) => setImmediate(resolve))
      if (state !== 'ohne Antwort') result.resolve()
      const { accepted, page } = await quit
      expect(accepted).toBe(false)
      expect(existsSync(path)).toBe(true)
      expect(target.planData).not.toHaveBeenCalled()
      expect(target.refused).not.toHaveBeenCalled()
      if (state === 'ohne Antwort') expect(page.send).not.toHaveBeenCalled()
      else {
        const text = state !== 'gescheitert' ? '1 Session ist schon beendet.' : '1 Session ließ sich nicht beenden.'
        expect(page.send.mock.calls).toEqual([['app.notice', { calm: true, message: 'Beenden abgebrochen. ' + text }]])
      }
    } finally {
      result.resolve()
      await clean()
    }
  }
)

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
