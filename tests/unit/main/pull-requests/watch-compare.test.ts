/** Der Vergleich zweier Stände der Pull Requests (workflows/71): was gemeldet wird, und was nicht. */
import { describe, expect, it } from 'vitest'
import { comparePulls, readWatchedState } from '@src/main/pull-requests/watch-compare'
import type { WatchedPull } from '@src/main/ports/pull-request-watch'
import { commitOf, labels, pull, pullsRead } from '@tests/fakes/watched-pulls'

function compare(before: WatchedPull[], after: WatchedPull[]) {
  const first = comparePulls(undefined, pullsRead(before).value, 1)
  // Über die Ablage, wie in der App.
  const stored = readWatchedState(JSON.parse(JSON.stringify(first.state)))
  const second = comparePulls(stored, pullsRead(after).value, 2)
  const again = comparePulls(second.state, pullsRead(after).value, 3)
  return { first, second, again, kinds: second.changes.map(({ kind }) => kind) }
}

describe('Vergleich der Pull Requests', () => {
  it('meldet beim ersten Lesen nichts und merkt sich den Stand', () => {
    const { first } = compare([pull(3, { labels: labels('ready-for-dev'), checks: 'passed', draft: false })], [])
    expect(first.changes).toEqual([])
    expect(first.state).toMatchObject({ at: 1, highest: 3, pulls: { 3: { labels: ['ready-for-dev'] } } })
  })

  it.each<[string, Partial<WatchedPull>, Partial<WatchedPull>, object[]]>([
    ['ein neues Label', {}, { labels: labels('a') }, [{ kind: 'label-added', label: 'a' }]],
    [
      'ein entferntes Label',
      { labels: labels('a', 'b') },
      { labels: labels('B') },
      [{ kind: 'label-removed', label: 'a' }]
    ],
    ['das Ende des Entwurfs', {}, { draft: false }, [{ kind: 'ready-for-review' }]],
    ['zurück zum Entwurf', { draft: false }, {}, [{ kind: 'converted-to-draft' }]],
    ['die erste rote Prüfung', { checks: 'running' }, { checks: 'running', failing: true }, [{ kind: 'check-failed' }]],
    [
      'eine rote Prüfung auf einem neuen Kopf',
      { checks: 'failed', failing: true },
      { checks: 'running', failing: true, commit: commitOf('b') },
      [{ kind: 'commit-pushed' }, { kind: 'check-failed' }]
    ],
    [
      'nach der ersten roten Prüfung nur das Ergebnis',
      { checks: 'running', failing: true },
      { checks: 'failed', failing: true },
      [{ kind: 'checks-finished', result: 'failed' }]
    ],
    [
      'eine wiederholte Prüfung neben einer roten nicht',
      { checks: 'failed', failing: true },
      { checks: 'running', failing: true },
      []
    ],
    [
      'bestandene Prüfungen',
      { checks: 'running' },
      { checks: 'passed' },
      [{ kind: 'checks-finished', result: 'passed' }]
    ],
    ['gescheiterte Prüfungen', {}, { checks: 'failed' }, [{ kind: 'checks-finished', result: 'failed' }]],
    ['einen neuen Commit', {}, { commit: commitOf('b') }, [{ kind: 'commit-pushed', pull: { commit: commitOf('b') } }]],
    ['laufende Prüfungen nicht', { checks: 'passed' }, { checks: 'running' }, []],
    [
      'dasselbe Ergebnis auf einem neuen Kopf',
      { checks: 'passed' },
      { checks: 'passed', commit: commitOf('b') },
      [{ kind: 'commit-pushed' }, { kind: 'checks-finished', result: 'passed' }]
    ],
    [
      'eine Freigabe',
      { reviews: [{ id: 'r1', verdict: 'changes', commit: null }] },
      {
        reviews: [
          { id: 'r1', verdict: 'changes', commit: null },
          { id: 'r2', verdict: 'approved', commit: null }
        ]
      },
      [{ kind: 'review-submitted', verdict: 'approved' }]
    ],
    ['eine verworfene Review nicht', {}, { reviews: [{ id: 'r1', verdict: null, commit: null }] }, []],
    ['den Merge', {}, { open: false, merged: true }, [{ kind: 'merged' }]],
    ['das Schließen ohne Merge', {}, { open: false }, [{ kind: 'closed' }]],
    ['nach dem Schließen keinen Commit', {}, { open: false, commit: commitOf('b') }, [{ kind: 'closed' }]],
    ['beim Schließen keinen Entwurf', { draft: false }, { open: false }, [{ kind: 'closed' }]]
  ])('meldet %s, und beim nächsten Lesen nichts mehr', (_name, before, after, changes) => {
    const { second, again } = compare([pull(3, before)], [pull(3, after)])
    expect(second.changes).toMatchObject(changes)
    expect(second.changes).toHaveLength(changes.length)
    expect(again.changes).toEqual([])
  })

  describe('mit den Zeiten der Labels', () => {
    /** Das Label steht (oder nicht), zuletzt gesetzt um `time`. */
    const labeled = (time?: number, on = true) =>
      pull(3, { labels: on ? labels('a') : [], labeledAt: new Map(time === undefined ? [] : [['a', time]]) })
    /** Wie viele gesetzte Labels jedes Lesen nach dem ersten meldet, der Reihe nach und über die Ablage. */
    function reads(...pulls: WatchedPull[]) {
      let state: ReturnType<typeof readWatchedState>
      return pulls.map((now, index) => {
        const result = comparePulls(state, pullsRead([now]).value, index)
        state = readWatchedState(JSON.parse(JSON.stringify(result.state)))
        return result.changes.filter(({ kind }) => kind === 'label-added').length
      })
    }

    const renamed = (time: number) => pull(3, { labels: labels('A'), labeledAt: new Map([['A', time]]) })
    it.each<[string, WatchedPull[], number[]]>([
      ['hält eine andere Schreibweise für dasselbe Label', [labeled(1), renamed(1), renamed(2)], [0, 0, 1]],
      ['meldet ein entferntes und neu gesetztes Label einmal', [labeled(1), labeled(2), labeled(2)], [0, 1, 0]],
      ['meldet jedes weitere Setzen', [labeled(1), labeled(2), labeled(3)], [0, 1, 1]],
      [
        'bleibt still, wenn die Zeit fehlt oder zurückspringt',
        [labeled(2), labeled(), labeled(1), labeled(2)],
        [0, 0, 0, 0]
      ],
      ['bleibt still, wenn die Zeit erst später bekannt wird', [labeled(), labeled(5), labeled(5)], [0, 0, 0]],
      [
        'meldet nicht doppelt, wenn die Zeit hinter dem Label herkommt',
        [labeled(1, false), labeled(1), labeled(2)],
        [0, 1, 0]
      ],
      [
        'meldet nicht doppelt, wenn die Zeit dem Label vorausgeht',
        [labeled(1), labeled(2, false), labeled(2)],
        [0, 0, 1]
      ],
      ['bleibt still bei einer unlesbaren Zeit', [labeled(NaN), labeled(5), labeled(NaN), labeled(5)], [0, 0, 0, 0]]
    ])('%s', (_name, pulls, changes) => {
      expect(reads(...pulls)).toEqual(changes)
    })

    it('meldet beim ersten Vergleich mit einem Stand ohne Zeiten nichts', () => {
      const { state } = comparePulls(undefined, pullsRead([labeled(1)]).value, 1)
      const { labeledAt: _, ...old } = state.pulls[3] as object & { labeledAt?: unknown }
      const stored = readWatchedState({ ...state, pulls: { 3: old } })
      expect(stored?.pulls[3]).toMatchObject({ labels: ['a'] })
      expect(comparePulls(stored, pullsRead([labeled(9)]).value, 2).changes).toEqual([])
    })
  })

  it('meldet einen neuen Pull Request ohne Entwurf als offen und bereit, mit Label und Merge der Reihe nach', () => {
    expect(compare([pull(1)], [pull(1), pull(2)]).kinds).toEqual(['opened'])
    expect(compare([pull(1)], [pull(1), pull(2, { draft: false })]).kinds).toEqual(['opened', 'ready-for-review'])
    const whole = pull(2, { draft: false, open: false, merged: true, labels: labels('a'), checks: 'passed' })
    expect(compare([pull(1)], [pull(1), whole]).kinds).toEqual([
      'opened',
      'ready-for-review',
      'label-added',
      'checks-finished',
      'merged'
    ])
  })

  it('nennt nur Nummer, Branch, Ziel und Kopf', () => {
    const { second } = compare([pull(1)], [pull(1), pull(2)])
    expect(second.changes).toEqual([
      { kind: 'opened', pull: { number: '2', branch: 'feature/2', base: 'main', commit: 'a'.repeat(40) } }
    ])
  })

  it('meldet einen Pull Request aus einem Fork nie, weder neu noch geändert', () => {
    const fork = pull(2, { fork: true, draft: false, labels: labels('ready-for-dev'), checks: 'passed' })
    const { second } = compare([pull(1)], [pull(1), fork])
    expect(second.changes).toEqual([])
    expect(second.state.highest).toBe(2)
    expect(Object.keys(second.state.pulls)).toEqual(['1'])
    expect(compare([fork], [{ ...fork, open: false, merged: true }]).kinds).toEqual([])
  })

  it('hält einen wieder geöffneten älteren Pull Request nicht für neu', () => {
    const { second, again } = compare([pull(5)], [pull(3, { labels: labels('a') }), pull(5)])
    expect(second.changes).toEqual([])
    expect(again.changes).toEqual([])
  })

  it('zählt einen unlesbaren Stand als keinen, eine unlesbare Zeile nicht als neuen Pull Request', () => {
    expect(readWatchedState({ repository: 7 })).toBeUndefined()
    expect(readWatchedState(undefined)).toBeUndefined()
    const { state } = comparePulls(undefined, pullsRead([pull(1), pull(2)]).value, 1)
    const broken = readWatchedState({ ...state, pulls: { ...state.pulls, 1: { branch: 4 } } })
    const next = comparePulls(broken, pullsRead([pull(1, { labels: labels('a') }), pull(2)]).value, 2)
    expect(next.changes).toEqual([])
    expect(next.state.pulls['1']).toMatchObject({ labels: ['a'] })
  })

  describe('mit Kommentaren, Bitten um ein Review und Konflikten (remote-control/236)', () => {
    const note = (id: string, at: number, writer = true) => ({ id, at, writer })
    /** Was jedes Lesen nach dem ersten meldet, der Reihe nach und über die Ablage. */
    function reads(...pulls: WatchedPull[][]) {
      let state: ReturnType<typeof readWatchedState>
      return pulls.map((now, index) => {
        const result = comparePulls(state, pullsRead(now).value, index)
        state = readWatchedState(JSON.parse(JSON.stringify(result.state)))
        return result.changes.map(({ pull: _, ...change }) => change)
      })
    }
    const conflict = (value: boolean | null) => [pull(3, { conflict: value })]
    const arisen = { kind: 'conflict-changed', conflict: 'arisen' }

    it('meldet jeden neuen Kommentar einmal, mit Schreibrecht oder ohne', () => {
      const comments = [note('a', 1)]
      const more = [...comments, note('b', 2), note('c', 2, false)]
      expect(reads([pull(3, { comments })], [pull(3, { comments: more })], [pull(3, { comments: more })])).toEqual([
        [],
        [
          { kind: 'comment-added', author: 'writer' },
          { kind: 'comment-added', author: 'outsider' }
        ],
        []
      ])
    })

    it('hält einen alten, der nach dem Löschen eines jüngeren nachrückt, nicht für neu', () => {
      const first = [note('b', 2), note('c', 3)]
      expect(reads([pull(3, { comments: first })], [pull(3, { comments: [note('a', 1), note('b', 2)] })])[1]).toEqual(
        []
      )
    })

    it('meldet mehrere Bitten um ein Review in einem Lesen als eine', () => {
      const reviewRequests = [note('a', 1), note('b', 1)]
      const asked = [pull(3, { reviewRequests })]
      expect(reads([pull(3)], asked, asked)).toEqual([[], [{ kind: 'review-requested' }], []])
    })

    it('meldet einen Konflikt beim Entstehen und beim Lösen, „unbekannt“ dazwischen nie', () => {
      expect(reads(...[false, null, true, null, true, false, null].map((value) => conflict(value)))).toEqual([
        [],
        [],
        [arisen],
        [],
        [],
        [{ kind: 'conflict-changed', conflict: 'resolved' }],
        []
      ])
      expect(reads(conflict(null), conflict(true))).toEqual([[], []])
    })

    it('meldet an einem neuen Pull Request, was er schon mitbringt, auch wenn der Konflikt erst später feststeht', () => {
      const made = (value: boolean | null) => [pull(1), pull(3, { conflict: value, comments: [note('a', 1)] })]
      expect(reads([pull(1)], made(null), made(true))).toEqual([
        [],
        [{ kind: 'opened' }, { kind: 'comment-added', author: 'writer' }],
        [arisen]
      ])
    })

    it('meldet beim ersten Vergleich mit einem Stand von früher nichts', () => {
      const { state } = comparePulls(undefined, pullsRead([pull(3)]).value, 1)
      const { comments: _c, reviewRequests: _r, conflict: _x, ...old } = state.pulls[3]!
      const stored = readWatchedState(JSON.parse(JSON.stringify({ ...state, pulls: { 3: old } })))
      const now = pull(3, { comments: [note('a', 1)], reviewRequests: [note('b', 1)], conflict: true })
      expect(comparePulls(stored, pullsRead([now]).value, 2).changes).toEqual([])
    })
  })

  it('meldet beim ersten Vergleich mit einem Stand von früher keine rote Prüfung', () => {
    const red = pullsRead([pull(3, { checks: 'running', failing: true })]).value
    const { state } = comparePulls(undefined, red, 1)
    const { failing: _, ...old } = state.pulls[3]!
    const stored = readWatchedState(JSON.parse(JSON.stringify({ ...state, pulls: { 3: old } })))
    expect(stored?.pulls[3]).toMatchObject({ checks: 'running' })
    expect(comparePulls(stored, red, 2).changes).toEqual([])
  })

  it('beginnt bei einem anderen Repository neu', () => {
    const { state } = comparePulls(undefined, pullsRead([pull(1)]).value, 1)
    const other = { ...pullsRead([pull(9)]).value, repository: 'org/anders' }
    expect(comparePulls(state, other, 2)).toMatchObject({ changes: [], state: { highest: 9 } })
  })
})
