/**
 * Fehlt oder scheitert `claude`, hält das den Kern nach der Tabelle aus agenten-zugriff/68 (E292): die echte Kette vom
 * Adapter der CLI über Konten und Anbieter bis zur Prüfung. Gemini antwortet daneben immer mit einer leeren Liste.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { NotCheckedCause } from '@src/shared/agent-api/own-commands'
import { Failed, ProcessTimedOut } from '@src/shared/failure'
import { refusalFailure } from '@src/shared/cli-calls/refusal'
import { sid } from '@tests/fakes/session-id'
import {
  agents,
  exits,
  firstAccount,
  heldCore,
  old,
  prints,
  SECRET,
  transcript,
  withUnreadable,
  WORK,
  type Account
} from '@tests/fakes/held-core'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const wait = (seconds: number) => vi.advanceTimersByTimeAsync(seconds * 1_000)
const running = sid('laufende-session')
const known = [transcript(old)]
const notStarted = new Failed('not-started', SECRET)
const timedOut = new ProcessTimedOut(SECRET)

/** Je Fall, was `claude agents` tut, und die Ursache; die ersten vier Zeilen der Tabelle. */
const failing: [string, Account['agents'], NotCheckedCause][] = [
  ['es kommt kein Prozess zustande', notStarted, 'claude-not-started'],
  ['Exitcode 126', exits(126), 'claude-not-started'],
  ['Exitcode 127', exits(127), 'claude-not-started'],
  ['Zeitgrenze', timedOut, 'claude-no-answer'],
  ['ein anderer Exitcode', exits(1), 'claude-unreadable'],
  ['kein JSON', prints(SECRET), 'claude-unreadable'],
  ['keine Liste', prints('{}'), 'claude-unreadable'],
  ['ein gesperrtes Flag', new Failed(refusalFailure('flag-locked')), 'sessions-unknown'],
  ['ein unpassendes Programm', new Failed(refusalFailure('program-incompatible')), 'sessions-unknown'],
  ['kein Exitcode', new Error(SECRET), 'sessions-unknown']
]

describe.each(failing)('claude agents scheitert: %s', (_case, broken, cause) => {
  it('hält mit einer alten Session, mit und ohne Gemini', async () => {
    for (const gemini of [[], false] as const) {
      const { held, sessions } = heldCore({ first: { agents: broken, sessions: known }, gemini: gemini && [...gemini] })
      await wait(60)
      expect(await held()).toEqual(['not-checked', cause])
      sessions.dispose()
    }
  })

  it('hält ohne gelistete Session erst, wenn ein bekannter Stand verloren ging', async () => {
    const never = heldCore({ first: { agents: broken } })
    await wait(60)
    expect(await never.held()).toEqual([undefined])
    expect(never.missing).not.toHaveBeenCalled()
    never.sessions.dispose()

    for (const gemini of [[], false] as const) {
      const lost = heldCore({ gemini: gemini && [...gemini] })
      await wait(5)
      expect(await lost.held()).toEqual([undefined])
      lost.state.first.agents = broken
      await wait(90)
      expect(await lost.held()).toEqual(['not-checked', cause])
      lost.sessions.dispose()
    }
  })

  it('hält nicht, wenn claude sicher fehlt: nie bekannt mit alter Session und nach verlorenem Stand', async () => {
    const never = heldCore({ first: { agents: broken, sessions: known } })
    never.state.missing = true
    await wait(60)
    expect(await never.held()).toEqual([undefined])
    never.sessions.dispose()

    const lost = heldCore({ first: { agents: agents({ id: running }) } })
    await wait(5)
    lost.state.first.agents = broken
    await wait(90)
    lost.state.missing = true
    expect(await lost.held()).toEqual([undefined])
    lost.sessions.dispose()
  })

  it('hält nicht, wenn Claude Code in Minimap ausgeschaltet ist', async () => {
    const { held, state, sessions, missing } = heldCore({ first: { agents: broken, sessions: known } })
    state.off.add(firstAccount)
    await wait(60)
    expect(await held()).toEqual([undefined])
    expect(missing).not.toHaveBeenCalled()
    sessions.dispose()
  })

  it('hält, wenn die Suche scheitert oder der Nutzer ein eigenes Programm gewählt hat', async () => {
    const { held, state, sessions, missing } = heldCore({ first: { agents: broken, sessions: known } })
    await wait(60)
    missing.mockRejectedValueOnce(new Error(SECRET))
    expect(await held()).toEqual(['not-checked', cause])
    Object.assign(state, { missing: true, chosen: true })
    missing.mockClear()
    expect(await held()).toEqual(['not-checked', cause])
    expect(missing).not.toHaveBeenCalled()
    sessions.dispose()
  })
})

describe('nicht lesbare Einträge', () => {
  it('halten sofort und ohne gelistete Session, bis eine Antwort wieder ganz lesbar ist', async () => {
    for (const gemini of [[], false] as const) {
      const core = heldCore({ first: { agents: withUnreadable(agents()) }, gemini: gemini && [...gemini] })
      await wait(0)
      expect(await core.held()).toEqual(['not-checked', 'claude-unreadable'])
      await wait(120)
      expect(await core.held()).toEqual(['not-checked', 'claude-unreadable'])
      core.state.first.agents = agents()
      await wait(120)
      expect(await core.held()).toEqual([undefined])
      core.sessions.dispose()
    }
  })

  it('halten auch neben einem lesbaren ruhenden Eintrag und nach einer späteren Zeitgrenze', async () => {
    const quiet = agents({ id: old, status: 'idle' })
    const { held, state, sessions } = heldCore({ first: { agents: withUnreadable(quiet), sessions: known } })
    await wait(10)
    expect(await held()).toEqual(['not-checked', 'claude-unreadable'])
    state.first.agents = timedOut
    await wait(3)
    expect(await held()).toEqual(['not-checked', 'claude-unreadable'])
    await wait(120)
    expect(await held()).toEqual(['not-checked', 'claude-no-answer'])
    sessions.dispose()
  })

  it('halten auch ohne claude, solange der letzte Stand gilt, danach nicht mehr', async () => {
    const { held, state, sessions } = heldCore({ first: { agents: withUnreadable(agents()) } })
    await wait(5)
    state.first.agents = exits(127)
    state.missing = true
    await wait(3)
    expect(await held()).toEqual(['not-checked', 'claude-unreadable'])
    await wait(120)
    expect(await held()).toEqual([undefined])
    sessions.dispose()
  })

  it('eine laufende daneben bleibt der Grund', async () => {
    const { held, sessions } = heldCore({ first: { agents: withUnreadable(agents({ id: running })) } })
    await wait(5)
    expect(await held()).toEqual(['session-running'])
    sessions.dispose()
  })
})

describe('das Lesen der Sessions scheitert', () => {
  const unreadable = new Error(SECRET)

  it.each([
    ['nur bei Claude, Gemini antwortet leer', []],
    ['nur bei Claude, Gemini nennt eine alte', [transcript(sid('gemini-1'), 'gemini')]],
    ['ganz', false]
  ] as const)('%s: hält, auch ohne claude auf dem Rechner', async (_case, gemini) => {
    const given = { gemini: gemini && [...gemini] }
    const { held, state, sessions } = heldCore({ first: { sessions: unreadable }, ...given })
    await wait(60)
    expect(await held()).toEqual(['not-checked', 'sessions-unknown'])
    state.first.agents = exits(127)
    await wait(90)
    // Ohne gelesene Liste gilt „keine Session“ nicht; die oberste Ursache zählt.
    expect(await held()).toEqual(['not-checked', 'claude-not-started'])
    state.missing = true
    expect(await held()).toEqual(['not-checked', 'sessions-unknown'])
    state.first.sessions = []
    expect(await held()).toEqual([undefined])
    sessions.dispose()
  })

  it('die Sessions von Gemini bleiben sichtbar, und der Ausfall steht daneben', async () => {
    const { merged, sessions, state } = heldCore({
      first: { sessions: unreadable },
      gemini: [transcript(sid('gemini-1'), 'gemini')]
    })
    expect(await merged.listSessions()).toMatchObject({ ok: true, value: [{ providerId: 'gemini' }] })
    expect(merged.unreadAccounts?.()).toEqual([firstAccount])
    state.first.sessions = known
    expect(await merged.listSessions()).toMatchObject({ ok: true, value: [{}, {}] })
    expect(merged.unreadAccounts?.()).toEqual([])
    sessions.dispose()
  })

  it('ist Claude ausgeschaltet, hält sein Ausfall nicht, neben Gemini und allein', async () => {
    const beside = heldCore({ first: { sessions: unreadable, agents: exits(127) } })
    beside.state.off.add(firstAccount)
    await wait(60)
    expect(await beside.held()).toEqual([undefined])
    beside.sessions.dispose()

    const alone = heldCore({ first: { sessions: unreadable }, gemini: false })
    alone.state.off.add(firstAccount)
    alone.state.asks = false
    await wait(60)
    expect(await alone.held()).toEqual([undefined])
    alone.sessions.dispose()
  })

  it('ohne offene Umgebung zählt es nicht', async () => {
    const { held, state, sessions, merged } = heldCore({ first: { sessions: unreadable } })
    await merged.listSessions()
    state.open = false
    expect(await held()).toEqual([undefined])
    sessions.dispose()
  })
})

describe('mehrere Konten', () => {
  it('ein Konto antwortet, das andere nie: Es hält nur mit einer alten Session des zweiten', async () => {
    for (const [list, expected] of [
      [[], [undefined]],
      [known, ['not-checked', 'claude-no-answer']]
    ] as const) {
      const { held, sessions } = heldCore({ work: { agents: timedOut, sessions: [...list] } })
      await wait(60)
      expect(await held()).toEqual(expected)
      sessions.dispose()
    }
  })

  it('scheitern beide verschieden, gilt die oberste Ursache; ein Konto ohne bekannte Session zählt nicht', async () => {
    const both = heldCore({
      first: { agents: exits(1), sessions: known },
      work: { agents: timedOut, sessions: [transcript(sid('arbeit'))] }
    })
    await wait(60)
    expect(await both.held()).toEqual(['not-checked', 'claude-no-answer'])
    both.sessions.dispose()

    const one = heldCore({ first: { agents: exits(1), sessions: known }, work: { agents: timedOut } })
    await wait(60)
    expect(await one.held()).toEqual(['not-checked', 'claude-unreadable'])
    one.sessions.dispose()
  })

  it('geht nur der Stand des zweiten verloren, hält es mit dessen Ursache', async () => {
    const { held, state, sessions } = heldCore({ work: {} })
    await wait(5)
    state.work.agents = timedOut
    await wait(90)
    expect(await held()).toEqual(['not-checked', 'claude-no-answer'])
    sessions.dispose()
  })

  it('schwiegen beide und antwortet nur das erste wieder, gilt für das zweite gleich kein Stand', async () => {
    const { held, state, sessions } = heldCore({ work: {}, gemini: false })
    await wait(5)
    state.first.agents = timedOut
    state.work.agents = timedOut
    await wait(120)
    state.first.agents = agents()
    for (let second = 0; second < 70; second += 1) {
      await wait(1)
      expect(await held(), `nach ${second} s`).toEqual(['not-checked', 'claude-no-answer'])
    }
    sessions.dispose()
  })

  it('ein nicht lesbarer Eintrag und eine nicht gelesene Liste gelten je Konto', async () => {
    const { held, state, sessions } = heldCore({ work: { agents: withUnreadable(agents()) } })
    await wait(5)
    expect(await held()).toEqual(['not-checked', 'claude-unreadable'])
    state.off.add(WORK)
    expect(await held()).toEqual([undefined])
    state.off.clear()
    state.work.agents = agents()
    state.work.sessions = new Error(SECRET)
    await wait(60)
    expect(await held()).toEqual(['not-checked', 'sessions-unknown'])
    sessions.dispose()
  })
})

describe('ein bekannter Stand geht vor', () => {
  it('fehlt claude kurz, hält die laufende Session; ist es wieder da, zählt die nächste Antwort', async () => {
    const { held, state, sessions } = heldCore({ first: { agents: agents({ id: running }) } })
    await wait(5)
    expect(await held()).toEqual(['session-running'])
    Object.assign(state, { missing: true })
    state.first.agents = exits(127)
    await wait(5)
    expect(await held()).toEqual(['session-running'])
    Object.assign(state, { missing: false })
    state.first.agents = agents({ id: running })
    await wait(30)
    expect(await held()).toEqual(['session-running'])
    state.first.agents = agents()
    await wait(120)
    expect(await held()).toEqual([undefined])
    sessions.dispose()
  })

  it('fehlt claude länger, endet der Kern; danach wieder installiert, hält die Session erneut', async () => {
    const { held, state, sessions } = heldCore({ first: { agents: agents({ id: running }) } })
    await wait(5)
    state.missing = true
    state.first.agents = exits(127)
    await wait(90)
    expect(await held()).toEqual([undefined])
    // Ein gemerktes Fehlen gälte jetzt noch.
    state.missing = false
    expect(await held()).toEqual(['not-checked', 'claude-not-started'])
    state.first.agents = agents({ id: running })
    await wait(120)
    expect(await held()).toEqual(['session-running'])
    sessions.dispose()
  })

  it('ausgeschaltet hält nur, was als laufend bekannt ist, auch neben Gemini', async () => {
    const { held, state, sessions } = heldCore({ first: { agents: agents({ id: running }) } })
    state.off.add(firstAccount)
    await wait(5)
    expect(await held()).toEqual(['session-running'])
    state.first.agents = timedOut
    await wait(90)
    expect(await held()).toEqual([undefined])
    sessions.dispose()
  })

  it('sind alle Anbieter aus, hält eine Session in einem Terminal der App weiter', async () => {
    const terminals = { anyStopping: () => false, isDirectTerminal: () => true, shellPrograms: async () => [] }
    const { held, state, sessions } = heldCore({
      first: { agents: exits(127), sessions: known },
      over: { terminals } as never
    })
    state.asks = false
    await wait(60)
    expect(await held()).toEqual([undefined])
    vi.spyOn(sessions, 'openWindowSessions').mockResolvedValue([
      { id: old, status: undefined, location: 'app', archived: false } as never
    ])
    expect(await held()).toEqual(['session-running'])
    sessions.dispose()
  })
})

describe('was sonst den Kern hält, hält ihn auch ohne claude', () => {
  const native = { runningCount: () => 0, outstanding: () => false, flushHistory: () => false }
  const busyShell = { anyStopping: () => false, shellPrograms: async () => [{ program: { running: true } }] }
  it.each([
    ['ein Programm', { terminals: busyShell }, 'program-running'],
    [
      'eine direkte PTY ohne Transkript',
      { terminals: { ...busyShell, hasDirectSessions: () => true } },
      'session-running'
    ],
    ['ein nativer Lauf', { nativeSessions: { ...native, runningCount: () => 1 } }, 'session-running'],
    ['Arbeit einer Erweiterung', { contributions: { running: () => 1 } }, 'work-running'],
    ['Ungespeichertes', { unsaved: async () => true }, 'unsaved-changes'],
    ['ein offenes Fenster', { hasOpenWindow: () => true }, 'window-open']
  ])('%s, und die Suche läuft nicht', async (_case, over, reason) => {
    const core = heldCore({ first: { agents: exits(127), sessions: known }, over: over as never })
    core.state.missing = true
    await wait(60)
    expect(await core.held()).toEqual([reason])
    expect(core.missing).not.toHaveBeenCalled()
    core.sessions.dispose()
  })

  it('eine Session von Gemini', async () => {
    const id = sid('gemini-1')
    const core = heldCore({ first: { agents: exits(127), sessions: known }, gemini: [transcript(id, 'gemini')] })
    core.state.missing = true
    await wait(5)
    vi.spyOn(core.sessions, 'openWindowSessions').mockResolvedValue([
      { id, providerId: 'gemini', status: 'running', location: 'background', archived: false } as never
    ])
    expect(await core.held()).toEqual(['session-running'])
    core.sessions.dispose()
  })

  it('was während der Suche beginnt', async () => {
    let work = 0
    const core = heldCore({
      first: { agents: exits(127), sessions: known },
      over: { contributions: { running: () => work } } as never
    })
    await wait(60)
    core.missing.mockImplementationOnce(async () => {
      work = 1
      return true
    })
    expect(await core.held()).toEqual(['work-running'])
    core.sessions.dispose()
  })

  it('sind nur Programme oder Ungespeichertes ungeklärt, gibt es keine Ursache', async () => {
    const core = heldCore({
      first: { agents: exits(127), sessions: known },
      over: { unsaved: async () => 'unknown' } as never
    })
    core.state.missing = true
    await wait(60)
    expect(await core.held()).toEqual(['not-checked'])
    core.state.missing = false
    expect(await core.held()).toEqual(['not-checked', 'claude-not-started'])
    core.sessions.dispose()
  })
})

describe('die Suche nach claude', () => {
  it('läuft nicht, solange der Status bekannt ist', async () => {
    const { held, missing, sessions } = heldCore({ first: { sessions: known } })
    await wait(5)
    expect(await held()).toEqual([undefined])
    expect(missing).not.toHaveBeenCalled()
    sessions.dispose()
  })

  it('hängt sie, hält der Kern nach zehn Sekunden mit der Ursache der Abfrage, und sie läuft nie zweimal zugleich', async () => {
    const { core, state, missing, sessions } = heldCore({ first: { agents: timedOut, sessions: known } })
    await wait(60)
    state.missing = new Promise(() => {})
    const why = vi.fn()
    const asked = Promise.all([core.by({ why }), core.by({ why })])
    await wait(11)
    expect(await asked).toEqual(['not-checked', 'not-checked'])
    expect(why.mock.calls).toEqual([['claude-no-answer'], ['claude-no-answer']])
    expect(missing).toHaveBeenCalledOnce()
    sessions.dispose()
  })

  it('steht einmal im Protokoll, wenn der Kern darum enden darf; nirgends Pfade oder Ausgaben von claude', async () => {
    const { held, state, log, sessions } = heldCore({ first: { agents: exits(127), sessions: known } })
    await wait(60)
    expect(await held()).toEqual(['not-checked', 'claude-not-started'])
    expect(log.info).not.toHaveBeenCalled()
    state.missing = true
    await held()
    await held()
    expect(log.info.mock.calls).toEqual([['core.held.sessions', { claude: 'missing' }]])
    expect(JSON.stringify([log.info.mock.calls, log.error.mock.calls])).not.toContain(SECRET)
    sessions.dispose()
  })
})
