/**
 * Pull Requests aus mehreren Umgebungen und nur lokal gelesen (git/14): Wer nach einem Schreiben fragt, bekommt auch in
 * einer anderen Umgebung am selben Repository keinen Abruf von davor, und der lokale Vergleich hält die Plätze ein.
 */
import { expect, it, vi } from 'vitest'
import { AT_ONCE_FOR_OTHERS } from '@src/main/pull-requests/fetches'
import type { PrWrite, PullRequestGit } from '@src/main/ports/pull-request-git'
import { absolutePath } from '@src/shared/brands'
import type { PrPlatform } from '@src/shared/pr-platform'
import type { PrAction, PrInspection } from '@src/shared/pull-requests'
import { memoryFiles } from '@tests/fakes/memory-files'
import { codex, owner } from '@tests/support/agent-api-example'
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

/** `eins` und `zwei` arbeiten an `org/demo`, `drei` an `org/anders`. In `eins` hat `neu` noch keine Plattform. */
function world(remote: Partial<PullRequestGit>) {
  const same = memoryFiles(recorded('pr', { platform: platformOf('org/demo') }).file)
  const own = memoryFiles({ ...recorded('neu').file, ...recorded('pr', { platform: platformOf('org/demo') }).file })
  const elsewhere = memoryFiles(recorded('pr', { platform: platformOf('org/anders') }).file)
  const at = (root: string) =>
    new Map<string, typeof same>([
      [first!, own],
      [third!, elsewhere]
    ]).get(root) ?? same
  const files: typeof same = {
    ...same,
    list: (root, ...rest) => at(root).list(root, ...rest),
    readText: (root, ...rest) => at(root).readText(root, ...rest)
  }
  return pullRequestService({ files, remote })
}

const written: PrWrite = { kind: 'push', id: 'neu', head: HEAD, base: BASE, repository: 'org/demo', login: 'Ada' }

it.each<[string, PrAction, object]>([
  [
    'einem Kommentar',
    {
      ...{ kind: 'remote', id: 'pr' },
      request: {
        ...{ op: 'comment', repository: 'org/demo', number: 7, head: HEAD, login: 'Ada' },
        ...{ body: 'Neu', reply: null }
      }
    },
    { value: {} }
  ],
  // Wie im Fenster: Beide gibt es nur ohne Plattform, das Repository nennt allein die Aktion.
  ['einem Push', written, { value: {} }],
  // Der Dienst nennt #7, das hier schon `pr` hat: geschrieben ist es trotzdem.
  ['einem gescheiterten Veröffentlichen', { ...written, kind: 'publish' }, { reason: 'conflict' }]
])('nach %s beginnt in jeder Umgebung am selben Repository ein neuer Abruf', async (_name, action, outcome) => {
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
    run: async (_env, pr, { kind }) => ({
      value: kind === 'publish' ? { ...pr, platform: platformOf('org/demo') } : pr
    })
  })
  const ask = (root = second!) => service.readingFor(root, codex).inspect('pr', false, signal)
  const early = [ask(), ask(third)]
  await expect.poll(() => inspect.mock.calls.length).toBe(2)
  const listed = await service.list(first!)
  if (!('value' in listed)) throw new Error(listed.reason)
  comments = ['Neu']
  expect(await service.change(first!, listed.value.revision, action)).toMatchObject(outcome)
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

it('local: höchstens drei Vergleiche für Agenten zugleich, der Mensch wartet nie hinter ihnen', async () => {
  const waiting: (() => void)[] = []
  const local = vi.fn<NonNullable<PullRequestGit['local']>>(async () => {
    await new Promise<void>((go) => waiting.push(go))
    return { value: inspection }
  })
  const service = world({ local })
  const agents = Array.from({ length: 6 }, () => service.readingFor(first!, codex).inspect('pr', true, signal))
  await expect.poll(() => local.mock.calls.length).toBe(AT_ONCE_FOR_OTHERS)
  const human = service.readingFor(first!, owner).inspect('pr', true, signal)
  await expect.poll(() => local.mock.calls.length).toBe(AT_ONCE_FOR_OTHERS + 1)
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(local).toHaveBeenCalledTimes(AT_ONCE_FOR_OTHERS + 1)
  waiting.pop()!()
  expect(await human).toMatchObject({ value: { onlyLocal: true } })
  while (local.mock.calls.length < 7 || waiting.length > 0) {
    waiting.shift()?.()
    await new Promise((resolve) => setTimeout(resolve))
  }
  expect(await Promise.all(agents)).toHaveLength(6)
})

it('local: Wer abbricht, bekommt cancelled, ohne auf Git zu warten', async () => {
  const service = world({ local: () => new Promise(() => undefined) })
  const gone = new AbortController()
  const asked = service.readingFor(first!, codex).inspect('pr', true, gone.signal)
  gone.abort()
  expect(await asked).toEqual({ reason: 'cancelled' })
})
