// Wem ein Commit im Schnitt gehört: Code nach dem Urteil über ein unfertiges Paket braucht ein Paket, das ihn nennt, und ein Paket mit
// offenem P0 sucht der Befehl unter jedem Namen, den ein Branch dafür trägt. Wie factory-schnitt.platform.test.ts nur unter POSIX.
import { describe, expect, it } from 'vitest'
import { BUG, CODE, free, greenOn, lead, look, RELEASED, three } from './factory-schnitt.testutil.ts'

const TEST = { 'tests/bon.test.ts': '// Bon\n' }
const kasse = { id: 'kasse-06', started: true }

describe.skipIf(process.platform === 'win32')('Zuordnung von Commits', { timeout: 120_000 }, () => {
  describe('Code nach dem Urteil über ein unfertiges Paket', () => {
    it.each([
      'Bon neu gerechnet',
      "Merge branch 'bon-neu' into stand",
      "Merge remote-tracking branch 'fork/bon-neu'",
      "Merge branch 'pr-12/kasse-77'",
      'kasse 06: Bon neu',
      'Skill factory, neuer Text und Werkzeug, in stand-m2 gemergt'
    ])('heißt „nicht geprüft“, solange ihn kein Paket nennt, gleich wie er heißt: %s', (message) => {
      const { first, cut, judge } = three(message)
      const early = judge({ ...kasse, cutReview: free(first) })
      expect([early.result, early.of('Paket kasse-06')[0]]).toEqual([
        'unvollständig',
        expect.objectContaining({ state: 'nicht geprüft', text: expect.stringContaining(cut.slice(0, 10)) })
      ])
      expect(judge({ ...kasse, cutReview: free(first), namedOnly: [cut] }).result).toBe('bestanden')
      expect(judge({ ...kasse, cutReview: free(cut) }).result).toBe('bestanden')
    })

    it.each<[string, (cut: string) => object]>([
      ['cutReview', (cut) => ({ cutReview: free(cut) })],
      ['review', (cut) => ({ review: free(cut) })],
      ['release', (cut) => ({ release: { commit: cut, ...RELEASED } })],
      ['delivered', (cut) => ({ delivered: cut })]
    ])('gehört nicht schon einem anderen Paket, weil dessen %s den Commit nennt', (_, entered) => {
      const { first, cut, judge } = three('Bon neu gerechnet (#12)')
      const packages = [
        { ...kasse, cutReview: free(first) },
        { id: 'drucker', commit: first, review: free(first), ...entered(cut) }
      ]
      const seen = judge({}, { packages })
      expect(seen.of('Paket kasse-06')[0]).toMatchObject({
        state: 'nicht geprüft',
        text: expect.stringContaining(`danach kam Code, den kein Paket nennt: ${cut.slice(0, 10)}`)
      })
    })

    it('gehört dem Paket, dessen Ticket er laut Betreff bringt, aber nicht mit einem fremden daneben', () => {
      const judged = (message: string) => {
        const { first, cut, judge } = three(message)
        const other = { id: 'drucker', commit: cut, review: free(cut), tickets: ['kasse/05'] }
        const bare = { id: 'drucker', tickets: ['kasse/05'] }
        const of = (pack: object) =>
          judge({}, { packages: [{ ...kasse, cutReview: free(first) }, pack] }).of('Paket kasse-06')[0]?.state
        return [of(other), of(bare)]
      }
      expect(judged('kasse/05: Bon')).toEqual(['bestanden', 'bestanden'])
      expect(judged('kasse/05 und kasse/77 gemergt')).toEqual(['bestanden', 'nicht geprüft'])
    })

    it('unterscheidet Tickets mit derselben Nummer', () => {
      const { first, judge } = three('kasse/05-rabatt: Rabatt', {
        ...CODE('rabatt'),
        '.scratch/kasse/issues/05-bon.md': '# Bon\n',
        '.scratch/kasse/issues/05-rabatt.md': '# Rabatt\n'
      })
      const packages = [
        { ...kasse, cutReview: free(first) },
        { id: 'drucker', tickets: ['kasse/05-bon'] }
      ]
      expect(judge({}, { packages }).of('Paket kasse-06')[0]?.state).toBe('nicht geprüft')
    })

    it('steht einmal da, als Merge, und nicht mit jedem Commit seines Branches', () => {
      const { at, first } = three()
      at.git('switch', '-q', '-c', 'bon-neu', first)
      const inner = at.commit(CODE('bon'), 'Bon neu (#12)')
      at.git('switch', '-q', '-C', 'pr-12/stand', first)
      at.git('-c', 'user.name=t', '-c', 'user.email=t@t', 'merge', '-q', '--no-ff', '-m', 'bon-neu gemergt', 'bon-neu')
      const cut = at.git('rev-parse', 'HEAD')
      greenOn(at, cut)
      const judged = (pack: object, more: object[] = []) => {
        lead(at, { packages: [{ ...kasse, cutReview: free(first), ...pack }, ...more] })
        const [found] = look(at, cut, ['--laufdateien']).of('Paket kasse-06')
        at.git('branch', '-D', 'factory/kasse/art-director')
        return found
      }
      expect(judged({})?.text).toContain(`den kein Paket nennt: ${cut.slice(0, 10)}. `)
      expect(judged({})?.text).not.toContain(inner.slice(0, 10))
      expect(judged({}, [{ id: 'bon', commit: cut, review: free(cut) }])?.state).toBe('bestanden')
      expect(judged({ namedOnly: [cut] })?.state).toBe('bestanden')
    })

    it('zählt nicht, wenn er nur Tests ändert oder das Paket fertig ist', () => {
      const tests = three('kasse/77: Test', TEST)
      expect(tests.judge({ ...kasse, cutReview: free(tests.first) }).result).toBe('bestanden')
      const done = three('Bon neu gerechnet')
      expect(done.judge({ ...kasse, commit: done.first, review: free(done.first) }).result).toBe('bestanden')
    })
  })

  it.each(["Merge branch 'drucker-befunde'", 'drucker-befunde gemergt', "Merge branch 'pr-12/befunde-drucker'"])(
    'sucht ein Paket mit offenem P0 auch unter dem Namen eines Branches, der seinen enthält: %s',
    (message) => {
      const { cut, later, judge } = three(message)
      const pack = { commit: later, tickets: ['kasse/05'] }
      const findings = [{ ...BUG, package: 'drucker' }]
      expect(judge(pack, { findings })).toMatchObject({
        result: 'nicht bestanden',
        pack: {
          state: 'nicht geprüft',
          text: expect.stringMatching(new RegExp(`nennt drucker; .*${cut.slice(0, 10)}.*namedOnly`))
        }
      })
      expect(judge({ ...pack, namedOnly: [cut] }, { findings }).result).toBe('bestanden')
      expect(judge(pack).result).toBe('bestanden')
      // Heißt ein anderes Paket so, ist dieses gemeint.
      const other = message.includes('befunde-drucker') ? 'befunde-drucker' : 'drucker-befunde'
      const packages = [
        { id: 'drucker', ...pack },
        { id: other, commit: cut, review: free(cut) }
      ]
      expect(judge({}, { packages, findings }).result).toBe('bestanden')
    }
  )

  describe('Ein Commit am Paket, den Git nicht kennt', () => {
    const lost = 'abcdef1234'

    it('steht mit seinem Namen da, und das Urteil über genau diesen Schnitt genügt trotzdem', () => {
      const { first, cut, judge } = three()
      const pack = { commit: first, review: free(first), tickets: [{ id: 'kasse/05', merges: [lost] }] }
      for (const more of [{}, { cutReview: free(first) }])
        expect(judge({ ...pack, ...more })).toMatchObject({
          result: 'unvollständig',
          pack: {
            state: 'nicht geprüft',
            text: expect.stringMatching(/kennt.*abcdef1234.*git fetch.*berichtig.*cutReview/)
          }
        })
      expect(judge({ ...pack, cutReview: free(cut) })).toMatchObject({
        result: 'bestanden',
        pack: { text: expect.stringContaining(lost) }
      })
      expect(judge({ ...pack, review: { verdict: 'hält', commit: first }, cutReview: free(cut) }).result).toBe(
        'nicht bestanden'
      )
    })
  })

  it('nennt Tickets ohne eingetragenen Merge bei beiden Urteilen', () => {
    const { first, judge } = three()
    const tickets = ['kasse/05', { id: 'kasse/06', merges: [first] }]
    for (const verdict of [{ review: free(first) }, { cutReview: free(first) }])
      expect(judge({ commit: first, tickets, ...verdict })).toMatchObject({
        result: 'bestanden',
        pack: { text: expect.stringMatching(/frei für .*; ohne eingetragenen Merge: kasse\/05$/) }
      })
  })

  it('zeigt von zwei Urteilen das, dem weniger fehlt', () => {
    const { at, first, judge } = three('Befund K7 behoben')
    const findings = [{ ...BUG, package: 'drucker', severity: 'P2' }]
    // Das eine deckt die lose Nennung nicht, das andere nennt gar keinen vollen Hash.
    const pack = { commit: first, review: free(first), cutReview: free(at.base.slice(0, 9)) }
    expect(judge(pack, { findings }).pack?.state).toBe('nicht geprüft')
  })

  it('nennt, wofür das Urteil gilt, wenn ein Paket ohne Ticket und Merge außerhalb liegt', () => {
    const { later, judge } = three()
    expect(judge({ started: true, review: free(later) }).pack).toMatchObject({
      state: 'nicht geprüft',
      text: expect.stringContaining(`sein Urteil nennt ${later.slice(0, 10)}, nicht im Schnitt`)
    })
  })
})
