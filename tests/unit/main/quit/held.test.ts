/** Was einen Kern aus `minimap serve` hält (E261, E263, agenten-zugriff/33): je Fall ein Grund, der wichtigste zuerst. */
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { coreHeld } from '@src/main/quit'
import { absolutePath } from '@src/shared/brands'
import type { Session } from '@src/shared/session'
import { deferred } from '@tests/support/deferred'
import { fakePage } from '@tests/fakes/connection'
import { sid } from '@tests/fakes/session-id'
import { sessionsWithFakes, type EnvironmentPage } from '@tests/fakes/sessions'

type Parts = Parameters<typeof coreHeld>[0]

const session = (over: Partial<Session> = {}) =>
  ({ id: 's1', status: 'running', location: 'background', archived: false, ...over }) as Session
const program = (running: boolean) => ({ program: { running } })

interface Over extends Partial<Omit<Parts, 'sessions'>> {
  sessions?: (options?: { fresh?: boolean }) => Promise<Session[]>
  /** Weiß Minimap, was die Sessions tun, und fragt es überhaupt danach? */
  known?: () => boolean
  /** Was über sie nicht bekannt ist. */
  gaps?: Parts['sessions']['statusGaps']
  asks?: boolean
  shells?: () => Promise<unknown[]>
}
/** Ohne Angabe hält nichts; ein Fenster liegt im Tray. */
function setup(over: Over = {}) {
  const {
    sessions = async () => [],
    shells = async () => [program(false)],
    known = () => true,
    gaps = () => ({ unanswered: new Set(), open: new Set(), unreadable: new Set(), causes: new Map() }),
    asks = true,
    ...rest
  } = over
  const log = { error: vi.fn() }
  const parts = {
    sessions: {
      ...{ openWindowSessions: sessions, statusKnown: known, statusGaps: gaps, asksStatus: () => asks },
      unlistedAccounts: () => []
    },
    claude: { chosen: () => false, missing: async () => false },
    claudeOn: () => true,
    terminals: { anyStopping: () => false, isDirectTerminal: () => false, shellPrograms: shells },
    nativeSessions: { runningCount: () => 0, outstanding: () => false, flushHistory: () => false },
    contributions: { running: () => 0 },
    workflowJobs: () => 0,
    environmentOpen: () => true,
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
    ['Aufträge eines Workflows', { workflowJobs: () => 1 }, 'work-running'],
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

  describe('wenn sich der Status der Sessions nicht feststellen lässt (KERN33-4)', () => {
    const unknown = session({ status: undefined, location: undefined })

    it('hält der Kern, solange eine Umgebung Sessions hat', async () => {
      expect(await setup({ sessions: async () => [unknown], known: () => false }).by()).toBe('not-checked')
      // Nur ein Konto antwortete nicht: Der Status der übrigen steht fest.
      const oneAccount = async () => [session({ status: 'ended' }), unknown]
      expect(await setup({ sessions: oneAccount }).by()).toBe('not-checked')
    })

    it('hält ein Kern ohne Umgebung nicht, der Claude nie fragte oder nicht findet', async () => {
      expect(await setup({ sessions: async () => [], known: () => false }).by()).toBeUndefined()
    })

    it('halten weder archivierte Sessions noch welche, nach denen Minimap nicht fragt', async () => {
      const archived = async () => [{ ...unknown, archived: true }]
      expect(await setup({ sessions: archived, known: () => false }).by()).toBeUndefined()
      expect(await setup({ sessions: async () => [unknown], known: () => false, asks: false }).by()).toBeUndefined()
    })

    it('gilt die Antwort nach dem Lesen: Geht der Status währenddessen verloren, hält der Kern', async () => {
      let known = true
      const reading = async () => {
        known = false
        return [session({ status: 'ended' })]
      }
      expect(await setup({ sessions: reading, known: () => known }).by()).toBe('not-checked')
    })

    it('hält eine gelistete ohne Status nicht: Sie ist gestoppt oder gescheitert', async () => {
      expect(await setup({ sessions: async () => [session({ status: undefined })] }).by()).toBeUndefined()
    })

    it('eine laufende daneben bleibt der Grund', async () => {
      expect(await setup({ sessions: async () => [unknown, session()] }).by()).toBe('session-running')
    })

    it('hält er auch mit den echten Sessions, wenn die Liste von Claude fünfmal scheitert', async () => {
      vi.useFakeTimers()
      const path = absolutePath(resolve('/projekte/nordlicht'))
      const page = { ...fakePage(1), isClosed: () => false }
      const pages: EnvironmentPage[] = []
      const listed = [{ sessionId: sid('s1'), cwd: path, summary: 'Läuft', lastModified: 1 }]
      const { sessions, listAgents } = sessionsWithFakes(
        () => pages,
        async () => listed
      )
      const { by } = setup({
        sessions: sessions.openWindowSessions,
        known: sessions.statusKnown,
        gaps: sessions.statusGaps,
        asks: sessions.asksStatus()
      })
      listAgents.mockRejectedValue(new Error('claude fehlt'))
      try {
        expect(await by()).toBeUndefined()
        pages.push({ environment: { path, name: 'nordlicht' }, page } as unknown as EnvironmentPage)
        sessions.watchStatus()
        await vi.advanceTimersByTimeAsync(60_000)
        expect(listAgents.mock.calls.length).toBeGreaterThanOrEqual(5)
        expect(await by()).toBe('not-checked')
        listAgents.mockResolvedValue([])
        await vi.advanceTimersByTimeAsync(120_000)
        expect(await by()).toBeUndefined()
      } finally {
        sessions.dispose()
        vi.useRealTimers()
      }
    })
  })

  describe('wenn eine laufende Session noch kein Transkript hat (KERN33-12)', () => {
    /** Die echten Sessions über einem leeren Inventar; `claude agents` nennt trotzdem eine im Hintergrund. */
    function running(failing = false) {
      const path = absolutePath(resolve('/projekte/nordlicht'))
      const page = { ...fakePage(1), isClosed: () => false }
      const pages = [{ environment: { path, name: 'nordlicht' }, page } as unknown as EnvironmentPage]
      const { sessions, listAgents } = sessionsWithFakes(
        () => pages,
        async () => []
      )
      // Die erste Abfrage beginnt sofort.
      if (failing) listAgents.mockRejectedValue(new Error('claude fehlt'))
      const { by } = setup({
        sessions: sessions.openWindowSessions,
        known: sessions.statusKnown,
        gaps: sessions.statusGaps,
        asks: sessions.asksStatus(),
        environmentOpen: () => pages.length > 0
      })
      sessions.watchStatus()
      return { by, sessions, listAgents, pages }
    }
    beforeEach(() => void vi.useFakeTimers())
    afterEach(() => void vi.useRealTimers())

    it('hält der Kern, sobald die Liste verloren geht, bis sie wieder antwortet', async () => {
      const { by, sessions, listAgents, pages } = running()
      await vi.advanceTimersByTimeAsync(10_000)
      expect(await by()).toBeUndefined()
      listAgents.mockRejectedValue(new Error('claude antwortet nicht'))
      await vi.advanceTimersByTimeAsync(60_000)
      expect(await by()).toBe('not-checked')
      // Ohne offene Umgebung zählt keine Session, auch keine unbekannte.
      const [window] = pages.splice(0)
      expect(await by()).toBeUndefined()
      pages.push(window!)
      listAgents.mockResolvedValue([])
      await vi.advanceTimersByTimeAsync(120_000)
      expect(await by()).toBeUndefined()
      sessions.dispose()
    })

    it('hält ein Rechner ohne Claude den Kern nicht: Die Liste war nie bekannt', async () => {
      const { by, sessions, listAgents } = running(true)
      await vi.advanceTimersByTimeAsync(60_000)
      expect(listAgents.mock.calls.length).toBeGreaterThanOrEqual(5)
      expect(await by()).toBeUndefined()
      sessions.dispose()
    })
  })

  it('liest die Sessions frisch, beim Warten den vorhandenen Stand (KERN33-11)', async () => {
    const sessions = vi.fn(async () => [])
    const { by } = setup({ sessions })
    await by()
    expect(sessions).toHaveBeenLastCalledWith({ fresh: true })
    await by({ fresh: false })
    expect(sessions).toHaveBeenLastCalledWith({ fresh: false })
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

it('gibt jede geschützte Eingabe erst nach der Prüfung ihres aktuellen Stands frei', async () => {
  const revisions: number[] = []
  const { now, by } = setup({ inputRevisions: () => [...revisions] })
  expect(now()).toBeUndefined()
  revisions.push(1, 2)
  expect(now()).toBe('not-checked')
  expect(await by()).toBeUndefined()
  expect(now()).toBeUndefined()
  revisions.shift()
  expect(now()).toBeUndefined()
  revisions[0] = 3
  expect(now()).toBe('not-checked')
  expect(await by()).toBeUndefined()
  expect(now()).toBeUndefined()
})

it('verwirft stille Freigaben bei einem ausbleibenden oder überholten Befund', async () => {
  let revision = 1
  const unsaved = vi.fn(async (): Promise<boolean | 'unknown'> => false)
  const { now, by } = setup({ inputRevisions: () => [revision], unsaved })
  expect(await by()).toBeUndefined()
  unsaved.mockResolvedValueOnce('unknown')
  expect(await by()).toBe('not-checked')
  expect(now()).toBe('not-checked')
  const waiting = by()
  revision++
  expect(await waiting).toBe('not-checked')
  expect(now()).toBe('not-checked')
  expect(await by()).toBeUndefined()
  expect(now()).toBeUndefined()
})

it('ein spätes Nein zu Ungespeichertem ersetzt die neuere ergebnislose Prüfung nicht', async () => {
  const first = deferred<boolean>()
  const unsaved = vi.fn(async (): Promise<boolean | 'unknown'> => 'unknown').mockReturnValueOnce(first.promise)
  const { by, now } = setup({ inputRevisions: () => [1], unsaved })
  const waiting = by()
  expect(await by()).toBe('not-checked')
  first.resolve(false)
  expect(await waiting).toBe('not-checked')
  expect(now()).toBe('not-checked')
})
