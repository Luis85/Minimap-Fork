/** Kommentare und Bitten um ein Review von GitHub (remote-control/236): wer Schreibrecht hat, und was es kostet. */
import { describe, expect, it, vi } from 'vitest'
import { readPulls } from '@src/main/adapters/github-cli/pr-watch'
import type { GitHubAsk } from '@src/main/adapters/github-cli/query'

const repository = 'org/demo'
const time = '2026-12-27T01:00:00Z'
const note = (id: string, login: string, association = 'COLLABORATOR', type = 'User') => ({
  ...{ id, at: time, authorAssociation: association },
  author: { __typename: type, login }
})
const row = (changes: object) => ({
  ...{ number: 1, state: 'OPEN', createdAt: time, isDraft: false, isCrossRepository: false },
  ...{ headRefName: 'feature/1', baseRefName: 'main', headRefOid: 'a'.repeat(40) },
  ...{ headRepository: { nameWithOwner: repository }, labels: { nodes: [] }, reviews: { nodes: [] } },
  ...{ commits: { nodes: [] }, mergeable: 'MERGEABLE' },
  ...changes
})
const listed = (changes: object, viewerPermission: string | null = 'WRITE') => ({
  value: {
    data: {
      repository: {
        ...{ nameWithOwner: repository, viewerPermission, newest: { nodes: [{ number: 1 }] } },
        open: { pageInfo: { hasNextPage: false, endCursor: null }, nodes: [row(changes)] }
      }
    }
  }
})
const rights = (...found: ([string, string] | null)[]) => ({
  value: {
    data: {
      repository: Object.fromEntries(
        found.map((one, at) => ['l' + at, { edges: one ? [{ permission: one[1], node: { login: one[0] } }] : [] }])
      )
    }
  }
})
type Reply = Awaited<ReturnType<GitHubAsk>>
async function read(comments: Set<string> | undefined, ...replies: Reply[]) {
  const ask = vi.fn<GitHubAsk>(async () => replies.shift() ?? { reason: 'unavailable' })
  const known = { repository, highest: 1, open: [1], ...(comments && { comments }) }
  const reply = await readPulls(ask, repository, known)
  return { ask, reply, pull: 'value' in reply ? reply.value.pulls[0] : undefined }
}

describe('Kommentare an Pull Requests', () => {
  it('nennt Kommentare im Gespräch und im Code nur mit Kennung, Zeit und Schreibrecht', async () => {
    const comments = { nodes: [note('a', 'Kim'), note('b', 'alex')] }
    const noted = { nodes: [note('c', 'kim', 'OWNER')] }
    const { ask, pull } = await read(new Set(), listed({ comments, noted }), rights(['kim', 'ADMIN'], ['alex', 'READ']))
    const at = Date.parse(time)
    expect(pull?.comments).toEqual([
      { id: 'a', at, writer: true },
      { id: 'b', at, writer: false },
      { id: 'c', at, writer: true }
    ])
    expect(ask).toHaveBeenCalledTimes(2)
    expect(ask.mock.calls[1]?.[0]).toEqual(expect.arrayContaining(['l0=kim', 'l1=alex']))
  })

  it.each([
    ['bekannte', new Set(['a']), note('a', 'kim'), 'WRITE'],
    ['Fremde', new Set<string>(), note('a', 'fremd', 'CONTRIBUTOR'), 'WRITE'],
    ['Bots', new Set<string>(), note('a', 'bot', 'COLLABORATOR', 'Bot'), 'WRITE'],
    ['das erste Lesen', undefined, note('a', 'kim'), 'WRITE'],
    ['ein Konto ohne eigenes Schreibrecht', new Set<string>(), note('a', 'kim'), 'READ']
  ])('fragt für %s nicht nach Rechten und nimmt keines an', async (_name, known, one, permission) => {
    const { ask, pull } = await read(known, listed({ comments: { nodes: [one] } }, permission))
    expect(ask).toHaveBeenCalledTimes(1)
    expect(pull?.comments).toMatchObject([{ writer: false }])
  })

  it('verwirft das ganze Lesen, wenn die Rechte nicht zu lesen sind: Sonst gälte der Mensch als Fremder', async () => {
    const { reply } = await read(new Set(), listed({ comments: { nodes: [note('a', 'kim')] } }), { reason: 'offline' })
    expect(reply).toEqual({ reason: 'offline' })
  })

  it('nennt Bitten um ein Review und den Konflikt; „unbekannt“ ist keiner', async () => {
    const asked = { nodes: [{ id: 'r', at: time }] }
    const { pull } = await read(new Set(), listed({ asked, mergeable: 'CONFLICTING' }))
    expect(pull).toMatchObject({ reviewRequests: [{ id: 'r', at: Date.parse(time) }], conflict: true })
    expect((await read(new Set(), listed({ mergeable: 'UNKNOWN' }))).pull).toMatchObject({ conflict: null })
  })
})
