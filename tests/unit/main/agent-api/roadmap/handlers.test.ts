/**
 * `roadmap.read` (remote-control/570) am Tor, über Dateien im Speicher: die Abschnitte in ihrer Folge, je Fall eine eigene
 * Antwort, und für jede Art von Aufrufer dieselbe. Nichts davon schreibt, und nichts fragt Git oder GitHub.
 */
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { createAgentApiGate } from '@src/main/agent-api'
import { roadmapHandlers } from '@src/main/agent-api/roadmap/handlers'
import { roadmapRead } from '@src/shared/agent-api/operations/read-the-roadmap'
import * as progress from '@src/shared/roadmap/progress'
import { boardParts, boardServicesOver, servicesOf } from '@tests/fakes/agent-board'
import { memoryFiles } from '@tests/fakes/memory-files'
import { codex, owner, ownAgent, U } from '@tests/support/agent-api-example'
import { ROADMAP_PROJECT } from '@tests/support/roadmap-project'

const ROADMAP = 'docs/ueberblick/roadmap.md'
const PLAN = '.scratch/releases/plan/0.1.0.md'
const PROJECT = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b21'

/** `reading` sieht jede gelesene Datei zuerst und darf statt ihr einen Grund geben. */
type Reading = (entry: string) => { reason: 'credential-file' | 'outside' } | undefined

function setup(files: Record<string, string>, reading: Reading = () => undefined) {
  const stored = memoryFiles(files)
  const memory: typeof stored = {
    ...stored,
    readText: async (environment, entry, options) => reading(entry) ?? stored.readText(environment, entry, options)
  }
  /** Was ein Gerät gerade hat; ein Test nimmt es ihm mitten im Lesen. */
  const held = { paired: true, project: true, shared: true, window: true }
  const changed = new Set<() => void>()
  const lose = (what: keyof typeof held) => {
    held[what] = false
    for (const listener of changed) listener()
  }
  const allowed = () => ({ ok: true as const, level: 'see' as const })
  const gate = createAgentApiGate({
    operations: [roadmapRead],
    handlers: roadmapHandlers({ services: servicesOf(boardServicesOver(boardParts(memory))), files: memory }),
    access: { check: allowed, peek: allowed, onChange: () => ({ dispose: () => {} }) },
    devices: {
      recognize: (token) =>
        token === 'telefon' && held.paired ? { id: 'handy', control: false, start: false } : undefined,
      onChange: (listener) => {
        changed.add(listener)
        return () => changed.delete(listener)
      }
    }
  })
  const phone = gate.forDevice('telefon', {
    session: () => undefined,
    project: (id) => (id === PROJECT && held.project ? U : undefined),
    allowed: async () => held.shared,
    hasWindow: () => held.window
  })
  return {
    lose,
    ask: (caller = codex) => gate.answer({ operation: 'roadmap.read', caller, input: {} }),
    abortable: (signal: AbortSignal) => gate.answer({ operation: 'roadmap.read', caller: codex, input: {}, signal }),
    window: () => gate.forWindow.answer({ operation: 'roadmap.read', caller: owner, input: {} }),
    phone: (project = PROJECT) => phone.call('roadmap.read', { project })
  }
}
const withRoadmap = (text: string) => ({ ...ROADMAP_PROJECT, [ROADMAP]: text })
const undertakingsIn = (answer: unknown) =>
  (answer as { value: { sections: { undertakings: { title: string }[] }[] } }).value.sections.flatMap(
    (section) => section.undertakings
  )

describe('Die Roadmap', () => {
  it('nennt alle vier Abschnitte in ihrer Folge, je Vorhaben jede Angabe und den Fortschritt', async () => {
    expect(await setup(ROADMAP_PROJECT).ask()).toMatchObject({
      ok: true,
      value: {
        sections: [
          {
            horizon: 'now',
            undertakings: [
              {
                title: 'Erstes Release',
                why: 'Fremde sollen es ausprobieren.',
                doneWhen: 'Es läuft.',
                decision: { kind: 'decided', on: '2026-12-24', by: 'Luis85' },
                waitsFor: 'Die Freigabe des Besitzers.',
                release: '0.1.0',
                references: [{ kind: 'area', id: 'alpha' }],
                progress: { basis: 'release', done: 1, total: 2, discarded: 0, missing: 1, partly: false },
                problems: []
              }
            ]
          },
          {
            horizon: 'next',
            undertakings: [
              {
                title: 'Suche',
                decision: { kind: 'proposed' },
                waitsFor: null,
                release: null,
                progress: { basis: 'references', total: 3 }
              },
              { title: 'Später in der Datei' }
            ]
          },
          { horizon: 'later', undertakings: [] },
          {
            horizon: 'not',
            undertakings: [{ title: 'Editor', doneWhen: null, progress: { basis: 'none' }, problems: [] }]
          }
        ],
        unknownSections: [],
        missingSources: ['worktrees', 'merged-pull-requests', 'open-pull-requests']
      }
    })
  })

  it('ist für Fenster, Agent, fremden Client und Gerät dieselbe', async () => {
    const { ask, window, phone } = setup(ROADMAP_PROJECT)
    const first = await window()
    expect(first).toHaveProperty('value.sections.length', 4)
    for (const caller of [codex, ownAgent]) expect(await ask(caller)).toEqual(first)
    expect(await phone()).toEqual(first)
    expect(await phone('fremd')).toEqual({ reason: 'outside-scope' })
  })
})

describe('Je Fall eine eigene Antwort', () => {
  it('ohne Datei roadmap-missing', async () => {
    const { [ROADMAP]: _gone, ...rest } = ROADMAP_PROJECT
    const { ask, window, phone } = setup(rest)
    for (const answer of [await ask(), await window(), await phone()])
      expect(answer).toMatchObject({ reason: 'roadmap-missing' })
  })

  it.each([
    ['mit einem Nullbyte', 'a\0b', 'not-text'],
    ['größer als 256 KiB', 'x'.repeat(256 * 1024 + 1), 'too-large']
  ])('unlesbar (%s) roadmap-unreadable mit dem Grund der Datei', async (_case, text, reason) => {
    expect(await setup(withRoadmap(text)).ask()).toEqual({
      reason: 'roadmap-unreadable',
      detail: { file: { reason, entry: ROADMAP } }
    })
  })

  it('eine leere Datei ist eine Roadmap ohne Vorhaben', async () => {
    expect(undertakingsIn(await setup(withRoadmap('')).ask())).toEqual([])
  })

  it('ein fehlerhaftes Vorhaben nennt seine Fehler, die übrigen bleiben lesbar', async () => {
    const broken =
      '### Kaputt\n\n**Entschieden:** gestern\n\n**Release:** bald\n\n**Gehört dazu:** `epic:weg`\n\n### Suche'
    const answer = await setup(withRoadmap(ROADMAP_PROJECT[ROADMAP].replace('### Suche', broken))).ask()
    const [release, kaputt, suche] = undertakingsIn(answer)
    expect(kaputt).toMatchObject({
      title: 'Kaputt',
      why: null,
      decision: { kind: 'unreadable' },
      progress: { basis: 'release-unavailable', reason: 'invalid-version' },
      problems: [
        { kind: 'why-missing' },
        { kind: 'done-when-missing' },
        { kind: 'decision-unreadable', value: 'gestern' },
        { kind: 'epic-unknown', value: 'weg' },
        { kind: 'release-invalid', value: 'bald' }
      ]
    })
    expect(release).toMatchObject({ problems: [], progress: { basis: 'release' } })
    expect(suche).toMatchObject({ problems: [], progress: { total: 3 } })
  })

  it('ein fremder Abschnitt steht in unknownSections, seine Vorhaben zählen nicht', async () => {
    const answer = await setup(withRoadmap('## Bald\n\n### Weg\n')).ask()
    expect(answer).toMatchObject({ value: { unknownSections: ['Bald'] } })
    expect(undertakingsIn(answer)).toEqual([])
  })

  it('ohne Plandatei und mit einer kaputten sagt der Fortschritt, warum', async () => {
    const { '.scratch/releases/plan/0.1.0.md': _plan, ...rest } = ROADMAP_PROJECT
    expect(undertakingsIn(await setup(rest).ask())[0]).toMatchObject({
      progress: { basis: 'release-unavailable', reason: 'missing' }
    })
    const broken = { ...rest, '.scratch/releases/plan/0.1.0.md': 'kein Frontmatter' }
    expect(undertakingsIn(await setup(broken).ask())[0]).toMatchObject({
      progress: { basis: 'release-unavailable', reason: 'unreadable' }
    })
  })

  it('ohne lesbares Board bleiben die Vorhaben, ohne Zahlen und ohne Urteil über ihre Verweise', async () => {
    const answer = await setup({ [ROADMAP]: ROADMAP_PROJECT[ROADMAP] }).ask()
    expect(answer).toMatchObject({ value: { missingSources: expect.arrayContaining(['tickets']) } })
    for (const undertaking of undertakingsIn(answer))
      expect(undertaking).toMatchObject({ progress: { basis: 'tickets-unavailable' }, problems: [] })
  })
})

it('lässt bei vielen Vorhaben zwischendurch anderes an die Reihe', async () => {
  const many = Array.from({ length: 20 }, (_, at) => `### Nr. ${at}\n\n**Gehört dazu:** \`alle\`\n`).join('\n')
  const { ask } = setup(withRoadmap(`## Jetzt\n\n${many}`))
  // Jeder Blick auf die Uhr kommt eine Sekunde später: Nach jedem Vorhaben ist Zeit für anderes.
  let now = 0
  const clock = vi.spyOn(performance, 'now').mockImplementation(() => (now += 1_000))
  onTestFinished(() => clock.mockRestore())
  let turns = 0
  let asking = true
  const turn = () => {
    turns++
    if (asking) setImmediate(turn)
  }
  setImmediate(turn)
  expect(undertakingsIn(await ask())).toHaveLength(20)
  asking = false
  expect(turns).toBeGreaterThanOrEqual(20)
})

describe('Was fehlt oder zu ist', () => {
  it('nennt some-tickets, sobald das Board eine Datei nicht lesen kann', async () => {
    const whole = await setup(ROADMAP_PROJECT).ask()
    expect(whole).not.toMatchObject({ value: { missingSources: expect.arrayContaining(['some-tickets']) } })
    const torn = { ...ROADMAP_PROJECT, '.scratch/alpha/issues/03-kaputt.md': '# 03: Kaputt\0' }
    expect(await setup(torn).ask()).toMatchObject({
      value: { missingSources: ['some-tickets', 'worktrees', 'merged-pull-requests', 'open-pull-requests'] }
    })
  })

  it('bleibt bei credential-file, wenn die Roadmap in der Liste der Zugangsdaten steht', async () => {
    const { ask } = setup(ROADMAP_PROJECT, (entry) => (entry === ROADMAP ? { reason: 'credential-file' } : undefined))
    expect(await ask()).toEqual({ reason: 'credential-file' })
  })

  it('sagt nur dem Fenster, dass die Plandatei da ist, aber hinausführt', async () => {
    const { ask, window } = setup(ROADMAP_PROJECT, (entry) => (entry === PLAN ? { reason: 'outside' } : undefined))
    const reasonOf = (answer: unknown) => undertakingsIn(answer)[0]
    expect(reasonOf(await window())).toMatchObject({ progress: { reason: 'unreadable' } })
    expect(reasonOf(await ask())).toMatchObject({ progress: { reason: 'missing' } })
  })
})

describe('Fällt einem Gerät während des Lesens etwas weg, bekommt es nur den Grund', () => {
  it.each([
    ['die Kopplung', 'paired', 'access-revoked'],
    ['das Projekt', 'project', 'outside-scope'],
    ['die Freigabe des Projekts', 'shared', 'outside-scope'],
    ['das Fenster', 'window', 'no-window']
  ] as const)('%s', async (_name, what, reason) => {
    let read = false
    const made = setup(ROADMAP_PROJECT, (entry) => {
      // Erst bei der letzten Datei: Die Antwort ist da schon fast fertig.
      if (entry === PLAN) {
        read = true
        made.lose(what)
      }
      return undefined
    })
    expect(await made.phone()).toEqual({ reason })
    expect(read).toBe(true)
  })
})

describe('Grenzen der Arbeit', () => {
  const many = (count: number, field: string) =>
    withRoadmap(`## Jetzt\n\n${Array.from({ length: count }, (_, at) => `### Nr. ${at}\n\n${field}\n`).join('\n')}`)

  it('nimmt 200 Vorhaben an und sagt darüber too-many-undertakings, ohne das Board zu lesen', async () => {
    expect(undertakingsIn(await setup(many(200, '')).ask())).toHaveLength(200)
    const seen: string[] = []
    const over = setup(many(201, ''), (entry) => void seen.push(entry))
    expect(await over.ask()).toEqual({ reason: 'too-many-undertakings' })
    expect(seen).toEqual([ROADMAP])
  })

  it('liest und rechnet ein Release einmal, auch wenn viele Vorhaben es nennen', async () => {
    let plans = 0
    const { ask } = setup(many(30, '**Release:** 0.1.0'), (entry) => void (entry === PLAN && plans++))
    const counted = vi.spyOn(progress, 'undertakingProgress')
    onTestFinished(() => counted.mockRestore())
    const shown = undertakingsIn(await ask())
    expect(shown).toHaveLength(30)
    for (const one of shown) expect(one).toMatchObject({ progress: { basis: 'release', done: 1, total: 2 } })
    expect(plans).toBe(1)
    expect(counted).toHaveBeenCalledTimes(1)
  })

  it('hört auf, sobald niemand mehr auf die Antwort wartet', async () => {
    const stopped = new AbortController()
    const plans: string[] = []
    const fields = Array.from({ length: 9 }, (_, at) => `### Nr. ${at}\n\n**Release:** 0.${at}.0\n`).join('\n')
    const { abortable } = setup(withRoadmap(`## Jetzt\n\n${fields}`), (entry) => {
      if (entry.startsWith('.scratch/releases/plan/')) {
        plans.push(entry)
        stopped.abort()
      }
      return undefined
    })
    expect(await abortable(stopped.signal)).not.toHaveProperty('value')
    expect(plans).toHaveLength(1)
  })
})
