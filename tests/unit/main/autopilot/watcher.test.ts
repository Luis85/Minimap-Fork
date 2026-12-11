import { describe, expect, it, vi } from 'vitest'
import { createAutopilotStore } from '@src/main/autopilot/autopilot-store'
import { createRunsStore } from '@src/main/autopilot/runs-store'
import { createAutopilot, type AutopilotDependencies } from '@src/main/autopilot/watcher'
import type { AppData } from '@src/main/ports/app-data'
import type { Page } from '@src/main/ports/page'
import { DEFAULT_AUTOPILOT, type AutopilotConfig } from '@src/shared/autopilot/config'
import type { AutopilotStartSettings, UnattendedStartResult } from '@src/shared/autopilot/unattended-start'
import type { AutopilotView } from '@src/shared/autopilot/runs'
import { absolutePath } from '@src/shared/brands'
import type { WorktreeView } from '@src/shared/git/worktrees'
import type { Session } from '@src/shared/session'
import { defaultConfig } from '@src/shared/workflow/config'
import type { Ticket } from '@src/shared/workflow/model'
import { fakePage } from '@tests/fakes/page'
import { sid } from '@tests/fakes/session-id'
import { feature, session, ticket as buildTicket } from '../../builders'

const ENV = absolutePath('/repo')
const workflow = defaultConfig(
  { inbox: 'Eingang', clarify: 'Klären', ready: 'Bereit', build: 'Bauen', verify: 'Nachprüfen', closed: 'Geschlossen' },
  'P',
  'F',
  'B'
)

const path = (number: string): string => `.scratch/f/issues/${number}-t.md`
const ticket = (number: string, fields: Parameters<typeof buildTicket>[0] = {}): Ticket =>
  buildTicket({ path: path(number), feature: 'f', number, title: `T${number}`, stage: 'ready', ...fields })
const worktreeOf = (number: string): WorktreeView => ({
  path: `/wt/f-${number}`,
  branch: `minimap/f/${number}-t`,
  base: 'main',
  owner: { kind: 'ticket', feature: 'f', number },
  state: { kind: 'clean' },
  since: 0
})

/** Die App-Daten im Speicher: Ein zweiter Wächter auf denselben Daten ist ein Neustart der App. */
function memoryAppData(): AppData {
  const files = new Map<string, unknown>()
  return {
    read: (file) => structuredClone(files.get(file)),
    setKey: (file, key, value) => {
      files.set(file, { ...(files.get(file) as object | undefined), [key]: value })
    },
    update: (file, change) => {
      files.set(file, structuredClone(change(structuredClone(files.get(file)))))
    }
  }
}

/** Ein Start, den der Test von außen beendet. */
interface PendingStart {
  ticket: string
  settings: AutopilotStartSettings
  finish(result: UnattendedStartResult): void
}

/** Die Welt des Wächters: Board, Worktrees, Sessions und die Starts, alles veränderbar. */
function world(appData: AppData = memoryAppData()) {
  const board = { tickets: [] as Ticket[] }
  const known = { worktrees: true, sessions: true }
  const worktrees: WorktreeView[] = []
  const sessions: Session[] = []
  const pending: PendingStart[] = []
  const closers = new Map<number, () => void>()
  const published: AutopilotView[] = []
  let clock = 1_000
  const start = vi.fn(
    (_environment: string, ticketPath: string, settings: AutopilotStartSettings) =>
      new Promise<UnattendedStartResult>((resolve) => pending.push({ ticket: ticketPath, settings, finish: resolve }))
  )
  const deps: AutopilotDependencies = {
    start,
    store: createAutopilotStore(appData, { error: vi.fn() }, 'posix'),
    runs: createRunsStore(appData, { error: vi.fn() }, 'posix'),
    workflowConfigOf: async () => workflow,
    boardOf: async () => ({
      root: '.scratch',
      features: [feature({ id: 'f', path: '.scratch/f', title: 'f' })],
      tickets: board.tickets,
      unreadable: []
    }),
    worktreesOf: () => (known.worktrees ? worktrees : undefined),
    sessionsOf: async () => (known.sessions ? sessions : undefined),
    publish: (_page, state) => published.push(state),
    whenClosed: (page, closed) => closers.set(page.id, closed),
    now: () => clock,
    log: { error: vi.fn() },
    collectMs: 0
  }
  const autopilot = createAutopilot(deps)
  return {
    appData,
    autopilot,
    board,
    known,
    worktrees,
    sessions,
    pending,
    start,
    published,
    configure: (config: Partial<AutopilotConfig>) => autopilot.saveConfig(ENV, { ...DEFAULT_AUTOPILOT, ...config }),
    open: (id = 1): Page => {
      const page = fakePage(id)
      autopilot.attach(ENV, page)
      return page
    },
    close: (id = 1) => closers.get(id)?.(),
    tick: (ms: number) => (clock += ms),
    /** Der Start des Tickets gelingt: Worktree, Session *läuft*, `stage: build` in der Kopie. */
    succeed(number: string, id = `s-${number}`) {
      const at = pending.findIndex((one) => one.ticket === path(number))
      const [one] = pending.splice(at, 1)
      worktrees.push(worktreeOf(number))
      sessions.push(
        session({ id, status: 'running', location: 'background', worktree: `/wt/f-${number}`, automatic: true })
      )
      board.tickets = board.tickets.map((entry) =>
        entry.path === path(number) ? { ...entry, stage: 'build', sessions: [sid(id)] } : entry
      )
      one!.finish({ sessionId: sid(id), worktree: `/wt/f-${number}`, linked: true })
    },
    /** Der Start scheitert nach dem Worktree: Das Ticket steht mit Worktree wieder in „Bereit“. */
    fail(number: string, reason: 'start-failed' | 'prepare-failed' = 'start-failed', { listed = true } = {}) {
      const at = pending.findIndex((one) => one.ticket === path(number))
      const [one] = pending.splice(at, 1)
      if (listed) worktrees.push(worktreeOf(number))
      one!.finish({ reason, worktree: `/wt/f-${number}`, output: `${reason} bei ${number}` })
    },
    /** Die Session des Tickets ist fertig und wartet: Sie gibt ihren Platz frei (Q8). */
    idle(number: string) {
      const one = sessions.find(({ worktree }) => worktree === `/wt/f-${number}`)
      if (one) one.status = 'free'
    },
    refresh: () => autopilot.touch(ENV)
  }
}

/** Wartet, bis die Lesungen und Starts gelaufen sind. */
const settled = () => new Promise((resolve) => setTimeout(resolve, 20))

const started = (start: ReturnType<typeof world>['start']): string[] => start.mock.calls.map(([, ticket]) => ticket)

describe('Ein Wächter je Ordner (Q10, Q27)', () => {
  it('startet ein Ticket einmal, auch wenn der Ordner in zwei Fenstern offen ist', async () => {
    const w = world()
    w.board.tickets = [ticket('01')]
    w.configure({ on: true })
    w.open(1)
    w.open(2)
    await settled()
    expect(started(w.start)).toEqual([path('01')])
  })

  it('lebt, solange eines der Fenster offen ist, danach holt er nichts mehr', async () => {
    const w = world()
    w.configure({ on: true })
    w.open(1)
    w.open(2)
    await settled()
    w.close(1)
    w.board.tickets = [ticket('01')]
    w.refresh()
    await settled()
    expect(started(w.start)).toEqual([path('01')])
    w.succeed('01')
    await settled()
    w.close(2)
    w.idle('01')
    w.board.tickets = [...w.board.tickets, ticket('02')]
    w.refresh()
    await settled()
    expect(started(w.start)).toEqual([path('01')])
  })

  it('meldet den Stand jedem Fenster des Ordners', async () => {
    const w = world()
    w.board.tickets = [ticket('01')]
    w.open(1)
    await settled()
    expect(w.published.at(-1)).toMatchObject({ known: true, on: false, pickable: [{ ticket: path('01') }] })
  })
})

describe('Erst alles kennen, dann holen', () => {
  it('startet nichts, solange die Worktrees nicht gemeldet sind', async () => {
    const w = world()
    w.known.worktrees = false
    w.board.tickets = [ticket('01')]
    w.configure({ on: true })
    w.open()
    await settled()
    expect(w.start).not.toHaveBeenCalled()
    expect(w.published.at(-1)).toMatchObject({ known: false, on: true })
    w.known.worktrees = true
    w.refresh()
    await settled()
    expect(started(w.start)).toEqual([path('01')])
  })

  it('startet nichts, solange der Status der Sessions nicht bekannt ist', async () => {
    const w = world()
    w.known.sessions = false
    w.board.tickets = [ticket('01')]
    w.configure({ on: true })
    w.open()
    await settled()
    expect(w.start).not.toHaveBeenCalled()
  })
})

describe('Gleichzeitigkeit (Q8)', () => {
  it('holt ab Werk eins zur Zeit; erst wenn die Session nicht mehr läuft, das nächste', async () => {
    const w = world()
    w.board.tickets = [ticket('01'), ticket('02')]
    w.configure({ on: true })
    w.open()
    await settled()
    expect(started(w.start)).toEqual([path('01')])
    w.succeed('01')
    await settled()
    expect(started(w.start)).toEqual([path('01')])
    w.idle('01')
    w.refresh()
    await settled()
    expect(started(w.start)).toEqual([path('01'), path('02')])
  })

  it('holt bis zur eingestellten Zahl zugleich', async () => {
    const w = world()
    w.board.tickets = [ticket('01'), ticket('02'), ticket('03')]
    w.configure({ on: true, concurrency: 2 })
    w.open()
    await settled()
    expect(started(w.start)).toEqual([path('01'), path('02')])
  })

  it('startet ein gerade gestartetes Ticket nicht noch einmal, solange das Board es noch in „Bereit“ zeigt', async () => {
    const w = world()
    w.board.tickets = [ticket('01'), ticket('02')]
    w.configure({ on: true, concurrency: 2 })
    w.open()
    await settled()
    // Der Start gelingt, aber weder Worktree noch Session sind schon gemeldet.
    const one = w.pending.shift()!
    one.finish({ sessionId: sid('neu'), worktree: '/wt/f-01', linked: true })
    await settled()
    w.refresh()
    await settled()
    expect(started(w.start)).toEqual([path('01'), path('02')])
  })

  it('gibt Modell, Effort, Modus und Vorlagen aus der Konfiguration an den Start', async () => {
    const w = world()
    w.board.tickets = [ticket('01')]
    w.configure({ on: true, model: 'opus', effort: 'high', permissionMode: 'plan', templates: { 'auto-ticket': 'x' } })
    w.open()
    await settled()
    expect(w.pending[0]!.settings).toEqual({
      templates: { 'auto-ticket': 'x' },
      model: 'opus',
      effort: 'high',
      permissionMode: 'plan'
    })
  })
})

describe('Ausschalten (Q20)', () => {
  it('holt aus nichts, auch wenn Tickets abholbar sind', async () => {
    const w = world()
    w.board.tickets = [ticket('01')]
    w.open()
    await settled()
    expect(w.start).not.toHaveBeenCalled()
  })

  it('holt nach dem Ausschalten nichts Neues; die laufende Session bleibt', async () => {
    const w = world()
    w.board.tickets = [ticket('01'), ticket('02')]
    w.configure({ on: true })
    w.open()
    await settled()
    w.succeed('01')
    w.configure({ on: false })
    w.idle('01')
    w.refresh()
    await settled()
    expect(started(w.start)).toEqual([path('01')])
    expect(w.sessions[0]).toMatchObject({ status: 'free' })
  })
})

describe('Anhalten nach 3 Fehlstarts (Q14)', () => {
  async function threeFailures() {
    const w = world()
    w.board.tickets = ['01', '02', '03', '04'].map((number) => ticket(number))
    w.configure({ on: true })
    w.open()
    for (const number of ['01', '02', '03']) {
      await settled()
      w.fail(number)
    }
    await settled()
    return w
  }

  it('nimmt nach einem Fehlstart das nächste Ticket, nach dem dritten hält er an, mit Grund', async () => {
    const w = await threeFailures()
    expect(started(w.start)).toEqual([path('01'), path('02'), path('03')])
    expect(w.published.at(-1)).toMatchObject({ paused: { reason: 'start-failures' }, on: true })
  })

  it('zeigt die gescheiterten Tickets als hängengeblieben mit Ursache, Zeit und Ausgabe (Q33)', async () => {
    const w = await threeFailures()
    expect(w.published.at(-1)!.stuck.map(({ ticket: one, failed }) => [one, failed?.reason, failed?.output])).toEqual([
      [path('01'), 'start-failed', 'start-failed bei 01'],
      [path('02'), 'start-failed', 'start-failed bei 02'],
      [path('03'), 'start-failed', 'start-failed bei 03']
    ])
  })

  it('startet ein gescheitertes Ticket nie selbst, obwohl es mit Worktree in „Bereit“ steht (Q13, Q24)', async () => {
    const w = world()
    w.board.tickets = [ticket('01')]
    w.configure({ on: true })
    w.open()
    await settled()
    w.fail('01')
    await settled()
    w.refresh()
    await settled()
    expect(started(w.start)).toEqual([path('01')])
  })

  it('„Fortsetzen“ hebt das Anhalten auf, und er holt das nächste Ticket', async () => {
    const w = await threeFailures()
    w.autopilot.resume(ENV)
    await settled()
    expect(started(w.start)).toEqual([path('01'), path('02'), path('03'), path('04')])
    expect(w.published.at(-1)!.paused).toBeUndefined()
  })
})

describe('Erneut starten (Q36)', () => {
  it('startet genau dieses Ticket sofort, auch wenn der Autopilot aus ist', async () => {
    const w = world()
    w.board.tickets = [ticket('01'), ticket('02')]
    w.open()
    await settled()
    const retried = w.autopilot.retry(ENV, path('02'))
    await settled()
    expect(started(w.start)).toEqual([path('02')])
    w.succeed('02')
    expect(await retried).toEqual({ sessionId: sid('s-02') })
  })

  it('startet auch, wenn angehalten und alle Plätze belegt sind, zählt nicht und hebt das Anhalten nicht auf', async () => {
    const w = world()
    w.board.tickets = ['01', '02', '03', '04', '05'].map((number) => ticket(number))
    w.configure({ on: true })
    w.open()
    await settled()
    w.succeed('01')
    w.idle('01')
    w.refresh()
    for (const number of ['02', '03', '04']) {
      await settled()
      w.fail(number)
    }
    await settled()
    // Angehalten; die Session von 01 läuft wieder und belegt den einen Platz.
    w.sessions[0]!.status = 'running'
    w.refresh()
    await settled()
    const retried = w.autopilot.retry(ENV, path('02'))
    await settled()
    w.fail('02')
    expect(await retried).toEqual({ reason: 'start-failed' })
    await settled()
    expect(w.published.at(-1)).toMatchObject({ paused: { reason: 'start-failures' } })
    w.autopilot.resume(ENV)
    w.idle('01')
    w.refresh()
    await settled()
    // Nach „Fortsetzen“ ist die Reihe leer: Ein einziger weiterer Fehlstart hält nicht an.
    w.fail('05')
    await settled()
    expect(w.published.at(-1)!.paused).toBeUndefined()
  })

  it('startet ein Ticket nicht zweimal, solange sein Start läuft', async () => {
    const w = world()
    w.board.tickets = [ticket('01')]
    w.open()
    await settled()
    void w.autopilot.retry(ENV, path('01'))
    expect(await w.autopilot.retry(ENV, path('01'))).toEqual({ reason: 'starting' })
    expect(w.start).toHaveBeenCalledOnce()
  })

  it('bereitet nach „Vorbereitung gescheitert“ den Worktree noch einmal vor', async () => {
    const w = world()
    w.board.tickets = [ticket('01')]
    w.configure({ on: true })
    w.open()
    await settled()
    w.fail('01', 'prepare-failed')
    await settled()
    void w.autopilot.retry(ENV, path('01'))
    await settled()
    expect(w.pending[0]!.settings).toMatchObject({ prepare: true })
  })
})

describe('Fehlstart, bevor Git den neuen Worktree meldet', () => {
  it('startet das Ticket nicht noch einmal, auch wenn die Worktrees ihn noch nicht melden', async () => {
    const w = world()
    w.board.tickets = [ticket('01')]
    w.configure({ on: true })
    w.open()
    await settled()
    w.fail('01', 'prepare-failed', { listed: false })
    await settled()
    w.tick(1_000)
    w.refresh()
    await settled()
    expect(started(w.start)).toEqual([path('01')])
    // Erst gemeldet, dann aufgeräumt (Q37): wieder abholbar.
    w.worktrees.push(worktreeOf('01'))
    w.refresh()
    await settled()
    w.tick(1_000)
    w.worktrees.length = 0
    w.refresh()
    await settled()
    expect(started(w.start)).toEqual([path('01'), path('01')])
  })
})

describe('Ohne Fenster der Umgebung', () => {
  it('versucht einen Start ohne Fenster nicht gleich wieder', async () => {
    const w = world()
    w.board.tickets = [ticket('01')]
    w.configure({ on: true })
    w.open()
    await settled()
    w.pending.shift()!.finish({ reason: 'no-window' })
    await settled()
    expect(w.start).toHaveBeenCalledOnce()
  })
})

describe('Wiederaufnahme nach Neustart (Q10, Q13)', () => {
  it('macht mit gespeichertem Schalter weiter', async () => {
    const before = world()
    before.configure({ on: true, concurrency: 2 })
    const after = world(before.appData)
    after.board.tickets = [ticket('01')]
    after.open()
    await settled()
    expect(started(after.start)).toEqual([path('01')])
    expect(after.autopilot.configOf(ENV)).toMatchObject({ on: true, concurrency: 2 })
  })

  it('startet gescheiterte Tickets auch nach dem Neustart nicht selbst, und angehalten bleibt angehalten', async () => {
    const before = world()
    before.board.tickets = ['01', '02', '03', '04'].map((number) => ticket(number))
    before.configure({ on: true })
    before.open()
    for (const number of ['01', '02', '03']) {
      await settled()
      before.fail(number)
    }
    await settled()
    before.close()

    const after = world(before.appData)
    after.board.tickets = before.board.tickets
    after.worktrees.push(...before.worktrees)
    after.open()
    await settled()
    expect(after.start).not.toHaveBeenCalled()
    expect(after.published.at(-1)).toMatchObject({ paused: { reason: 'start-failures' } })
    after.autopilot.resume(ENV)
    await settled()
    expect(started(after.start)).toEqual([path('04')])
  })

  it('startet ein hängengebliebenes Ticket nach dem Neustart nicht neu (Q13)', async () => {
    const w = world()
    w.board.tickets = [ticket('01', { stage: 'build', sessions: ['alt'] }), ticket('02')]
    w.worktrees.push(worktreeOf('01'))
    w.configure({ on: true })
    w.open()
    await settled()
    expect(started(w.start)).toEqual([path('02')])
    expect(w.published.at(-1)!.stuck).toEqual([{ ticket: path('01'), worktree: '/wt/f-01' }])
  })

  it('vergisst einen Fehlstart, sobald der Worktree aufgeräumt ist, und holt das Ticket wieder (Q37)', async () => {
    const w = world()
    w.board.tickets = [ticket('01')]
    w.configure({ on: true })
    w.open()
    await settled()
    w.fail('01')
    await settled()
    w.tick(1_000)
    w.worktrees.length = 0
    w.refresh()
    await settled()
    expect(started(w.start)).toEqual([path('01'), path('01')])
  })
})

describe('Verlauf der Läufe (always-on-agents/07)', () => {
  const runsOf = (w: ReturnType<typeof world>) => createRunsStore(w.appData, { error: vi.fn() }, 'posix').runs(ENV)

  it('trägt einen gelungenen Start als läuft ein und beendet ihn in der Prüfspalte als in Prüfung', async () => {
    const w = world()
    w.board.tickets = [ticket('01')]
    w.configure({ on: true })
    w.open()
    await settled()
    w.succeed('01')
    await settled()
    expect(runsOf(w)).toEqual([
      { ticket: path('01'), title: 'T01', sessionId: 's-01', worktree: '/wt/f-01', start: 1_000, result: 'running' }
    ])
    w.tick(500)
    w.board.tickets = w.board.tickets.map((entry) => ({ ...entry, stage: 'verify' }))
    w.refresh()
    await settled()
    expect(runsOf(w)).toEqual([
      {
        ticket: path('01'),
        title: 'T01',
        sessionId: 's-01',
        worktree: '/wt/f-01',
        start: 1_000,
        end: 1_500,
        result: 'in-review'
      }
    ])
    expect(w.published.at(-1)!.runs).toEqual(runsOf(w))
  })

  it('folgt der Session: braucht dich, dann hängengeblieben, wenn sie frei ist und das Ticket nicht in der Prüfspalte', async () => {
    const w = world()
    w.board.tickets = [ticket('01')]
    w.configure({ on: true })
    w.open()
    await settled()
    w.succeed('01')
    await settled()
    w.tick(100)
    w.sessions[0]!.status = 'needs-you'
    w.refresh()
    await settled()
    expect(runsOf(w)[0]).toMatchObject({ result: 'needs-you' })
    expect(runsOf(w)[0]?.end).toBeUndefined()
    w.tick(100)
    w.idle('01')
    w.refresh()
    await settled()
    expect(runsOf(w)[0]).toMatchObject({ result: 'stuck', end: 1_200 })
  })

  it('trägt einen gescheiterten Start mit Ende und Ausgabe ein; die Oberfläche bekommt ihn ohne Ausgabe', async () => {
    const w = world()
    w.board.tickets = [ticket('01')]
    w.configure({ on: true })
    w.open()
    await settled()
    w.fail('01', 'prepare-failed')
    await settled()
    expect(runsOf(w)).toEqual([
      {
        ticket: path('01'),
        worktree: '/wt/f-01',
        start: 1_000,
        end: 1_000,
        result: 'prepare-failed',
        reason: 'prepare-failed',
        output: 'prepare-failed bei 01'
      }
    ])
    expect(w.published.at(-1)!.runs).toEqual([expect.not.objectContaining({ output: expect.anything() as unknown })])
  })

  it('legt bei „Erneut starten“ einen neuen Eintrag an, gekennzeichnet als von Hand', async () => {
    const w = world()
    w.board.tickets = [ticket('01')]
    w.configure({ on: true })
    w.open()
    await settled()
    w.fail('01')
    await settled()
    w.tick(1_000)
    const retried = w.autopilot.retry(ENV, path('01'))
    await settled()
    w.succeed('01', 's-01b')
    await retried
    await settled()
    expect(runsOf(w).map(({ result, start, manual }) => [result, start, manual])).toEqual([
      ['start-failed', 1_000, undefined],
      ['running', 2_000, true]
    ])
  })

  it('liefert den Verlauf auch ohne Wächter aus dem Gespeicherten', async () => {
    const w = world()
    w.board.tickets = [ticket('01')]
    w.configure({ on: true })
    w.open()
    await settled()
    w.fail('01')
    await settled()
    w.close()
    expect(w.autopilot.stateOf(ENV).runs).toEqual([
      {
        ticket: path('01'),
        worktree: '/wt/f-01',
        start: 1_000,
        end: 1_000,
        result: 'start-failed',
        reason: 'start-failed'
      }
    ])
  })
})
