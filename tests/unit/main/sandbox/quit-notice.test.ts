import { existsSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { mayQuit } from '@src/main/quit/quit'
import { fakePage } from '@tests/fakes/connection'
import { sandboxAtQuit } from './at-quit.testutil'
import { agent, changed, tempPlace } from './deletion.testutil'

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
    const page = fakePage(7)
    const dialog = { message: vi.fn() }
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
    const accepted = await mayQuit({
      openSessions: async () => [],
      runningShells: async () => 0,
      terminals: { stopsSucceeded: async () => true },
      windows: { environmentPages: () => [{ page }], focusedPage: () => page, pages: () => [page] },
      leave: { askToLeave: async () => true, stillAllowed: () => valid && target.work.stopped.length === 0 },
      quitQuestion: { askQuit: async () => ({ choice: 'keep', sandboxes: [{ id: path.slice(-6), choice: 'keep' }] }) },
      sandboxes: target.quitting,
      dialog,
      log: target.log
    } as never)
    expect(accepted).toBe(false)
    expect(existsSync(path)).toBe(result !== 'verschoben')
    expect(page.send.mock.calls).toEqual([['app.notice', { calm: true, message: 'Beenden abgebrochen. ' + message }]])
    expect(target.refused).not.toHaveBeenCalled()
    expect(dialog.message).not.toHaveBeenCalled()
  } finally {
    await clean()
  }
})
