/** Übergabe an den Autopiloten und zurück gegen ein nachgestelltes GitHub (remote-control/23). */
import { describe, expect, it, vi } from 'vitest'
import type { GitHubCall } from '@src/main/adapters/github-cli/command'
import { handOver } from '@src/main/adapters/github-cli/handover'

const repository = 'org/demo'
const claim = 'refs/minimap/claims/12'

/** `before`: geschieht, unmittelbar bevor GitHub diesen Aufruf ausführt, etwa durch einen anderen Rechner. */
function github({ labels = [] as string[], refs = [] as string[], from = repository } = {}) {
  const state = { labels: new Set(labels), refs: new Set(refs), online: true, signedIn: true, writable: true }
  const before = new Map<string, () => void>()
  const calls: string[] = []
  const gh = vi.fn<GitHubCall>(async (args) => {
    if (args[0] === 'auth') return state.signedIn || undefined
    const at = args.indexOf('-X')
    const call = `${at < 0 ? 'GET' : args[at + 1]} ${args[3]!.replace(`repos/${repository}/`, '')}`
    before.get(call)?.()
    calls.push(call)
    if (!state.online || !state.signedIn) return undefined
    if (call.startsWith('GET git/matching-refs/')) return [...state.refs].map((ref) => ({ ref }))
    if (call === 'GET pulls/12')
      return {
        number: 12,
        title: 'CSV',
        body: null,
        draft: true,
        state: 'open',
        merged_at: null,
        user: { login: 'kim' },
        labels: [...state.labels].map((name) => ({ name })),
        head: { ref: 'csv', sha: 'a'.repeat(40), repo: { full_name: from } },
        base: { ref: 'main', sha: 'f'.repeat(40), repo: { full_name: repository } }
      }
    if (!state.writable) return undefined
    if (call.startsWith('POST')) state.labels.add('autopilot')
    if (call.startsWith('DELETE')) state.labels.delete('autopilot')
    return []
  })
  const hand = (give: boolean, may = () => true) => handOver(gh, repository, { number: 12, give, may })
  const writes = () => calls.filter((call) => !call.startsWith('GET'))
  return { state, before, hand, writes }
}

describe('Übergeben', () => {
  it('setzt das Label und nennt den neuen Stand', async () => {
    const { hand, writes, state } = github()
    expect(await hand(true)).toMatchObject({ value: { github: { number: 12, labels: ['autopilot'] } } })
    expect([...state.labels]).toEqual(['autopilot'])
    expect(await hand(true)).toMatchObject({ value: {} })
    expect(writes()).toEqual(['POST issues/12/labels'])
  })

  it('entscheidet am frischen Stand und nie für einen Fork', async () => {
    const open = github()
    expect(await open.hand(true, () => false)).toEqual({ reason: 'open' })
    const fork = github({ from: 'fremd/demo' })
    expect(await fork.hand(true)).toEqual({ reason: 'fork' })
    expect([open.writes(), fork.writes()]).toEqual([[], []])
  })

  it.each([
    ['github', { online: false }],
    ['signed-out', { signedIn: false }],
    ['rights', { writable: false }]
  ])('nennt „%s“ als Grund', async (reason, part) => {
    const { hand, state } = github()
    Object.assign(state, part)
    expect(await hand(true)).toEqual({ reason })
  })

  it('sagt, wenn offen ist, ob es ankam', async () => {
    const { hand, state, before } = github()
    before.set('POST issues/12/labels', () => (state.online = false))
    expect(await hand(true)).toEqual({ reason: 'uncertain' })
  })
})

describe('Zurücknehmen', () => {
  it('entfernt das Label; doppelt schadet nicht', async () => {
    const { hand, writes, state } = github({ labels: ['autopilot'], refs: ['refs/minimap/claims/120'] })
    expect(await hand(false)).toMatchObject({ value: { github: { labels: [] } } })
    expect(await hand(false)).toMatchObject({ value: {} })
    expect(writes()).toEqual(['DELETE issues/12/labels/autopilot'])
    expect(state.labels.size).toBe(0)
  })

  it.each([
    ['beansprucht', { labels: ['autopilot'], refs: [claim] }],
    ['in Arbeit', { labels: ['autopilot', 'autopilot:running'] }],
    ['mit Frage', { labels: ['autopilot', 'autopilot:question'] }]
  ])('ändert nichts, wenn ein Rechner angefangen hat: %s', async (_name, part) => {
    const { hand, writes } = github(part)
    expect(await hand(false)).toEqual({ reason: 'started' })
    expect(writes()).toEqual([])
  })

  it('stellt das Label wieder her, wenn ein Rechner im selben Augenblick beansprucht', async () => {
    const { hand, state, before } = github({ labels: ['autopilot'] })
    before.set('DELETE issues/12/labels/autopilot', () => state.refs.add(claim))
    expect(await hand(false)).toEqual({ reason: 'started' })
    expect([...state.labels]).toEqual(['autopilot'])
  })
})
