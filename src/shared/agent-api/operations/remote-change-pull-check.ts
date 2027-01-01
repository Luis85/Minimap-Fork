/** Ein gekoppeltes Gerät ändert die eigenen Checks eines Pull Requests (checks/21), mit dem Recht, Freigaben zu erteilen. */
import * as v from 'valibot'
import type { PullCheckRefusal } from '../../pr-checks'
import { deviceInputs } from '../device-inputs'
import { defineOperation, type OwnReasonClass } from '../define-operation'

export const remoteChangePullCheck = defineOperation({
  id: 'remote.change-pull-check',
  useCase: 'remote-change-pull-check',
  callers: 'device',
  needsApp: true,
  access: 'control',
  effect: 'write',
  idempotent: false,
  input: deviceInputs['remote.change-pull-check'],
  output: v.strictObject({ pushed: v.boolean() }),
  reasons: {
    gone: 'absent',
    ...{ changed: 'conflict', exists: 'conflict' },
    ...{ 'no-branch': 'other', 'pull-closed': 'other', referenced: 'other', invalid: 'other', 'no-document': 'other' },
    ...{ terminal: 'other', uncommitted: 'other', failed: 'other' }
  } as const satisfies Record<PullCheckRefusal, OwnReasonClass>,
  description:
    'Add, change or delete a check that belongs to one open pull request only, from a paired device that may approve. The ' +
    'file gets its own commit in the branch, and the commit is pushed unless the branch has other unpushed commits. ' +
    'gone: there is no such pull request or check. no-branch: no folder on this computer has its branch. pull-closed: it ' +
    'is merged or closed. changed: the file has another content by now. exists: a check already has this title. ' +
    'referenced: a group still names it. invalid: the value does not fit. no-document: there is no Markdown document at this path in the branch. terminal: this project needs hooks or ' +
    'signatures, or a merge is under way. uncommitted: the file is written, but the commit failed. failed: nothing changed.'
})
