import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import WorktreeBusyDialog from '@src/renderer/src/components/dialogs/WorktreeBusyDialog.vue'
import { useSessionsStore } from '@src/renderer/src/stores/sessions'
import { useWorkflowStateStore } from '@src/renderer/src/stores/workflow-state'
import { useWorktreesStore } from '@src/renderer/src/stores/worktrees'
import type { WorktreeState } from '@src/shared/git/worktrees'
import { session, snapshot, ticket } from '@tests/unit/builders'
import { mountWithApp } from '@tests/unit/mount'

let mounted: { unmount(): void } | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

/** Die Angabe zum Worktree in der Rückfrage, bei diesem Zustand. */
async function worktreeLine(state: WorktreeState | null): Promise<string[]> {
  const path = '/repo.worktrees/board-12'
  const running = session({ id: 'a', status: 'running' })
  const { wrapper } = mountWithApp(WorktreeBusyDialog, {
    attach: true,
    props: {
      question: {
        path,
        sessionId: running.id,
        request: { folder: '', name: '', prompt: '', worktree: { kind: 'existing', path } },
        subject: {},
        offersNew: true
      }
    }
  })
  mounted = wrapper
  useSessionsStore().sessions = [running]
  useWorkflowStateStore().snapshot = snapshot({
    tickets: [ticket({ feature: 'board', number: '12', status: 'resolved', path: '.scratch/board/issues/12-karte.md' })]
  })
  const owner = { kind: 'ticket', feature: 'board', number: '12' } as const
  useWorktreesStore().worktrees = [{ path, branch: 'minimap/board/12-karte', base: 'main', owner, state, since: 1 }]
  await flushPromises()
  return wrapper.findAll('.busy-worktree > :not(svg):not(.sep)').map((part) => part.text())
}

describe('WorktreeBusyDialog: der Zustand des Worktrees (worktree-management/05, 28)', () => {
  it('steht in denselben Worten da wie in Kopf und Reiter', async () => {
    expect(await worktreeLine({ kind: 'dirty', commits: 3 })).toEqual([
      'board-12',
      '3 Commits voraus · offene Änderungen · Ticket erledigt'
    ])
  })

  it('fehlt, solange er nicht feststeht', async () => {
    expect(await worktreeLine(null)).toEqual(['board-12'])
  })
})
