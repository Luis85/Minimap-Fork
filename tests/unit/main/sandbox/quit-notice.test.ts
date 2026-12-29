import { existsSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { mayQuit } from '@src/main/quit/quit'
import { fakePage } from '@tests/fakes/connection'
import { sandboxAtQuit } from './at-quit.testutil'
import { agent, changed, tempPlace } from './deletion.testutil'

async function ask(target: ReturnType<typeof sandboxAtQuit>, paths: string[], stillAllowed: () => boolean) {
  const page = fakePage(7)
  const dialog = { message: vi.fn() }
  const accepted = await mayQuit({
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
