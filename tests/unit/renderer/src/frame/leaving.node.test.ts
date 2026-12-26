/**
 * Die Rückfrage vor dem Verlassen als reine Logik (oberflaechen-architektur/23): welche Inhalte ein Wechsel verlässt,
 * welche Ansicht wonach gefragt wird, und in welcher Folge gewirkt wird.
 */
import * as v from 'valibot'
import { describe, expect, it, vi } from 'vitest'
import { heldOf, leavingHeld } from '@src/renderer/src/frame/held-contents'
import { single } from '@src/renderer/src/frame/layout'
import { createViewLeaving, leave } from '@src/renderer/src/frame/leaving'
import type { Frame } from '@src/renderer/src/frame/main-view'
import type { LeaveDecision } from '@src/renderer/src/frame/view-contract'
import type { View } from '@src/renderer/src/frame/view-history'
import { registerViews } from '@src/renderer/src/frame/view-register'
import { draftView, fileView } from './leave-probe.testutil'

const page = (kind: string, params: object = {}) => ({ kind, ...params }) as unknown as View
const file = (path: string, pane = 'p1'): View => ({ kind: 'open', layout: single(pane, { kind: 'file', path }) })
const frame = (...views: View[]): Frame => ({
  tabs: { list: views.map((view, id) => ({ id, kind: 'loose' as const, view })), front: 0, next: views.length },
  paneCount: 0
})
const names = (held: readonly { name: string; params: object }[]) =>
  held.map(({ name, params }) => [name, ...Object.values(params)].join(' '))

function setup(...probes: { view: ReturnType<typeof draftView>['view'] }[]) {
  const fail = vi.fn()
  const state = { frame: frame(page('grid')) as Frame | undefined }
  const register = registerViews([{ id: 'probe', views: probes.map(({ view }) => view) }])
  const leaving = createViewLeaving({ register: () => register, frame: () => state.frame, fail })
  const parts = {
    hold: { asking: () => undefined, revoke: () => undefined },
    older: async (): Promise<readonly LeaveDecision[] | undefined> => [],
    current: () => true,
    act: vi.fn(),
    fail
  }
  return { state, leaving, fail, parts }
}

describe('Was ein Fenster hält und verlässt', () => {
  it('findet Seiten und Felder in jedem Tab, unter einem Overlay und hinter „◀“', () => {
    const covering: View = {
      kind: 'open',
      layout: single('p2', { kind: 'file', path: 'b.md' }),
      overlay: { under: page('board', { feature: 'x' }) },
      via: { kind: 'features' }
    } as View
    const held = heldOf(frame(file('a.md'), page('archive'), covering))
    expect(names(held)).toEqual(['file a.md', 'archive', 'file b.md', 'features', 'board x'])
    expect(held.map(({ covered }) => !!covered)).toEqual([false, false, false, true, true])
  })

  it('auch ein Feld, dessen Inhalt gerade fehlt, ist gemerkt und zählt', () => {
    const missing = { ...single('p1'), root: { ...single('p1').root, unresolved: { kind: 'file', path: 'weg.md' } } }
    expect(names(heldOf(frame({ kind: 'open', layout: missing } as View)))).toEqual(['file weg.md'])
  })

  it('verlassen ist nur, was danach in keinem Tab mehr steht, jeder Inhalt einmal', () => {
    const before = frame(file('a.md'), file('a.md', 'p2'), page('archive'), page('board', { feature: 'x' }))
    expect(names(leavingHeld(before, frame(file('a.md', 'p9'), page('board', { feature: 'y' }))))).toEqual([
      'archive',
      'board x'
    ])
    expect(names(leavingHeld(before, frame(page('archive'))))).toEqual(['file a.md', 'board x'])
  })

  it('eine Seite mit anderen Angaben ist ein anderer Inhalt, auch wenn JSON sie gleich schriebe', () => {
    const picked = (id: string) => page('probe.a', { ids: new Set([id]) })
    expect(leavingHeld(frame(picked('a')), frame(picked('a')))).toEqual([])
    expect(leavingHeld(frame(picked('a')), frame(picked('b')))).toHaveLength(1)
    // Keine Daten: Es zählt derselbe Wert, im Zweifel ist es ein anderer Inhalt.
    const [one, other] = [/a/, /b/].map((id) => page('probe.a', { id }))
    expect(leavingHeld(frame(one!), frame({ ...one! }))).toEqual([])
    expect(leavingHeld(frame(one!), frame(other!))).toHaveLength(1)
  })
})

describe('Welche Ansicht gefragt wird', () => {
  const before = frame(page('probe.a'), page('probe.b'), file('x.probe'), file('y.probe', 'p2'))

  it('mehrere Inhalte einer Ansicht ergeben eine Frage, in der Folge der Tabs', () => {
    const files = fileView('probe.files', '.probe')
    files.write({ path: 'x.probe' })
    files.write({ path: 'y.probe' })
    const { leaving } = setup(files)
    const questions = leaving.moving(before, frame(page('grid')), false)
    expect(questions).toHaveLength(1)
    expect(questions[0]!.contents.map(({ params }) => params)).toEqual([{ path: 'x.probe' }, { path: 'y.probe' }])
    expect(questions[0]!.why).toEqual({ kind: 'close' })
  })

  it('was gespeichert ist oder bleibt, fragt nicht', () => {
    const [a, b] = [draftView('probe.a'), draftView('probe.b')]
    a.write()
    const { leaving } = setup(a, b)
    expect(leaving.moving(before, frame(page('probe.a')), false)).toEqual([])
    expect(leaving.moving(before, frame(page('grid')), false).map(({ view }) => view.type)).toEqual(['probe.a'])
  })

  it('weicht die Seite im selben Tab, nennt der Anlass das Ziel mit seiner Typ-ID; geht der Tab, ist es Schließen', () => {
    const [a, b] = [draftView('probe.a'), draftView('probe.b')]
    a.write()
    const { leaving } = setup(a, b)
    const whyTo = (planned: Frame) => leaving.moving(frame(page('probe.a')), planned, false)[0]!.why
    expect(whyTo(frame(page('probe.b')))).toEqual({ kind: 'replace', next: { view: 'probe.b', params: {} } })
    expect(whyTo(frame(page('board', { feature: 'x' })))).toEqual({
      kind: 'replace',
      next: { view: 'board', params: { feature: 'x' } }
    })
    expect(whyTo(frame(file('c.md')))).toEqual({
      kind: 'replace',
      next: { view: 'file', params: { path: 'c.md' } }
    })
    expect(whyTo({ tabs: { list: [], front: 9, next: 9 }, paneCount: 0 })).toEqual({ kind: 'close' })
    expect(leaving.moving(frame(page('probe.a')), frame(file('c.md')), true)[0]!.why).toEqual({ kind: 'workspace' })
  })

  it('ohne `unsaved` gilt der Inhalt als ungespeichert; wirft es, auch', () => {
    const { unsaved: _unsaved, ...always } = draftView('probe.a').view
    const broken = draftView('probe.b')
    broken.unsaved = () => {
      throw new Error('kaputt')
    }
    const { leaving } = setup({ view: always }, broken)
    expect(leaving.moving(before, frame(page('grid')), false).map(({ view }) => view.type)).toEqual([
      'probe.a',
      'probe.b'
    ])
  })

  it('unbekannte Namen und abgelehnte Angaben fragen nicht: Sie waren nie zu sehen und müssen schließen können', () => {
    const a = draftView('probe.a', { params: v.object({ id: v.string() }) })
    a.unsaved = () => true
    const { leaving } = setup(a)
    expect(leaving.moving(frame(page('probe.a'), page('probe.fremd')), frame(page('grid')), false)).toEqual([])
    expect(leaving.moving(frame(page('probe.a', { id: '1' })), frame(page('grid')), false)).toHaveLength(1)
  })

  it('macht das Schema aus den Angaben keine Daten, steht nur der Schlüssel nicht fest: Die Ansicht antwortet wie sonst', async () => {
    const own = v.pipe(
      v.string(),
      v.transform((id) => new RegExp(id))
    )
    const a = draftView('probe.a', { params: v.object({ id: own }) })
    a.unsaved = () => false
    const { leaving, parts } = setup(a)
    const questions = () => leaving.moving(frame(page('probe.a', { id: '1' })), frame(page('grid')), false)
    expect(questions()).toEqual([])
    expect(await leave({ ...parts, questions })).toBe(true)
    a.unsaved = () => true
    a.respond = async () => 'stay'
    expect(await leave({ ...parts, questions })).toBe(false)
    expect(a.calls.map(({ contents }) => contents)).toEqual([[{ id: /1/ }]])
    a.respond = async (contents) => contents.map(a.discard)
    expect(await leave({ ...parts, questions })).toBe(true)
  })

  it('beim Fenster wird jede Ansicht mit `leave` gefragt, auch ohne Inhalt; beim Abschalten nur ihre', () => {
    const [a, b, other] = [draftView('probe.a'), draftView('probe.b'), draftView('andere.a')]
    a.write()
    other.write()
    const { leaving, state } = setup(a, b, other)
    state.frame = frame(page('grid'), page('probe.a'), page('andere.a'))
    expect(leaving.atWindow().map(({ view, contents, why }) => [view.type, contents.length, why.kind])).toEqual([
      ['probe.a', 1, 'window'],
      ['andere.a', 1, 'window'],
      ['probe.b', 0, 'window']
    ])
    expect(leaving.ofPlugin('andere').map(({ view, why }) => [view.type, why.kind])).toEqual([
      ['andere.a', 'extension-off']
    ])
  })
})

describe('Fragen, dann wirken', () => {
  /** Zwei Seiten in zwei Tabs, beide mit Entwurf; der Plan schließt beide. */
  function two() {
    const log: string[] = []
    const [a, b] = [draftView('probe.a', {}, log), draftView('probe.b', {}, log)]
    a.write()
    b.write()
    const { leaving, state, parts, fail } = setup(a, b)
    state.frame = frame(page('probe.a'), page('probe.b'))
    const questions = () => leaving.moving(state.frame!, frame(page('grid')), false)
    parts.act.mockImplementation(() => void log.push('Wechsel'))
    return { a, b, log, fail, state, run: (more = {}) => leave({ ...parts, questions, ...more }), act: parts.act }
  }

  it('erst jede Antwort, dann jedes Speichern, dann Verwerfen und Wechsel in einem Zug', async () => {
    const { a, b, log, run } = two()
    a.respond = async (contents) => (log.push('a gefragt'), contents.map(a.discard))
    b.respond = async (contents) => (log.push('b gefragt'), contents.map(b.save))
    const older = async () => (log.push('alte gefragt'), [{ finish: () => void log.push('alte:discard') }])
    expect(await run({ older })).toBe(true)
    expect(log).toEqual(['a gefragt', 'b gefragt', 'alte gefragt', 'b:save', 'a:discard', 'alte:discard', 'Wechsel'])
  })

  it('das erste „bleiben“ hält alles an: Verworfenes ist noch da, und danach fragt niemand mehr', async () => {
    const { a, b, log, run, act } = two()
    a.respond = async () => 'stay'
    const older = vi.fn(async () => [])
    expect(await run({ older })).toBe(false)
    expect([a.calls.length, b.calls.length, older.mock.calls.length]).toEqual([1, 0, 0])

    a.respond = async (contents) => contents.map(a.discard)
    b.respond = async () => 'stay'
    expect(await run()).toBe(false)
    b.respond = async (contents) => contents.map(b.save)
    expect(await run({ older: async () => undefined })).toBe(false)
    expect([a.has(), b.has(), log]).toEqual([true, true, []])
    expect(act).not.toHaveBeenCalled()
  })

  it('das erste Speichern gelingt, das zweite scheitert oder wirft: nichts wird verworfen, nichts wechselt', async () => {
    const { a, b, log, run, fail } = two()
    const older = async () => [{ finish: () => void log.push('verworfen') }]
    b.respond = async () => [{ save: async () => false }]
    expect(await run({ older })).toBe(false)
    a.write()
    const error = new Error('Platte voll')
    b.respond = async () => [{ save: () => Promise.reject(error) }]
    expect(await run({ older })).toBe(false)
    expect(fail).toHaveBeenCalledWith(error, true, b.view)
    expect(log).toEqual(['a:save', 'a:save'])
    expect(b.has()).toBe(true)
  })

  it('wirft `leave` oder lehnt es ab, bleibt alles offen und wird gemeldet', async () => {
    const { a, b, run, fail, act } = two()
    const error = new Error('kaputt')
    a.respond = () => {
      throw error
    }
    expect(await run()).toBe(false)
    a.respond = () => Promise.reject(error)
    expect(await run()).toBe(false)
    expect(fail.mock.calls).toEqual([
      [error, true, a.view],
      [error, true, a.view]
    ])
    expect(act).not.toHaveBeenCalled()
    expect(b.calls).toEqual([])
  })

  it('wirft `unsaved`, wird trotzdem gefragt: Speichern reicht dann nicht, Verwerfen schon', async () => {
    const { a, run, fail, act } = two()
    a.unsaved = () => {
      throw new Error('kaputt')
    }
    expect(await run()).toBe(false)
    expect(a.calls).toHaveLength(1)
    expect(fail.mock.calls.map(([, stays]) => stays)).toEqual([false, true])
    expect(act).not.toHaveBeenCalled()
    a.respond = async (contents) => contents.map(a.discard)
    expect(await run()).toBe(true)
  })

  it('werfen `unsaved` und `leave`, bleibt das Feld', async () => {
    const { a, run, act } = two()
    a.unsaved = () => {
      throw new Error('kaputt')
    }
    a.respond = () => Promise.reject(new Error('auch kaputt'))
    expect(await run()).toBe(false)
    expect(act).not.toHaveBeenCalled()
  })

  it.each([
    ['weniger', []],
    ['mehr', [{}, {}]]
  ])('%s Entscheidungen als Inhalte halten alles an', async (_what, decisions) => {
    const { a, run, fail, act } = two()
    a.respond = async () => decisions
    expect(await run()).toBe(false)
    expect(fail).toHaveBeenCalledWith(new TypeError('view-leave-count'), true, a.view)
    expect(act).not.toHaveBeenCalled()
  })

  it('beim Fenster dürfen weitere folgen, für Entwürfe ohne offenen Inhalt', async () => {
    const { a, b, leaving, state, parts } = (() => {
      const [one, two] = [draftView('probe.a'), draftView('probe.b')]
      return { a: one, b: two, ...setup(one, two) }
    })()
    state.frame = frame(page('grid'))
    a.respond = async () => [
      { drafts: [{ path: 'a.md', revision: '1' }] },
      { drafts: [{ path: 'b.md', revision: '2' }] }
    ]
    b.respond = async () => []
    expect(await leave({ ...parts, questions: leaving.atWindow })).toBe(true)
    expect(parts.act.mock.calls[0]![0]).toHaveLength(2)
  })

  it('eine leere Entscheidung heißt gesichert: Ist der Inhalt es nicht, bleibt alles offen', async () => {
    const { a, run, act } = two()
    a.respond = async () => [{}]
    expect(await run()).toBe(false)
    a.respond = async () => (a.save({}).save!(), [{}])
    expect(await run()).toBe(true)
    expect(act).toHaveBeenCalledOnce()
  })

  it('ein leeres `drafts` und `drafts` ohne Fenster verwerfen nichts: Der Inhalt bleibt offen', async () => {
    const { a, run, act } = two()
    a.respond = async () => [{ drafts: [] }]
    expect(await run()).toBe(false)
    a.respond = async () => [{ drafts: [{ path: 'a.md', revision: '1' }] }]
    expect(await run()).toBe(false)
    expect([a.has(), act.mock.calls.length]).toEqual([true, 0])
  })

  it('beim Fenster verwirft nur ein genannter Entwurf', async () => {
    const a = draftView('probe.a')
    const { state, leaving, parts } = setup(a)
    state.frame = frame(page('probe.a'))
    a.write()
    a.respond = async () => [{ drafts: [] }]
    expect(await leave({ ...parts, questions: leaving.atWindow })).toBe(false)
    a.respond = async () => [{ drafts: [{ path: 'a.md', revision: '1' }] }]
    expect(await leave({ ...parts, questions: leaving.atWindow })).toBe(true)
  })

  it('wer sichert und danach aufräumt, verwirft nicht: Eine neue Eingabe hält alles an, vor dem Aufräumen', async () => {
    const { a, b, log, run, act } = two()
    a.respond = async (contents) => contents.map((params) => ({ ...a.save(params), ...a.discard(params) }))
    b.respond = async (contents) =>
      contents.map((params) => ({ save: async () => (a.write(), (await b.save(params).save!()) as boolean) }))
    expect(await run()).toBe(false)
    expect([a.has(), log.includes('a:discard'), act.mock.calls.length]).toEqual([true, false, 0])
  })

  it('eine Eingabe, während eine andere Ansicht sichert, hält alles an', async () => {
    const { a, b, run, act } = two()
    b.respond = async (contents) =>
      contents.map((params) => ({ save: async () => (a.write(), (await b.save(params).save!()) as boolean) }))
    expect(await run()).toBe(false)
    expect(a.has()).toBe(true)
    expect(act).not.toHaveBeenCalled()
  })

  it('gilt der Weg vor dem Wirken nicht mehr, wird nichts gespeichert und nichts verworfen', async () => {
    const { a, log, run } = two()
    let current = true
    const older = async () => ((current = false), [])
    a.respond = async (contents) => contents.map(a.discard)
    expect(await run({ older, current: () => current })).toBe(false)
    expect(log).toEqual([])
  })

  it('wirft ein `finish`, laufen die übrigen und der Wechsel weiter: Der Nutzer hat entschieden', async () => {
    const { a, b, log, run, fail } = two()
    a.respond = async () => [
      {
        finish: () => {
          throw new Error('kaputt')
        }
      }
    ]
    b.respond = async (contents) => contents.map(b.discard)
    expect(await run()).toBe(true)
    expect(log).toEqual(['b:discard', 'Wechsel'])
    expect(fail.mock.calls[0]![1]).toBe(false)
  })

  it('`unsaved` ohne `leave` bleibt offen und wird gemeldet; niemand könnte fragen', async () => {
    const { leave: _leave, ...silent } = draftView('probe.a').view
    const { leaving, fail, parts } = setup({ view: { ...silent, unsaved: () => true } })
    const questions = () => leaving.moving(frame(page('probe.a')), frame(page('grid')), false)
    expect(await leave({ ...parts, questions })).toBe(false)
    expect(fail.mock.calls[0]![0]).toEqual(new TypeError('view-unsaved-without-leave'))
  })

  it('wirft `takes`, bleibt der Inhalt ohne Frage offen: Die Ansicht dazu steht nicht fest', async () => {
    const files = fileView('probe.files', '.probe')
    const view = {
      ...files.view,
      takes: () => {
        throw new Error('kaputt')
      }
    }
    const { leaving, fail, parts } = setup({ view })
    const questions = () => leaving.moving(frame(file('x.probe')), frame(page('grid')), false)
    expect(await leave({ ...parts, questions })).toBe(false)
    expect(files.calls).toEqual([])
    expect(fail).toHaveBeenCalledWith(new Error('kaputt'), true, view)
  })
})

describe('Ein Ablauf nach dem anderen', () => {
  it('wer wartet, erfährt einmal von der stehenden Rückfrage, auch einer, die schon steht; danach von keiner', async () => {
    const { leaving } = setup()
    const [early, late, never] = [vi.fn(), vi.fn(), vi.fn()]
    let release = (): void => undefined
    let asking = (): void => undefined
    const first = leaving.queued((ask) => ((asking = ask), new Promise<void>((resolve) => (release = resolve))))
    const second = leaving.queued(async () => undefined, early)
    await Promise.resolve()
    expect(early).not.toHaveBeenCalled()
    asking()
    asking()
    const third = leaving.queued(async () => undefined, late)
    expect([early.mock.calls.length, late.mock.calls.length]).toEqual([1, 1])
    release()
    await Promise.all([first, second, third])
    const last = leaving.queued(async () => undefined, never)
    asking()
    await last
    expect(never).not.toHaveBeenCalled()
  })

  it('der zweite beginnt erst, wenn der erste fertig ist, auch wenn der wirft', async () => {
    const { leaving } = setup()
    const log: string[] = []
    let release = (): void => undefined
    const first = leaving.queued(async () => {
      log.push('eins')
      await new Promise<void>((resolve) => (release = resolve))
      throw new Error('kaputt')
    })
    const second = leaving.queued(async () => void log.push('zwei'))
    await Promise.resolve()
    expect(log).toEqual(['eins'])
    release()
    await expect(first).rejects.toThrow('kaputt')
    await second
    expect(log).toEqual(['eins', 'zwei'])
  })
})
