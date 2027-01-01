/** Der Dienst der App (remote-control/121): Prüfstand, Neustart und Unit. */
import { describe, expect, it, vi } from 'vitest'
import {
  keepRunning,
  LEAVE_MS,
  LOOK_MS,
  TRIAL_MS,
  opensOwnFolder,
  pathWithoutNpm,
  scopeRule,
  sessionEnvironment,
  unitOf,
  verdictOf,
  type Check,
  type Known,
  type Next,
  type Verdict
} from '../../../scripts/lib/app-dienst.mjs'

const check = (name: string, conclusion: string | null, over: Partial<Check> = {}): Check => ({
  name,
  app: 'github-actions',
  status: conclusion ? 'completed' : 'in_progress',
  conclusion,
  started: '2026-12-26T10:00:00Z',
  ...over
})

describe('Prüfstand eines Commits', () => {
  it.each<[string, Check[], Verdict]>([
    ['grüner Entwurf', [check('Entwurf grün', 'success'), check('CI grün', 'skipped')], 'green'],
    ['grüne CI', [check('CI grün', 'success')], 'green'],
    ['rot', [check('Entwurf grün', 'failure')], 'red'],
    ['abgebrochen', [check('Entwurf grün', 'cancelled')], 'red'],
    ['läuft noch', [check('Entwurf grün', null)], 'open'],
    ['ohne Prüfung', [], 'open'],
    ['nur einzelne Prüfungen grün', [check('Umfang', 'success')], 'open'],
    ['gleicher Name von anderswo', [check('Entwurf grün', 'success', { app: 'andere-app' })], 'open'],
    [
      'erst als Entwurf grün, dann bereit und rot',
      [check('Entwurf grün', 'success'), check('CI grün', 'failure', { started: '2026-12-26T11:00:00Z' })],
      'red'
    ],
    [
      'bereit und noch nicht fertig',
      [check('CI grün', null, { started: '2026-12-26T11:00:00Z' }), check('Entwurf grün', 'success')],
      'open'
    ]
  ])('%s', (_name, checks, verdict) => {
    expect(verdictOf(checks)).toBe(verdict)
  })
})

describe('Die App am Laufen halten', () => {
  /** Ein Rechner mit eigener Uhr: `wait` vergeht sofort, außer die App endet vorher. */
  function computer() {
    const stop = new AbortController()
    const state = {
      ...{ time: 0, over: false, phone: 'yes' as 'yes' | 'no' | 'offline', expected: true, known: {} as Known },
      starved: false,
      pending: undefined as string | undefined,
      next: {} as Next | Error
    }
    const events: string[] = []
    const apps: ((code: number) => void)[] = []
    /** Was in der laufenden App geschieht, je Nachsehen eines. */
    const script: (() => void)[] = []
    const parts = {
      stop: stop.signal,
      say: vi.fn((_text: string) => {}),
      now: () => state.time,
      next: async () => {
        if (state.next instanceof Error) throw state.next
        return state.next
      },
      apply: vi.fn((target: string) => {
        events.push(`übernimmt ${target}`)
        state.next = {}
        return 'alt'
      }),
      back: (commit: string) => void events.push(`zurück auf ${commit}`),
      chats: {
        save: vi.fn((target: string) => `kopie-${target}`),
        restore: vi.fn((target: string, saved: string) => void events.push(`setzt ${saved} für ${target} ein`))
      },
      expected: () => state.expected,
      probe: async () => (state.over ? ('no' as const) : state.phone),
      state: { read: () => state.known, write: (known: Known) => void (state.known = known) },
      start: () => {
        events.push('startet')
        state.over = false
        const ended = new Promise<number>((done) => apps.push(done))
        const quit = async () => {
          events.push('beendet')
          end(0)
        }
        return { ended, end: quit, starved: () => state.starved }
      },
      request: {
        put: (target: string) => void (state.pending = target),
        drop: () => void (state.pending = undefined),
        pending: () => state.pending !== undefined
      },
      async wait(ms: number) {
        // Endete die App sofort, vergeht bis zum nächsten Blick keine Zeit mehr.
        if (ms === LOOK_MS && state.over) return
        state.time += ms
        // Erst der Test, dann der nächste Blick des Dienstes.
        await new Promise((done) => setImmediate(done))
        const act = script.shift()
        if (act) act()
        else if (ms === LOOK_MS) throw Error('Das Drehbuch ist zu Ende')
        await new Promise((done) => setImmediate(done))
      }
    }
    const end = (code: number) => {
      state.over = true
      apps.at(-1)!(code)
    }
    return { parts, state, events, script, stop, end }
  }

  it('merkt einen neuen Stand vor und übernimmt ihn erst, wenn die App dafür endete', async () => {
    const { parts, state, events, script, end } = computer()
    script.push(
      () => void (state.next = { target: 'neu' }),
      () => expect(state.pending).toBe('neu'),
      () => {
        expect(events).toEqual(['startet'])
        // Die App sagt zu und endet.
        state.pending = undefined
        end(0)
      },
      () => end(0)
    )
    await keepRunning(parts)
    expect(events).toEqual(['startet', 'übernimmt neu', 'startet'])
  })

  it('merkt nach der Zusage nichts mehr vor, bis das Beenden als abgebrochen gilt', async () => {
    const { parts, state, script, end } = computer()
    state.next = {}
    const seen: (string | undefined)[] = []
    script.push(
      () => void (state.next = { target: 'neu' }),
      () => void (state.pending = undefined),
      () => seen.push(state.pending),
      () => seen.push(state.pending),
      () => end(0)
    )
    await keepRunning(parts)
    expect(LEAVE_MS).toBeGreaterThanOrEqual(LOOK_MS)
    expect(seen).toEqual([undefined, 'neu'])
  })

  it('startet nach dem Beenden durch den Nutzer nicht neu, auch wenn ein Stand wartet', async () => {
    const { parts, state, events, script, end } = computer()
    script.push(
      () => void (state.next = { target: 'neu' }),
      () => end(0)
    )
    await keepRunning(parts)
    expect(events).toEqual(['startet'])
    expect(state.pending).toBeUndefined()
  })

  /** Beendet jede App gleich nach dem Start mit dem nächsten Code. */
  function endsWith(parts: ReturnType<typeof computer>['parts'], end: (code: number) => void, codes: number[]) {
    const start = parts.start
    parts.start = () => {
      const app = start()
      const code = codes.shift()
      if (code !== undefined) end(code)
      return app
    }
  }

  it('startet nach Abstürzen mit wachsenden Pausen neu und gibt nach dem dritten auf', async () => {
    const { parts, state, events, end } = computer()
    endsWith(parts, end, [1, 1, 1, 0])
    await keepRunning(parts)
    expect(events).toEqual(['startet', 'startet', 'startet'])
    expect(state.time).toBeGreaterThan(30_000)
    expect(parts.say.mock.lastCall![0]).toContain('gibt auf')
  })

  it('startet neu, wenn systemd die App nach einem Speichermangel beendete, auch bei Code 0 (remote-control/329)', async () => {
    const { parts, state, events, script, end } = computer()
    script.push(
      () => {
        state.starved = true
        end(0)
      },
      // Die Pause vor dem neuen Start.
      () => void (state.starved = false),
      () => end(0)
    )
    await keepRunning(parts)
    expect(events).toEqual(['startet', 'startet'])
    expect(parts.say.mock.calls.flat().join()).toContain('Speichermangel')
  })

  it('gibt nach dreimal Speichermangel auf und nennt ihn als Grund', async () => {
    const { parts, state, events, end } = computer()
    state.starved = true
    endsWith(parts, end, [0, 0, 0, 0])
    await keepRunning(parts)
    expect(events).toEqual(['startet', 'startet', 'startet'])
    expect(parts.say.mock.lastCall![0]).toMatch(/gibt auf.*Speichermangel/)
  })

  it('geht nach dem Absturz eines neuen Standes auf den vorigen zurück und sagt es dem Handy', async () => {
    const { parts, state, events, script, end } = computer()
    state.next = { target: 'neu' }
    endsWith(parts, end, [1])
    script.push(() => end(0))
    await keepRunning(parts)
    expect(events).toEqual([
      ...['übernimmt neu', 'startet', 'beendet', 'zurück auf alt'],
      ...['setzt kopie-neu für neu ein', 'startet']
    ])
    expect(state.known.failed).toEqual({ target: 'neu', running: 'alt' })
  })

  it('geht zurück, wenn ein neuer Stand hängt, erst nach zwei Minuten und nie mit zwei Fassungen zugleich', async () => {
    const { parts, state, events, script, end } = computer()
    Object.assign(state, { next: { target: 'neu' }, phone: 'no' })
    const back = parts.back
    let waited = 0
    parts.back = (commit) => {
      waited = state.time
      state.phone = 'yes'
      back(commit)
    }
    for (let at = 0; at < TRIAL_MS / 5_000; at++) script.push(() => {})
    script.push(() => end(0))
    await keepRunning(parts)
    expect(waited).toBe(TRIAL_MS)
    expect(events).toEqual([
      ...['übernimmt neu', 'startet', 'beendet', 'zurück auf alt'],
      ...['setzt kopie-neu für neu ein', 'startet']
    ])
  })

  it('nennt dem Nachsehen den gescheiterten Stand, auch nach einem Neustart des Dienstes', async () => {
    const { parts, state, script, end } = computer()
    state.known = { failed: { target: 'neu', running: 'alt' } }
    const asked: (string | undefined)[] = []
    parts.next = async (failed?: string) => {
      asked.push(failed)
      return {}
    }
    script.push(() => end(0))
    await keepRunning(parts)
    expect(new Set(asked)).toEqual(new Set(['neu']))
  })

  it('vergisst den gescheiterten Stand, sobald ein neuerer läuft', async () => {
    const { parts, state, script, end } = computer()
    Object.assign(state, { next: { target: 'neuer' }, known: { failed: { target: 'neu', running: 'alt' } } })
    script.push(() => end(0))
    await keepRunning(parts)
    expect(state.known.failed).toBeUndefined()
    expect(parts.chats.restore).not.toHaveBeenCalled()
  })

  it('übernimmt ohne Kopie der Chats nichts und bittet die App erst wieder, wenn sie gelingt', async () => {
    const { parts, state, events, script, end } = computer()
    state.next = { target: 'neu' }
    parts.chats.save.mockImplementation(() => {
      throw Error('kein Platz')
    })
    script.push(
      () => expect(state.known.held).toBe('backup'),
      () => {
        expect(state.pending).toBeUndefined()
        parts.chats.save.mockImplementation(() => 'kopie')
      },
      () => {
        expect(state.pending).toBe('neu')
        expect(state.known.held).toBeUndefined()
        end(0)
      }
    )
    await keepRunning(parts)
    expect(events).toEqual(['startet'])
    expect(parts.say.mock.calls.flat().join()).toContain('kein Platz')
  })

  it('startet den vorigen Stand auch, wenn sich die Chats nicht einsetzen lassen', async () => {
    const { parts, state, events, script, end } = computer()
    state.next = { target: 'neu' }
    parts.chats.restore.mockImplementation(() => {
      throw Error('gesperrt')
    })
    endsWith(parts, end, [1])
    script.push(() => end(0))
    await keepRunning(parts)
    expect(events.slice(-2)).toEqual(['zurück auf alt', 'startet'])
    expect(parts.say.mock.calls.flat().join()).toContain('gesperrt')
  })

  it('gibt auf, wenn auch der vorige Stand dreimal nicht läuft, und nennt den Grund', async () => {
    const { parts, state, events, end } = computer()
    state.next = { target: 'neu' }
    endsWith(parts, end, [1, 1, 1, 1, 0])
    await keepRunning(parts)
    expect(events.filter((event) => event === 'startet')).toHaveLength(4)
    expect(parts.say.mock.lastCall![0]).toContain('gibt auf')
  })

  it.each([
    ['war die Freigabe vorher aus', { expected: false, phone: 'no' as const }],
    ['fehlt das Netzwerk', { phone: 'offline' as const }]
  ])('verlangt keine Antwort: %s', async (_name, over) => {
    const { parts, state, events, script, end } = computer()
    Object.assign(state, { next: { target: 'neu' }, ...over })
    for (let at = 0; at < TRIAL_MS / 5_000; at++) script.push(() => {})
    script.push(() => end(0))
    await keepRunning(parts)
    expect(events).toEqual(['übernimmt neu', 'startet'])
    expect(state.known.failed).toBeUndefined()
  })

  it('nennt jeden Grund einmal und läuft weiter, wenn GitHub nicht antwortet', async () => {
    const { parts, state, events, script, end } = computer()
    state.next = Error('kein Netz')
    script.push(
      () => {},
      () => void (state.next = { held: 'paused' }),
      () => {},
      () => end(0)
    )
    await keepRunning(parts)
    expect(events).toEqual(['startet'])
    const said = parts.say.mock.calls.map(([text]) => text)
    expect(said.filter((text) => text.includes('kein Netz'))).toHaveLength(1)
    expect(said.filter((text) => text.includes('angehalten'))).toHaveLength(1)
  })

  it('startet den alten Stand, wenn sich der neue nicht übernehmen lässt', async () => {
    const { parts, state, events, script, end } = computer()
    state.next = { target: 'neu' }
    parts.apply.mockImplementation(() => {
      throw Error('gesperrt')
    })
    script.push(() => end(0))
    await keepRunning(parts)
    expect(events).toEqual(['startet'])
    expect(parts.say.mock.calls.flat().join()).toContain('gesperrt')
  })

  it('wartet beim Anhalten auf das Ende der App und startet keine neue', async () => {
    const { parts, events, script, stop, end } = computer()
    script.push(() => {
      stop.abort()
      end(0)
    })
    await keepRunning(parts)
    expect(events).toEqual(['startet'])
  })
})

it('schützt Pfade in der Unit und lässt Sessions im Hintergrund am Leben', () => {
  const unit = unitOf({
    worktree: '/home/x/100% Ordner',
    command: ['/usr/bin/node', '/home/x/$a "b"/dienst.mjs'],
    path: '/bin:/x%y'
  })
  expect(unit).toContain('WorkingDirectory=/home/x/100%% Ordner\n')
  expect(unit).toContain('ExecStart="/usr/bin/node" "/home/x/$$a \\"b\\"/dienst.mjs"\n')
  expect(unit).toContain('Environment="PATH=/bin:/x%%y"\n')
  expect(unit).toContain('KillMode=process\n')
})

describe('PATH ohne die Ordner von npm', () => {
  const gyp = '/opt/node/lib/node_modules/npm/node_modules/@npmcli/run-script/lib/node-gyp-bin'
  const npm = `/home/x/app/node_modules/.bin:/home/x/node_modules/.bin:/node_modules/.bin:${gyp}`

  it.each([
    ['einem Aufruf mit npm run', `${npm}:/opt/node/bin:/usr/bin`, '/opt/node/bin:/usr/bin'],
    ['verschachtelten Aufrufen', `${npm}:${npm}:/opt/node/bin:/usr/bin`, '/opt/node/bin:/usr/bin'],
    ['einem Ordner, den eine Shell dazwischen voranstellt', `/eigen:${npm}:/usr/bin`, '/eigen:/usr/bin'],
    [
      'eigenen Ordnern dieser Art',
      `${npm}:/home/x/mein/node_modules/.bin:/usr/bin`,
      '/home/x/mein/node_modules/.bin:/usr/bin'
    ]
  ])('bleibt nach %s der des Nutzers', (_, path, own) => {
    expect(pathWithoutNpm(path)).toBe(own)
  })

  it('bleibt ohne npm unverändert', () => {
    const path = '/home/x/mein/node_modules/.bin:/usr/bin::/bin'
    expect(pathWithoutNpm(path)).toBe(path)
  })
})

it('lässt die App laufen, wenn der Kernel ein Programm in ihrem Scope beendet', () => {
  // systemd wendet den Ordner auf jeden Scope an, dessen Name so beginnt, etwa `app-minimap-2772670.scope`.
  expect(scopeRule.folder).toBe('app-minimap-.scope.d')
  expect(scopeRule.text).toBe('[Scope]\nOOMPolicy=continue\n')
})

it('liest die Umgebung der Anmeldung', () => {
  expect(sessionEnvironment("DISPLAY=:0\nA=b=c\nX=$'a\\nb'\n\n")).toEqual({ DISPLAY: ':0', A: 'b=c' })
})

it.each([
  ['wie Electron sie überschreibt', '/x/node_modules/electron/dist/electron .\0', true],
  ['mit Nullzeichen getrennt', '/x/node_modules/electron/dist/electron\0.\0', true],
  ['mit weiteren Angaben', '/x y/electron . --remote-debugging-port=9222\0', true],
  ['ein Hilfsprozess', '/x/electron --type=renderer --app-path=/x/.\0', false],
  ['ein anderer Ordner', '/x/electron\0./anders\0', false],
  ['ein anderes Programm', '/usr/bin/node\0.\0', false]
])('erkennt an der Befehlszeile, ob die App aus ihrem Ordner läuft: %s', (_name, cmdline, expected) => {
  expect(opensOwnFolder(cmdline)).toBe(expected)
})
