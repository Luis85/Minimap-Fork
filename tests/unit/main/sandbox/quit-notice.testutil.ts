import { vi } from 'vitest'
import { mayQuit } from '@src/main/quit/quit'
import { fakePage } from '@tests/fakes/connection'
import type { sandboxAtQuit } from './at-quit.testutil'

export async function ask(
  target: ReturnType<typeof sandboxAtQuit>,
  paths: string[],
  stillAllowed: () => boolean,
  decided?: (value?: boolean) => void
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
