// Code im Schnitt, den kein Paket nennt, heißt „nicht geprüft“, gleich wie die Pakete stehen; und ein Merge, der nur Geprüftes
// hereinholt, bringt nichts Neues (FACTORY-58, FACTORY-70). Wie factory-schnitt.platform.test.ts nur unter POSIX.
import { describe, expect, it } from 'vitest'
import { CODE, cutWith, free, GREEN, greenOn, lead, look, RELEASED, three } from './factory-schnitt.testutil.ts'

const kasse = { id: 'kasse-06', started: true }
const OPEN = 'Code ohne Paket'

/** Ein Stand, in den Branches gemergt werden; `judge` prüft ihn mit genau diesen Paketen. */
function merging() {
  const { at, commit: first } = cutWith(GREEN)
  const merge = (from: string, message: string, more: Record<string, string> = {}, how: string[] = []) => {
    at.git('-c', 'user.name=t', '-c', 'user.email=t@t', 'merge', '-q', '--no-ff', ...how, '-m', message, from)
    for (const [file, text] of Object.entries(more)) at.write(file, text)
    at.git('add', '-A')
    at.git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--amend', '--no-edit')
    return at.git('rev-parse', 'HEAD')
  }
  /** Ein Branch ab dem ersten Commit mit je einem Commit pro Betreff; danach wieder auf dem Stand. */
  const branch = (name: string, ...messages: string[]) => {
    at.git('switch', '-q', '-c', name, first)
    const made = messages.map((message, nth) => at.commit(CODE(`${name}-${nth}`), message))
    at.git('switch', '-q', 'pr-12/stand')
    return made
  }
  const judge = (...packages: object[]) => {
    const cut = at.git('rev-parse', 'pr-12/stand')
    greenOn(at, cut)
    lead(at, { packages: [{ id: 'erstes', commit: first, review: free(first) }, ...packages] })
    const seen = look(at, cut, ['--laufdateien'])
    at.git('branch', '-D', 'factory/kasse/art-director')
    return { ...seen, open: seen.of(OPEN)[0]?.text }
  }
  return { at, first, merge, branch, judge }
}

describe.skipIf(process.platform === 'win32')('Code ohne Paket', { timeout: 120_000 }, () => {
  it.each([
    'Bon neu gerechnet',
    'Bon neu (#12)',
    'kasse/77: Rabatt',
    "Merge branch 'bon-neu' into stand",
    "Merge remote-tracking branch 'fork/bon-neu'",
    "Merge branch 'pr-12/kasse-77'",
    'fix(kasse/05): Bon',
    'Skill factory, neuer Text und Werkzeug, in stand-m2 gemergt'
  ])('heißt „nicht geprüft“, bis ihn ein Paket als Merge nennt, gleich wie die Pakete stehen: %s', (message) => {
    const { first, cut, loose, judge } = three(message)
    const ways: Record<string, object> = {
      fertig: { commit: first, review: free(first) },
      'nur ein Teil': { ...kasse, cutReview: free(first) },
      'nicht begonnen': { cutNote: 'außerhalb' },
      'Urteil über den Commit': { ...kasse, cutReview: free(cut) },
      'nur genannt': { commit: first, review: free(first), namedOnly: [cut] }
    }
    for (const [way, pack] of Object.entries(ways)) {
      const { result, of } = loose(pack)
      expect([result, of(OPEN)[0]], way).toEqual([
        'unvollständig',
        expect.objectContaining({
          state: 'nicht geprüft',
          text: expect.stringMatching(
            new RegExp(
              `^kein Paket nennt ${cut.slice(0, 10)} „.*“\\. Trag .* unter merges am Ticket ein, nicht als commit .*schnitt-m<nummer>.*kein „darin“`
            )
          )
        })
      ])
      const entered = judge(pack)
      expect([entered.result, entered.of(OPEN)], way).toEqual(['bestanden', []])
    }
  })

  it('zählt nicht, wenn er höchstens Dokumente und Tests ändert', () => {
    const { first, loose } = three('Bon', { 'tests/bon.test.ts': '// Bon\n', 'docs/bon.md': '# Bon\n' })
    expect(loose({ commit: first, review: free(first) }).result).toBe('bestanden')
  })

  it('zählt nicht, wenn er höchstens Akten von Pull Requests ändert', () => {
    const { first, loose } = three('Akte', { '.minimap/pull-requests/pr-01.md': '# Bon\n' })
    expect(loose({ commit: first, review: free(first) }).result).toBe('bestanden')
  })

  it.each([
    '.claude/skills/bon/SKILL.md',
    '.agents/skills/bon/SKILL.md',
    '.minimap/templates/bon.md',
    '.minimap/agents/bon.md',
    'src/bon/hinweise.md'
  ])('zählt auch als Markdown, wenn es ausgeliefert wird: %s', (file) => {
    const { first, loose } = three('Bon neu', { [file]: '# Bon\n' })
    expect(loose({ commit: first, review: free(first) }).of(OPEN)).toHaveLength(1)
  })

  it.each<[string, (cut: string) => object]>([
    ['cutReview', (cut) => ({ cutReview: free(cut) })],
    ['review', (cut) => ({ review: free(cut) })],
    ['release', (cut) => ({ release: { commit: cut, ...RELEASED } })],
    ['delivered', (cut) => ({ delivered: cut })]
  ])('gehört nicht schon einem Paket, weil dessen %s den Commit nennt', (_, entered) => {
    const { first, cut, loose } = three('Bon neu gerechnet (#12)')
    const seen = loose({ commit: first, review: free(first), ...entered(cut) })
    expect(seen.of(OPEN)[0]?.text).toContain(cut.slice(0, 10))
  })

  it('gehört dem Paket, dessen Ticket er laut Betreff bringt, aber nicht mit einem fremden daneben', () => {
    const open = (message: string) =>
      three(message)
        .loose({ tickets: ['kasse/05'] })
        .of(OPEN).length
    expect(['kasse/05: Bon', 'kasse/05 und kasse/77 gemergt'].map(open)).toEqual([0, 1])
  })

  it.each([
    'kasse/05 (Bon) und kasse/77 (Rabatt) in stand gemergt',
    'kasse/05 (Bon) und 77 (Rabatt) in stand gemergt',
    'kasse/05 (Bon (neu)), kasse/77 gemergt',
    'pr-12/kasse-05 und pr-12/kasse-77 in stand gemergt',
    "Merge branches 'pr-12/kasse-05' and 'pr-12/kasse-77' into stand",
    "Merge branches 'pr-12/kasse-05' and 'pr-12/bon-neu'"
  ])('gehört dem Paket nicht, wenn der Betreff daneben ein fremdes Ticket bringt: %s', (message) => {
    const { cut, loose } = three(message)
    expect(loose({ tickets: ['kasse/05'] }).of(OPEN)[0]?.text).toContain(`${cut.slice(0, 10)} „${message}“`)
    const own = loose({ tickets: ['kasse/05', { id: 'kasse/77', merges: [cut] }] })
    expect(own.of(OPEN)).toEqual([])
  })

  it.each([
    'kasse/05 (Bon) und kasse/06 (Storno) in stand gemergt',
    "Merge branches 'pr-12/kasse-05' and 'pr-12/kasse-06-storno'",
    'kasse/05 (Bon, siehe kasse/77) in kasse/78 gemergt',
    'kasse/05 (Bon) und REL-147 in stand gemergt',
    'kasse/05 (Bon), 12 Tests dazu',
    "Merge branch 'pr-12/kasse-05-2'"
  ])('gehört dem Paket, wenn der Betreff daneben kein fremdes Ticket bringt: %s', (message) => {
    expect(
      three(message)
        .loose({ tickets: ['kasse/05', 'kasse/06'] })
        .of(OPEN)
    ).toEqual([])
  })

  describe('Tragen zwei Tickets dieselbe Nummer', () => {
    const BOTH = {
      ...CODE('rabatt'),
      '.scratch/kasse/issues/05-bon.md': '# Bon\n',
      '.scratch/kasse/issues/05-rabatt.md': '# Rabatt\n'
    }

    it.each([
      'kasse/05 in stand gemergt',
      'kasse/05: Rabatt',
      "Merge branch 'pr-12/kasse-05' into stand",
      'kasse/05-bon und kasse/05-rabatt gemergt'
    ])('gehört er keinem Paket, auch mit „frei“ für die Spitze: %s', (message) => {
      const { at, commit: first } = cutWith(GREEN)
      const unclear = at.commit(BOTH, message)
      const tip = at.commit(CODE('drei'), 'Danach')
      greenOn(at, tip)
      const own = { id: 'bon', tickets: [{ id: 'kasse/05-bon', merges: [first] }] }
      const ways: Record<string, object[]> = {
        'cutReview neben dem alten „frei“': [{ ...own, commit: first, review: free(first), cutReview: free(tip) }],
        'cutReview ohne letzten Merge': [{ ...own, cutReview: free(tip) }],
        'letzter Merge ist die Spitze': [{ ...own, commit: tip, review: free(tip) }],
        'Ticket ohne Namen': [{ id: 'bon', tickets: ['kasse/05'], commit: tip, review: free(tip) }]
      }
      const rest = { id: 'rest', commit: tip, review: free(tip) }
      for (const [way, packages] of Object.entries(ways)) {
        lead(at, { packages: [...packages, rest] })
        const { result, of } = look(at, tip, ['--laufdateien'])
        at.git('branch', '-D', 'factory/kasse/art-director')
        expect([result, of(OPEN)[0]?.text], way).toEqual([
          'unvollständig',
          expect.stringContaining(`kein Paket nennt ${unclear.slice(0, 10)} „${message}“. `)
        ])
      }
    })
  })

  it('unterscheidet Tickets mit derselben Nummer', () => {
    const { loose } = three('kasse/05-rabatt: Rabatt', {
      ...CODE('rabatt'),
      '.scratch/kasse/issues/05-bon.md': '# Bon\n',
      '.scratch/kasse/issues/05-rabatt.md': '# Rabatt\n'
    })
    expect(loose({ tickets: ['kasse/05-bon'] }).of(OPEN)).toHaveLength(1)
    expect(loose({ tickets: ['kasse/05-rabatt'] }).of(OPEN)).toEqual([])
  })

  it('steht einmal da, als Merge, und nicht mit jedem Commit seines Branches', () => {
    const { branch, merge, judge } = merging()
    const [inner = ''] = branch('bon-neu', 'Bon neu (#12)')
    const cut = merge('bon-neu', 'bon-neu gemergt')
    expect(judge().open).toContain(`kein Paket nennt ${cut.slice(0, 10)} „bon-neu gemergt“. `)
    expect(judge().open).not.toContain(inner.slice(0, 10))
    expect(judge({ id: 'bon', commit: cut, review: free(cut) }).result).toBe('bestanden')
  })

  describe('Ein „frei“ für einen ganzen Schnitt', () => {
    it.each(['schnitt-m1', 'schnitt-m2-rahmen'])('deckt alles bis zu seinem Commit: %s', (id) => {
      const { first, cut, loose } = three()
      const whole = (pack: object) => loose({ id, started: true, ...pack })
      expect(whole({ commit: cut, review: free(cut) }).result).toBe('bestanden')
      expect(whole({ cutReview: free(cut) }).result).toBe('bestanden')
      for (const pack of [
        { cutReview: free(first) },
        { cutReview: free(cut.slice(0, 9)) },
        { cutReview: free(cut), review: { verdict: 'hält', commit: first } },
        { cutReview: free(cut), tickets: ['kasse/05'] }
      ])
        expect(whole(pack).of(OPEN), JSON.stringify(pack)).toHaveLength(1)
    })

    it.each(['schnitt', 'schnitt-werkzeug', 'factory-schnitt-m1', 'schnitt-m'])(
      'ist es nicht, wenn das Paket nur ähnlich heißt: %s',
      (id) => {
        const { cut, loose } = three()
        expect(loose({ id, review: free(cut) }).of(OPEN)).toHaveLength(1)
      }
    )

    it('zählt nicht, wenn Git seinen Commit nicht kennt', () => {
      const { first, loose } = three()
      const seen = loose({ id: 'schnitt-m2', commit: first, review: free('0'.repeat(40)) })
      expect(seen.of('Paket schnitt-m2')[0]?.state ?? seen.pack?.state).not.toBe('bestanden')
      expect(seen.of(OPEN)).toHaveLength(1)
    })

    it('zählt nicht, wenn sein Commit nicht im Schnitt steckt', () => {
      const { cut, later, loose } = three()
      expect(loose({ id: 'schnitt-m2', commit: later, review: free(later) }).of(OPEN)[0]?.text).toContain(
        cut.slice(0, 10)
      )
    })
  })

  describe('Ein Merge, der nur Geprüftes hereinholt', () => {
    it('braucht keinen Eintrag und macht das geprüfte Paket nicht ungeprüft', () => {
      const { branch, merge, judge } = merging()
      const [, free2 = ''] = branch('bon', 'kasse/05: Bon', 'Bon runden')
      const bon = { id: 'bon', commit: free2, review: free(free2), tickets: ['kasse/05'] }
      const cut = merge('bon', 'kasse/05 gemergt')
      expect(judge(bon)).toMatchObject({ result: 'bestanden', open: undefined })
      // Auch nicht, wenn ihn der Merge zusätzlich einträgt oder er das Paket nur lose nennt.
      const tickets = [{ id: 'kasse/05', merges: [cut] }]
      expect(judge({ ...bon, tickets }).of('Paket bon')[0]?.state).toBe('bestanden')
      const loose = merging()
      const [only = ''] = loose.branch('bon', 'Bon')
      loose.merge('bon', 'Bon (kasse/05), geprüft, gemergt')
      expect(loose.judge({ ...bon, commit: only, review: free(only) }).result).toBe('bestanden')
    })

    it('hält weiter auf, wenn er eigenen Code bringt', () => {
      const { branch, merge, judge } = merging()
      const [only = ''] = branch('bon', 'Bon')
      const cut = merge('bon', 'kasse/05 gemergt', CODE('eigen'))
      const seen = judge({ id: 'bon', commit: only, review: free(only), tickets: ['kasse/05'] })
      expect(seen.of('Paket bon')[0]).toMatchObject({
        state: 'nicht bestanden',
        text: expect.stringContaining(`danach kam vom Paket noch ${cut.slice(0, 10)}`)
      })
      const bare = merging()
      const [other = ''] = bare.branch('bon', 'Bon')
      const own = bare.merge('bon', 'Bon gemergt', CODE('eigen'))
      expect(bare.judge({ id: 'bon', commit: other, review: free(other) }).open).toContain(own.slice(0, 10))
    })

    it.each([
      ['ganz verwirft', ['-s', 'ours'], {}],
      ['im Konflikt verwirft', ['-X', 'ours'], {}],
      ['verwirft und nur Tickets nachträgt', ['-s', 'ours'], { '.scratch/kasse/issues/05-bon.md': '# Bon\n' }]
    ])('hält auf, wenn er den geprüften Code %s', (_, how, more) => {
      const { at, first, merge, judge } = merging()
      at.git('switch', '-q', '-c', 'bon', first)
      const only = at.commit({ 'src/kasse.ts': 'export const x = 3\n' }, 'Bon')
      at.git('switch', '-q', 'pr-12/stand')
      const other = at.commit({ 'src/kasse.ts': 'export const x = 4\n' }, 'Rabatt')
      const cut = merge('bon', 'Bon gemergt', more, how)
      const packages = [
        { id: 'bon', commit: only, review: free(only) },
        { id: 'rabatt', commit: other, review: free(other) }
      ]
      expect(judge(...packages).open).toContain(`kein Paket nennt ${cut.slice(0, 10)} „Bon gemergt“. `)
    })

    it('hält nicht auf, wenn er nur in Dokumenten und Tests vom erneuten Mergen abweicht', () => {
      const { at, first, merge, judge } = merging()
      at.git('switch', '-q', '-c', 'plan', first)
      at.commit({ 'docs/plan.md': '# Neu\n', 'tests/bon.test.ts': '// Neu\n' }, 'Plan')
      at.git('switch', '-q', 'pr-12/stand')
      at.commit({ 'docs/plan.md': '# Alt\n', 'tests/bon.test.ts': '// Alt\n' }, 'Alter Plan')
      merge('plan', 'Plan gemergt', { 'docs/plan.md': '# Beides\n' }, ['-s', 'ours'])
      expect(judge()).toMatchObject({ result: 'bestanden', open: undefined })
    })

    it('hält auf, wenn er mehrere Branches auf einmal holt: Den kann Git nicht noch einmal mergen', () => {
      const { at, first, judge } = merging()
      for (const name of ['eins', 'zwei']) {
        at.git('switch', '-q', '-c', name, first)
        at.commit({ [`docs/${name}.md`]: '# Plan\n' }, name)
      }
      at.git('switch', '-q', 'pr-12/stand')
      at.commit({ 'docs/drei.md': '# Plan\n' }, 'drei')
      const id = ['-c', 'user.name=t', '-c', 'user.email=t@t']
      at.git(...id, 'merge', '-q', '--no-ff', '-m', 'Pläne gemergt', 'eins', 'zwei')
      expect(judge().open).toContain('„Pläne gemergt“')
    })

    it('hält weiter auf, wenn hinter dem geprüften Commit noch einer kam', () => {
      const { branch, merge, judge } = merging()
      const [judged = ''] = branch('bon', 'Bon', 'Bon runden')
      const cut = merge('bon', 'Bon gemergt')
      expect(judge({ id: 'bon', commit: judged, review: free(judged) }).open).toContain(cut.slice(0, 10))
    })

    it('hält das Paket weiter auf, wenn er laut Betreff sein Ticket bringt und hinter dem geprüften Commit noch einer kam', () => {
      const { branch, merge, judge } = merging()
      const [judged = ''] = branch('bon', 'Bon', 'Bon runden')
      const cut = merge('bon', 'kasse/05 gemergt')
      const seen = judge({ id: 'bon', commit: judged, review: free(judged), tickets: ['kasse/05'] })
      expect(seen.of('Paket bon')[0]).toMatchObject({
        state: 'nicht bestanden',
        text: expect.stringContaining(`danach kam vom Paket noch ${cut.slice(0, 10)}`)
      })
    })

    it('hält weiter auf, wenn er einen Sammelstand holt: Ein Urteil über ein Paket deckt nicht, was sonst darin steckt', () => {
      const { at, first, branch, merge, judge } = merging()
      const [bon = ''] = branch('bon', 'Bon')
      const [rabatt = ''] = branch('rabatt', 'Rabatt')
      at.git('switch', '-q', '-c', 'sammelstand', first)
      merge('bon', 'Bon gemergt')
      at.commit(CODE('fremd'), 'Nebenbei')
      const last = merge('rabatt', 'Rabatt gemergt')
      at.git('switch', '-q', 'pr-12/stand')
      const cut = merge('sammelstand', 'Sammelstand geholt')
      const packages = [
        { id: 'bon', commit: bon, review: free(bon) },
        { id: 'rabatt', commit: last, review: free(last), tickets: [{ id: 'kasse/06', merges: [rabatt] }] }
      ]
      expect(judge(...packages).open).toContain(cut.slice(0, 10))
    })

    it('hält weiter auf, wenn der geholte Stand Code enthält, der zu keinem Paket gehört, und nennt ihn', () => {
      const { at, first, branch, merge, judge } = merging()
      const [bon = ''] = branch('bon', 'Bon')
      at.git('switch', '-q', '-c', 'sammel', first)
      const stray = at.commit(CODE('fremd'), 'Nebenbei')
      const last = merge('bon', 'Bon gemergt')
      at.git('switch', '-q', 'pr-12/stand')
      const cut = merge('sammel', 'Sammelstand geholt')
      const packages = [{ id: 'bon', commit: last, review: free(last), tickets: [{ id: 'kasse/05', merges: [bon] }] }]
      expect(judge(...packages).open).toContain(
        `${cut.slice(0, 10)} „Sammelstand geholt“ (darin ${stray.slice(0, 10)} „Nebenbei“)`
      )
      expect(judge(...packages, { id: 'nebenbei', commit: stray, review: free(stray) }).result).toBe('bestanden')
    })

    it('löscht die Meldung nicht, wenn ein Branch den Stand holt und der Stand auf ihn vorrückt', () => {
      const { at, branch, merge, judge } = merging()
      branch('bon', 'Bon vorbereitet')
      const stray = at.commit(CODE('fremd'), 'Nebenbei')
      const rabatt = at.commit(CODE('rabatt'), 'Rabatt')
      const done = { id: 'rabatt', commit: rabatt, review: free(rabatt) }
      expect(judge(done).open).toContain(stray.slice(0, 10))
      at.git('switch', '-q', 'bon')
      const start = at.git('rev-parse', 'HEAD')
      merge('pr-12/stand', 'Stand geholt')
      const bon = at.commit(CODE('bon'), 'Bon')
      at.git('switch', '-q', 'pr-12/stand')
      at.git('merge', '-q', '--ff-only', 'bon')
      const tickets = [{ id: 'kasse/05', merges: [start] }]
      expect(judge(done, { id: 'bon', commit: bon, review: free(bon), tickets }).open).toContain(stray.slice(0, 10))
    })

    it('braucht für mehrere Commits im geholten Branch nur deren Ticket am Paket', () => {
      const { branch, merge, judge } = merging()
      const [, last = ''] = branch('bon', 'kasse/05: Bon', 'Bon runden')
      const cut = merge('bon', 'Beides gemergt')
      const bon = { id: 'bon', commit: last, review: free(last) }
      expect(judge(bon).open).toContain(cut.slice(0, 10))
      expect(judge({ ...bon, tickets: ['kasse/05'] }).result).toBe('bestanden')
    })

    it('gilt nicht, wenn den geholten Commit nur ein Urteil nennt: Er gehört damit noch keinem Paket', () => {
      const { branch, merge, judge } = merging()
      const [only = ''] = branch('bon', 'Bon')
      const cut = merge('bon', 'Bon gemergt')
      expect(judge({ id: 'bon', started: true, cutReview: free(only) }).open).toContain(cut.slice(0, 10))
    })

    it('braucht auch dann keinen Eintrag, wenn der geholte Stand mehrere Merges oder ein zweites Paket enthält', () => {
      const { at, first, branch, merge, judge } = merging()
      const [five = ''] = branch('kasse-05', 'Beleg')
      const [six = ''] = branch('kasse-06', 'Storno')
      at.git('switch', '-q', '-c', 'bon', first)
      const merges = [merge('kasse-05', 'Beleg gemergt'), merge('kasse-06', 'Storno gemergt')]
      const rabatt = at.commit(CODE('rabatt'), 'Rabatt')
      at.git('switch', '-q', 'pr-12/stand')
      merge('bon', 'Beides gemergt')
      const bon = { id: 'bon', commit: merges[1], review: free(merges[1] ?? '') }
      const done = { id: 'rabatt', commit: rabatt, review: free(rabatt) }
      const both = (one: string, two: string) => [
        { id: 'kasse/05', merges: [one] },
        { id: 'kasse/06', merges: [two] }
      ]
      expect(judge({ ...bon, tickets: both(merges[0] ?? '', merges[1] ?? '') }, done).result).toBe('bestanden')
      // Ein Merge ohne Eintrag stört im geholten Stand so wenig wie auf der Linie.
      expect(judge({ ...bon, tickets: both(five, six) }, done).result).toBe('bestanden')
    })

    it('gilt auch für einen Stand, den das Review als ganzen Schnitt freigegeben hat', () => {
      const { branch, merge, judge } = merging()
      const [, last = ''] = branch('stand-m1', 'Nebenbei', 'Noch etwas')
      merge('stand-m1', 'Stand geholt')
      expect(judge({ id: 'schnitt-m1', started: true, cutReview: free(last) })).toMatchObject({
        result: 'bestanden',
        open: undefined
      })
    })

    it('gilt auch für main, aber nicht mit einem gelösten Konflikt', () => {
      const { at, merge, judge } = merging()
      at.git('switch', '-q', 'main')
      at.commit(CODE('neu'), 'Neues in main')
      at.git('switch', '-q', 'pr-12/stand')
      merge('main', 'main gemergt')
      expect(judge()).toMatchObject({ result: 'bestanden', open: undefined })
      at.git('switch', '-q', 'main')
      at.commit(CODE('mehr'), 'Mehr in main')
      at.git('switch', '-q', 'pr-12/stand')
      const cut = merge('main', 'main gemergt', { 'src/mehr.ts': 'export const anders = 1\n' })
      expect(judge().open).toContain(cut.slice(0, 10))
    })
  })
})
