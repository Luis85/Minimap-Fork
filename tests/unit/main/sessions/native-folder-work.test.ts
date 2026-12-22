// ADR 0045: native Sessions einer Sandbox beenden und vergessen; die anderer Ordner bleiben.
import { describe, expect, it, vi } from 'vitest'
import { nativeFolderWork } from '@src/main/sessions/native-folder-work'
import { absolutePath, type SessionId } from '@src/shared/brands'
import { sid } from '@tests/fakes/session-id'

function item(folder: string, phase: 'free' | 'active' | 'ended' = 'free', stuck = false) {
  const state = { phase }
  return {
    entry: { environment: absolutePath(folder), cwd: absolutePath(folder) },
    snapshot: state,
    running: () => state.phase === 'active',
    stop: vi.fn(async () => void (state.phase === 'active' && !stuck && (state.phase = 'free'))),
    close: vi.fn(async () => {
      if (state.phase === 'active') return { reason: 'busy' as const }
      state.phase = 'ended'
      return { value: true as const }
    }),
    dispose: vi.fn()
  }
}

function work(
  items: Record<string, ReturnType<typeof item>>,
  saved: { value: true } | { reason: 'storage' } = { value: true }
) {
  const all = new Map<SessionId, ReturnType<typeof item>>(Object.entries(items).map(([id, one]) => [sid(id), one]))
  const save = vi.fn(() => saved)
  const forgotten = vi.fn()
  return { all, save, forgotten, ...nativeFolderWork(() => ({ value: all }), save, vi.fn(), forgotten) }
}
const inBox = (folder: string) => folder === '/box' || folder.startsWith('/box/')

describe('Native Sessions eines Ordners', () => {
  it('beendet laufende und freie darin und rührt andere nicht an', async () => {
    const [running, free, other] = [item('/box', 'active'), item('/box/tief'), item('/boxen', 'active')]
    const native = work({ running, free, other })
    expect(native.isOpen(inBox)).toBe(true)
    expect(await native.end(inBox)).toBe(true)
    expect(native.isOpen(inBox)).toBe(false)
    expect(other.stop).not.toHaveBeenCalled()
    expect(native.save).not.toHaveBeenCalled()
  })

  it('schließt mit closeIdle nur freie darin und zählt laufende', async () => {
    const [running, free, other] = [item('/box', 'active'), item('/box/tief'), item('/boxen')]
    const native = work({ running, free, other })
    expect(native.runningIn(inBox)).toBe(1)
    await native.closeIdle(inBox)
    expect([running, free, other].map(({ snapshot }) => snapshot.phase)).toEqual(['active', 'ended', 'free'])
    expect(running.stop).not.toHaveBeenCalled()
  })

  it('zählt Entwürfe mit Inhalt darin, leere und die anderer Ordner nicht (ADR 0045, Entscheidung 9)', () => {
    const draft = (folder: string, text: string) => {
      const one = item(folder)
      const entry = { ...one.entry, draft: { revision: 'r', text, quote: '', items: [], references: [] } }
      return { ...one, entry }
    }
    const items = { a: draft('/box', 'Idee'), b: draft('/box/tief', ' '), c: draft('/boxen', 'x'), d: item('/box') }
    expect(work(items).draftsIn(inBox)).toBe(1)
    const broken = nativeFolderWork(() => ({ reason: 'corrupt' }), vi.fn(), vi.fn(), vi.fn())
    expect(broken.draftsIn(inBox)).toEqual({ reason: 'unreadable' })
  })

  it('meldet eine Session, die nicht aufhört', async () => {
    expect(await work({ stuck: item('/box', 'active', true) }).end(inBox)).toBe(false)
  })

  it('vergisst sie mit einem Speichern; scheitert es, bleiben alle', () => {
    const items = () => ({ a: item('/box', 'ended'), b: item('/box', 'ended'), c: item('/boxen') })
    const native = work(items())
    expect(native.forget(inBox)).toEqual({ value: true })
    expect([...native.all.keys()]).toEqual([sid('c')])
    expect(native.save).toHaveBeenCalledTimes(1)
    expect(native.forgotten).toHaveBeenCalledTimes(2)
    const failing = work(items(), { reason: 'storage' })
    expect(failing.forget(inBox)).toEqual({ reason: 'storage' })
    expect(failing.all.size).toBe(3)
    expect(failing.forgotten).not.toHaveBeenCalled()
  })
})
