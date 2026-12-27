/**
 * Pull Requests aus mehreren Umgebungen gelesen (git/14): Wer nach einem Schreiben fragt, bekommt auch in einer anderen
 * Umgebung am selben Repository keinen Abruf von davor.
 */
import { expect, it, vi } from 'vitest'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import { absolutePath } from '@src/shared/brands'
import type { PrPlatform } from '@src/shared/pr-platform'
import type { PrAction, PrInspection } from '@src/shared/pull-requests'
import { memoryFiles } from '@tests/fakes/memory-files'
import { codex } from '@tests/support/agent-api-example'
import { BASE, HEAD, recorded } from '@tests/support/pull-request-records'
import { pullRequestService } from '@tests/support/pull-request-service'

const [first, second, third] = ['/projekte/eins', '/projekte/zwei', '/projekte/drei'].map((path) => absolutePath(path))
const platformOf = (repository: string): PrPlatform => ({
  ...{ kind: 'github', repository, number: 7, url: '', draft: false },
  ...{ head: HEAD, labels: [], author: 'Ada' }
})
const inspection: PrInspection = {
  ...{ head: HEAD, base: BASE, dirty: false, diff: '', commits: [] },
  ...{ checks: [], comments: [] }
}
const { signal } = new AbortController()

/** `eins` und `zwei` arbeiten an `org/demo`, `drei` an `org/anders`. */
function world(remote: Partial<PullRequestGit>) {
  const same = memoryFiles(recorded('pr', { platform: platformOf('org/demo') }).file)
  const elsewhere = memoryFiles(recorded('pr', { platform: platformOf('org/anders') }).file)
  const at = (root: string) => (root === third ? elsewhere : same)
  const files: typeof same = {
    ...same,
    list: (root, ...rest) => at(root).list(root, ...rest),
    readText: (root, ...rest) => at(root).readText(root, ...rest)
  }
  return pullRequestService({ files, remote })
}

it.each<[string, PrAction]>([
  [
    'einem Kommentar',
    {
      ...{ kind: 'remote', id: 'pr' },
      request: {
        ...{ op: 'comment', repository: 'org/demo', number: 7, head: HEAD, login: 'Ada' },
        ...{ body: 'Neu', reply: null }
      }
    }
  ],
  ['einem Push', { kind: 'push', id: 'pr', head: HEAD, base: BASE, login: 'Ada' }]
])('nach %s beginnt in jeder Umgebung am selben Repository ein neuer Abruf', async (_name, action) => {
  let comments: string[] = []
  const waiting: (() => void)[] = []
  const inspect = vi.fn<PullRequestGit['inspect']>(async () => {
    const value = { ...inspection, comments }
    await new Promise<void>((go) => waiting.push(go))
    return { value }
  })
  const service = world({
    inspect,
    interact: async (_env, pr) => ({ value: pr }),
    run: async (_env, pr) => ({ value: pr })
  })
  const ask = (root = second!) => service.readingFor(root, codex).inspect('pr', false, signal)
  const early = [ask(), ask(third)]
  await expect.poll(() => inspect.mock.calls.length).toBe(2)
  const listed = await service.list(first!)
  if (!('value' in listed)) throw new Error(listed.reason)
  comments = ['Neu']
  expect(await service.change(first!, listed.value.revision, action)).toHaveProperty('value')
  const late = [ask(), ask(third)]
  await expect.poll(() => inspect.mock.calls.length).toBe(3)
  await new Promise((resolve) => setTimeout(resolve, 20))
  for (const go of waiting) go()
  for (const answer of await Promise.all([...early, late[1]!]))
    expect(answer).toMatchObject({ value: { comments: [] } })
  expect(await late[0]).toMatchObject({ value: { comments: ['Neu'] } })
  // Am anderen Repository hat sich nichts geändert: Dort teilen sich beide den laufenden.
  expect(inspect.mock.calls.map(([root]) => root)).toEqual([second, third, second])
})
