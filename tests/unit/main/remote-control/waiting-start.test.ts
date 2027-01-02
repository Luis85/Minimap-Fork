/** Wann eine wartende Nachricht nicht an ihren Chat geht, weil sich seit dem Absenden etwas änderte (remote-control/64). */
import { describe, expect, it, vi } from 'vitest'
import { startWaiting } from '@src/main/device-sessions/waiting-start'
import { root, shared } from './computer'

async function waiting(attached?: Parameters<typeof startWaiting>[1]['attached']) {
  const { open, sessions, provider } = await shared()
  const { sessionId } = await open()
  const found = sessions.find(root, sessionId)
  if ('reason' in found) throw Error(found.reason)
  const item = found.value
  const state = { authorized: true, current: true, held: false, paths: true, mayStart: true, approves: true }
  type Resolve = NonNullable<NonNullable<Parameters<typeof startWaiting>[1]['mentions']>['resolve']>
  const mentions: { resolve: Resolve } = { resolve: async () => ({ value: { items: [], named: [] } }) }
  const send = startWaiting(item, {
    ...{ sessions, mentions, prompt: 'Weiter', attached, gate: undefined, promptText: () => '' },
    current: () => state.current,
    authorized: () => state.authorized,
    held: async () => state.held,
    pathsAllowed: async () => state.paths,
    mayStart: () => state.mayStart,
    approves: () => state.approves
  })
  /** Etwas ändert sich, während die angehängten Einträge gelesen werden. */
  const during = (change: () => void) => {
    mentions.resolve = async () => {
      change()
      return { value: { items: [], named: [] } }
    }
  }
  return { item, state, send, mentions, during, sessions, provider, runs: () => item.entry.conversation.history.length }
}

describe('Übergabe einer wartenden Nachricht', () => {
  it('geht mit gültigem Zugang ab', async () => {
    const { send, runs } = await waiting()
    expect(await send('a', undefined)).toBe('sent')
    expect(runs()).toBe(1)
  })

  it.each([
    ['ohne Kopplung', { authorized: false }, 'revoked'],
    ['bei geschlossenem Projekt', { current: false }, 'refused'],
    ['solange der Autopilot dort arbeitet', { held: true }, 'refused'],
    ['bei gesperrtem Ordner', { paths: false }, 'refused'],
    ['ohne Kopplung zuerst, auch bei geschlossenem Projekt', { authorized: false, current: false }, 'revoked']
  ])('bleibt %s liegen', async (_when, change, outcome) => {
    const { send, state, runs } = await waiting()
    Object.assign(state, change)
    expect(await send('a', undefined)).toBe(outcome)
    expect(runs()).toBe(0)
  })

  it('hält an, wenn der Chat ohne Rückfrage handelt und dem Gerät das Recht fehlt, auch währenddessen', async () => {
    const { item, send, state, during, runs } = await waiting()
    item.allowAll(true)
    state.approves = false
    expect(await send('a', undefined)).toBe('forbidden')
    state.approves = true
    during(() => Object.assign(state, { approves: false }))
    expect(await send('b', undefined)).toBe('forbidden')
    expect(runs()).toBe(0)
  })

  it.each([
    ['die Kopplung endet', { authorized: false }, 'revoked'],
    ['das Projekt schließt', { current: false }, 'refused']
  ])('prüft nach dem Lesen der Einträge noch einmal, ob %s', async (_when, change, outcome) => {
    const { send, state, during, runs } = await waiting()
    during(() => Object.assign(state, change))
    expect(await send('a', undefined)).toBe(outcome)
    expect(runs()).toBe(0)
  })

  it('nennt Einträge, die es nicht mehr gibt', async () => {
    const { send, mentions, runs } = await waiting()
    const gone = { reason: 'no-item' as const, missing: [{ kind: 'file' as const, id: 'weg.ts' }] }
    mentions.resolve = async () => gone
    expect(await send('a', undefined)).toEqual(gone)
    expect(runs()).toBe(0)
  })

  it('setzt einen beendeten Chat nur fort, wenn das Gerät starten darf', async () => {
    const { item, send, state, runs } = await waiting()
    await item.close()
    state.mayStart = false
    expect(await send('a', undefined)).toBe('refused')
    expect(item.snapshot.phase).toBe('ended')
    state.mayStart = true
    expect(await send('b', undefined)).toBe('sent')
    expect(runs()).toBe(1)
  })

  it('startet nichts mehr, wenn der Nutzer den Chat inzwischen löscht (remote-control/382)', async () => {
    const { item, send, during, runs, sessions, provider } = await waiting()
    const { sessionId } = item.snapshot
    await item.close()
    const resumed = vi.spyOn(provider, 'resume')
    const begun = vi.spyOn(provider, 'start')
    during(() => expect(sessions.deleteHistory(root, sessionId)).toEqual({ value: true }))
    expect(await send('a', undefined)).toBe('refused')
    expect([resumed.mock.calls, begun.mock.calls, runs()]).toEqual([[], [], 0])
    expect(sessions.find(root, sessionId)).toHaveProperty('reason')
    expect(sessions.isDeleted(sessionId)).toBe(true)
  })

  it('schickt einen Auftrag mit verlorenem Beleg nicht noch einmal: begonnen gilt er als angekommen, sonst fragt es nach (remote-control/568, 580)', async () => {
    const { item, send, runs, provider } = await waiting({ files: [{ name: 'notiz.txt', text: 'Inhalt' }] })
    const known = await provider.capabilities()
    if ('reason' in known) throw Error(known.reason)
    const features = { ...known.value.features, attachments: 'confirmed' as const }
    vi.spyOn(provider, 'capabilities').mockResolvedValue({ value: { ...known.value, features } })
    expect(await send('a', undefined)).toBe('sent')
    delete item.entry.commandReceipts
    expect(await send('a', undefined)).toBe('sent')
    item.entry.conversation.history.at(-1)!.events = []
    expect(await send('a', undefined)).toBe('unclear')
    expect(runs()).toBe(1)
  })

  it('geht von selbst nur auf den erwarteten Lauf', async () => {
    const { send, runs } = await waiting()
    expect(await send('a', crypto.randomUUID() as Parameters<typeof send>[1])).toBe('early')
    expect(runs()).toBe(0)
  })
})
