/** Wessen Checks ein Aufrufer meint (checks/13): die seines Worktrees, sonst die der Umgebung, nie die eines fremden Ordners. */
import { expect, it } from 'vitest'
import { checkFolder } from '@src/main/ipc/plugins/checks/folder'
import type { CallerInEnvironment } from '@src/shared/agent-api/caller'
import { absolutePath } from '@src/shared/brands'
import { ownAgent } from '@tests/support/agent-api-example'

const environment = absolutePath('/projekt')
const tree = absolutePath('/projekt/.claude/worktrees/fix')
const folderOf = checkFolder({ rootsOf: () => [tree] }, 'posix')
const working = (workdir: string) =>
  ({
    ...ownAgent,
    environment,
    run: { provider: 'claude', workdir: absolutePath(workdir), runId: 'lauf' }
  }) as CallerInEnvironment

it('ein Agent meint den Worktree, in dem er arbeitet, auch aus einem Unterordner', () => {
  expect(folderOf(working(tree))).toBe(tree)
  expect(folderOf(working(`${tree}/src`))).toBe(tree)
  expect(folderOf(working('/projekt/src'))).toBe(environment)
  expect(folderOf({ kind: 'owner', environment })).toBe(environment)
})

it('genannt gilt nur die Umgebung oder einer ihrer Worktrees', () => {
  expect(folderOf({ kind: 'owner', environment }, tree)).toBe(tree)
  expect(folderOf(working(tree), environment)).toBe(environment)
  expect(folderOf(working(tree), '/fremd')).toBeUndefined()
  expect(folderOf(working(tree), `${tree}/src`)).toBeUndefined()
})
