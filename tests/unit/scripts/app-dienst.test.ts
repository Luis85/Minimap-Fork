/** Der Dienst der App (remote-control/121): Prüfstand, der nächste Stand an echten Repositorys, Neustart und Unit. */
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  keepRunning,
  LEAVE_MS,
  LOOK_MS,
  TRIAL_MS,
  nextVersion,
  opensOwnFolder,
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

describe('Der nächste Stand', () => {
  const folder = mkdtempSync(join(tmpdir(), 'minimap-dienst-'))
  afterAll(() => rmSync(folder, { recursive: true, force: true }))
  let count = 0
  let work: string
  let run: string
  /** Was auf GitHub Kopf des Branches war, der neueste zuerst. */
  let heads: string[]
  const git = (cwd: string, ...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...args], {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim()
  function commit(file = 'app.txt', text = String(++count)) {
    writeFileSync(join(work, file), text)
    git(work, 'add', '-A')
    git(work, 'commit', '-qm', text)
    return git(work, 'rev-parse', 'HEAD')
  }
  const publish = (...args: string[]) => {
    git(work, 'push', '-q', ...args, 'origin', 'HEAD:refs/heads/arbeit')
    git(run, 'fetch', '-q', 'origin', '+refs/heads/arbeit:refs/remotes/origin/arbeit')
    heads.unshift(git(work, 'rev-parse', 'HEAD'))
  }
  /** Ein Push mit so vielen Commits; nennt den letzten. */
  function pushed(commits = 1) {
    for (let n = 0; n < commits; n++) commit()
    publish()
    return heads[0]!
  }
  const next = (verdicts: Record<string, Verdict>, failed?: string) =>
    nextVersion(
      {
        git: (args) => spawnSync('git', args, { cwd: run, encoding: 'utf8' }),
        verdict: (id) => verdicts[id] ?? 'open',
        heads: async () => heads
      },
      { remote: 'arbeit', local: 'lauf', failed }
    )

  beforeEach(() => {
    heads = []
    const place = join(folder, String(++count))
    mkdirSync(place)
    git(place, 'init', '-q', '--bare', 'ziel.git')
    git(place, 'init', '-q', '-b', 'arbeit', 'arbeit')
    work = join(place, 'arbeit')
    git(work, 'remote', 'add', 'origin', join(place, 'ziel.git'))
    commit('package-lock.json', '{}')
    git(work, 'push', '-q', 'origin', 'HEAD:refs/heads/arbeit')
    git(place, 'clone', '-q', '-b', 'arbeit', join(place, 'ziel.git'), 'lauf')
    run = join(place, 'lauf')
    git(run, 'switch', '-qc', 'lauf')
  })

  it('nimmt den neuesten grünen Commit und nie einen roten oder ungeprüften', async () => {
    const [green, newest, red, open] = [pushed(), pushed(), pushed(), pushed()] as const
    expect(await next({ [green]: 'green', [newest]: 'green', [red]: 'red', [open]: 'open' })).toEqual({
      target: newest
    })
    expect(await next({ [red]: 'red' })).toEqual({ reason: expect.stringContaining('grün') })
  })

  it('versucht einen gescheiterten Stand und ältere nicht noch einmal, erst einen neueren grünen', async () => {
    const [older, failed] = [pushed(), pushed()] as const
    const verdicts: Record<string, Verdict> = { [older]: 'green', [failed]: 'green' }
    expect(await next(verdicts, failed)).toEqual({ reason: expect.stringContaining('grün') })
    const newer = pushed()
    expect(await next({ ...verdicts, [newer]: 'green' }, failed)).toEqual({ target: newer })
  })

  it('tut nichts, wenn der Worktree aktuell ist', async () => {
    expect(await next({})).toEqual({})
  })

  it('hält an, wenn der Worktree auf einem anderen Branch steht', async () => {
    const id = commit()
    publish()
    git(run, 'switch', '-qc', 'anderer')
    expect(await next({ [id]: 'green' })).toEqual({ held: 'branch' })
  })

  it('hält an bei lokalen Änderungen, auch an neuen Dateien', async () => {
    const id = commit()
    publish()
    writeFileSync(join(run, 'neu.txt'), 'x')
    expect(await next({ [id]: 'green' })).toEqual({ held: 'changes' })
  })

  it('hält an, wenn der Verlauf umgeschrieben wurde', async () => {
    git(work, 'commit', '-q', '--amend', '-m', 'anders')
    const id = commit()
    publish('--force')
    expect(await next({ [id]: 'green' })).toEqual({ held: 'rewritten' })
  })

  it('hält an bei eigenen Commits im Worktree', async () => {
    writeFileSync(join(run, 'app.txt'), 'eigen')
    git(run, 'add', '-A')
    git(run, 'commit', '-qm', 'eigen')
    expect(await next({})).toEqual({ held: 'commits' })
  })

  it('hält an, wenn sich package-lock.json ändert', async () => {
    commit('package-lock.json', '{"neu":1}')
    const id = commit()
    publish()
    expect(await next({ [id]: 'green' })).toEqual({ held: 'dependencies' })
  })

  it('findet einen grünen Kopf auch als zweiten Elternteil eines Merges (remote-control/149)', async () => {
    git(work, 'switch', '-qc', 'weiter')
    commit('weiter.txt')
    git(work, 'switch', '-q', 'arbeit')
    const green = pushed()
    git(work, 'switch', '-q', 'weiter')
    git(work, 'merge', '-q', '-m', 'A übernommen', 'arbeit')
    publish()
    expect(git(work, 'rev-list', '--first-parent', 'HEAD').split('\n')).not.toContain(green)
    expect(await next({ [green]: 'green', [heads[0]!]: 'red' })).toEqual({ target: green })
    expect(await next({ [green]: 'green' })).toEqual({ target: green })
    // Er lief schon nicht: Dann kommt er nicht noch einmal, auch nicht über den Merge.
    expect(await next({ [green]: 'green' }, green)).toEqual({ reason: expect.stringContaining('grün') })
  })

  it('findet den vorigen grünen Kopf hinter einem Push mit vielen Commits', async () => {
    const green = pushed()
    pushed(12)
    expect(await next({ [green]: 'green' })).toEqual({ target: green })
  })

  it('nimmt keinen Kopf, der nicht im Verlauf steht, etwa aus einem Fork mit gleichem Branchnamen', async () => {
    pushed()
    heads.unshift('0123456789012345678901234567890123456789')
    git(work, 'switch', '-qc', 'fork', 'HEAD~1')
    const foreign = commit('fork.txt')
    git(work, 'push', '-q', 'origin', 'HEAD:refs/heads/fork')
    git(run, 'fetch', '-q', 'origin')
    heads.unshift(foreign)
    expect(await next(Object.fromEntries(heads.slice(0, 2).map((id) => [id, 'green'])))).toEqual({
      reason: expect.stringContaining('grün')
    })
  })

  it('nimmt keinen grünen Commit, der nur über einen Merge hineinkam', async () => {
    git(work, 'switch', '-q', '--orphan', 'fremd')
    const foreign = commit('fremd.txt')
    git(work, 'switch', '-q', 'arbeit')
    git(work, 'merge', '-q', '--allow-unrelated-histories', '-m', 'dazu', 'fremd')
    publish()
    expect(await next({ [foreign]: 'green' })).toEqual({ reason: expect.stringContaining('grün') })
  })
})

describe('Die App am Laufen halten', () => {
  /** Ein Rechner mit eigener Uhr: `wait` vergeht sofort, außer die App endet vorher. */
  function computer() {
    const stop = new AbortController()
    const state = {
      ...{ time: 0, over: false, phone: 'yes' as 'yes' | 'no' | 'offline', expected: true, known: {} as Known },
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
        return { ended, end: quit }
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
