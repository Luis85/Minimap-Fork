/** Was einen Kern aus `minimap serve` hält (E261, E263, agenten-zugriff/33): je Fall ein Grund, der wichtigste zuerst. */
import { describe, expect, it, vi } from 'vitest'
import { coreHeld } from '@src/main/quit'
import type { Session } from '@src/shared/session'

type Parts = Parameters<typeof coreHeld>[0]

const session = (over: Partial<Session> = {}) =>
  ({ id: 's1', status: 'running', location: 'background', archived: false, ...over }) as Session
const program = (running: boolean) => ({ program: { running } })

interface Over extends Partial<Omit<Parts, 'sessions'>> {
  sessions?: () => Promise<Session[]>
  shells?: () => Promise<unknown[]>
}
/** Ohne Angabe hält nichts; ein Fenster liegt im Tray. */
function setup(over: Over = {}) {
  const { sessions = async () => [], shells = async () => [program(false)], ...rest } = over
  const log = { error: vi.fn() }
  const parts = {
    sessions: { openWindowSessions: sessions },
    terminals: { anyStopping: () => false, isDirectTerminal: () => false, shellPrograms: shells },
    nativeSessions: { runningCount: () => 0, outstanding: () => false, flushHistory: () => false },
    contributions: { running: () => 0 },
    unsaved: async () => false,
    hasOpenWindow: () => false,
    log,
    ...rest
  } as unknown as Parts
  return { ...coreHeld(parts), log }
}
const broken = async () => {
  throw new Error('kaputt')
}
const native = (over: Partial<Parts['nativeSessions']>) => ({
  runningCount: () => 0,
  outstanding: () => false,
  flushHistory: () => false,
  ...over
})

describe('was den Kern hält', () => {
  it('nichts: auch nicht ein Fenster im Tray ohne Arbeit (E261)', async () => {
    const { by, now } = setup()
    expect(await by()).toBeUndefined()
    expect(now()).toBeUndefined()
  })

  it.each<[string, Parameters<typeof setup>[0], string]>([
    ['eine laufende Session, auch im Tray', { sessions: async () => [session()] }, 'session-running'],
    ['ein nativer Lauf', { nativeSessions: native({ runningCount: () => 1 }) }, 'session-running'],
    ['ein Programm in einer Shell', { shells: async () => [program(false), program(true)] }, 'program-running'],
    ['Arbeit einer Erweiterung', { contributions: { running: () => 2 } }, 'work-running'],
    ['ungespeicherte Änderungen, auch im Tray', { unsaved: async () => true }, 'unsaved-changes'],
    [
      'ein Verlauf, der sich nicht sichern lässt',
      { nativeSessions: native({ outstanding: () => true }) },
      'unsaved-changes'
    ],
    ['ein offenes Fenster', { hasOpenWindow: () => true }, 'window-open'],
    ['eine Seite, die nicht antwortet', { unsaved: async () => 'unknown' }, 'not-checked'],
    ['Sessions, die sich nicht lesen lassen', { sessions: broken }, 'not-checked'],
    ['Programme, die sich nicht lesen lassen', { shells: broken }, 'not-checked'],
    ['Ungespeichertes, das sich nicht erfragen lässt', { unsaved: broken }, 'not-checked']
  ])('%s', async (_case, parts, reason) => {
    expect(await setup(parts).by()).toBe(reason)
  })

  it('eine Shell, in der nichts läuft, hält nicht', async () => {
    expect(await setup({ shells: async () => [program(false), program(false)] }).by()).toBeUndefined()
  })

  it('eine beendete, archivierte oder ruhende Session hält nicht', async () => {
    const quiet = [session({ status: 'ended' }), session({ archived: true }), session({ status: 'waiting' as never })]
    expect(await setup({ sessions: async () => quiet }).by()).toBeUndefined()
  })

  it('ein Verlauf, der sich gerade noch sichern lässt, hält nicht', async () => {
    const flushHistory = vi.fn(() => true)
    expect(await setup({ nativeSessions: native({ outstanding: () => true, flushHistory }) }).by()).toBeUndefined()
    expect(flushHistory).toHaveBeenCalled()
  })

  it('nennt das Wichtigste zuerst: Session, Programm, Arbeit, Ungespeichertes, Fenster, Unklares', async () => {
    const all = {
      sessions: async () => [session()],
      shells: async () => [program(true)],
      contributions: { running: () => 1 },
      unsaved: async () => true as const,
      hasOpenWindow: () => true
    }
    expect(await setup(all).by()).toBe('session-running')
    expect(await setup({ ...all, sessions: broken }).by()).toBe('program-running')
    expect(await setup({ ...all, sessions: broken, shells: broken }).by()).toBe('work-running')
    const { contributions: _work, ...rest } = all
    expect(await setup({ ...rest, sessions: broken, shells: broken }).by()).toBe('unsaved-changes')
    const broke = { ...rest, sessions: broken, shells: broken, unsaved: async () => false }
    expect(await setup(broke).by()).toBe('window-open')
    expect(await setup({ ...broke, hasOpenWindow: () => false }).by()).toBe('not-checked')
  })

  it('schreibt ins Protokoll, was sich nicht lesen ließ', async () => {
    const { by, log } = setup({ sessions: broken })
    await by()
    expect(log.error).toHaveBeenCalledExactlyOnceWith(expect.any(String), expect.any(Error))
  })

  it('ohne Warten steht fest, was der Prozess selbst weiß', () => {
    expect(setup({ hasOpenWindow: () => true }).now()).toBe('window-open')
    expect(setup({ nativeSessions: native({ runningCount: () => 1 }) }).now()).toBe('session-running')
    expect(setup({ sessions: async () => [session()] }).now()).toBeUndefined()
  })
})
