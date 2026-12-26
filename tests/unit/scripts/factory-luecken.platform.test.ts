// Lücken, durch die ein Schnitt zu Unrecht bestand (FACTORY-58 bis 62), je nach der Nachstellung im Befund. Wie
// factory-schnitt.platform.test.ts nur unter POSIX.
import { describe, expect, it } from 'vitest'
import { allowed, BUG, CODE, FILE, free, type Judge, marked, seen, three, TICKET } from './factory-schnitt.testutil.ts'

describe.skipIf(process.platform === 'win32')('Lücken im Schnitt', { timeout: 120_000 }, () => {
  describe('Ein Paket ohne eingetragenen letzten Merge', () => {
    const LATER = ['kasse/06: Bon neu', 'kasse/06 in stand-m2 gemergt', 'Bon neu gerechnet (#12)', 'kasse/77: Rabatt']

    it.each(LATER)('besteht mit „frei“ für einen älteren Stand nicht: %s', (message) => {
      const { first, judge } = three(message)
      const { result, of } = judge({ id: 'kasse-06', started: true, review: free(first) })
      expect([result, of('Paket kasse-06')[0]?.text]).toEqual([
        'nicht bestanden',
        expect.stringMatching(/sein letzter Merge ist nicht eingetragen \(commit\).*cutReview/)
      ])
    })

    it.each(LATER)(
      'nennt bei einem Urteil über den Teil, was danach kam, und verlangt eines darüber: %s',
      (message) => {
        const { first, cut, judge } = three(message)
        const pack = { id: 'kasse-06', started: true }
        const early = judge({ ...pack, cutReview: free(first) })
        expect(early.result).not.toBe('bestanden')
        expect(early.of('Paket kasse-06')[0]?.text).toContain(cut.slice(0, 10))
        expect(judge({ ...pack, cutReview: free(cut) }).result).toBe('bestanden')
      }
    )

    it('hält einen Commit, den ein anderes Paket als Merge nennt, nicht für einen weiteren Teil', () => {
      const { first, cut, judge } = three('Bon neu gerechnet (#12)')
      const packages = [{ id: 'offline', commit: cut, review: free(cut) }]
      const drucker = { cutReview: free(first) }
      expect(judge(drucker).pack?.state).toBe('nicht geprüft')
      expect(judge(drucker, { packages: [...packages, { id: 'drucker', ...drucker }] }).result).toBe('bestanden')
    })
  })

  it('erkennt am Namen eines Pakets ohne Tickets sein Ticket, auch nach dem letzten Merge', () => {
    const { first, later, judge } = three('kasse/06: Bon neu')
    const done = judge({ id: 'kasse-06', commit: first, review: free(first) })
    expect(done.of('Paket kasse-06')[0]?.state).toBe('nicht bestanden')
    // Sein eingetragener Commit liegt außerhalb, etwa nach einem Squash.
    const squashed = judge({ id: 'kasse-06', commit: later, review: free(later) })
    expect(squashed.of('Paket kasse-06')[0]).toMatchObject({
      state: 'nicht bestanden',
      text: expect.stringContaining('kasse/06 steckt im Schnitt')
    })
  })

  describe('Ein Fehler aus main', () => {
    it.each(['**Status:** done', '**Status:** closed', '**Stage:** verify'])(
      'hält auf, wenn sein Ticket im Schnitt schon gebaut oder geschlossen ist: %s',
      (line) => {
        const front = line.startsWith('**Stage') ? '---\nstage: verify\n---\n\n# Bon doppelt\n' : `# Bon\n\n${line}\n`
        expect(seen(three('Tickets', { [FILE]: front }), { ...allowed, findings: [marked] })).toMatchObject({
          result: 'nicht bestanden',
          open: { text: expect.stringContaining('das Ticket kasse/09 ist im Schnitt geschlossen oder gebaut') }
        })
      }
    )

    it.each(['fix(kasse/09): Bon einmal', "Merge branch 'pr-12/befunde-kasse-09'"])(
      'ist „nicht geprüft“, wenn Code im Schnitt sein Ticket nennt, bis jemand nachgesehen hat: %s',
      (message) => {
        const at = three(message, { ...CODE('bon'), [FILE]: TICKET })
        expect(seen(at, { ...allowed, findings: [marked] })).toMatchObject({
          result: 'unvollständig',
          open: { state: 'nicht geprüft', text: expect.stringMatching(new RegExp(`${at.cut.slice(0, 10)}.*namedOnly`)) }
        })
        const packages = [
          { id: 'offline', commit: at.first, review: free(at.first), namedOnly: [at.cut] },
          { id: 'drucker', cutNote: 'außerhalb' }
        ]
        expect(seen(at, { ...allowed, findings: [marked], packages }).result).toBe('bestanden')
      }
    )

    it('hält ohne gültiges Ticket auch auf, wenn sein Paket außerhalb des Schnitts liegt', () => {
      const place = three('Tickets', { [FILE]: TICKET })
      const outside = { ...marked, package: 'drucker' }
      const apart = place.judge({ commit: place.later }, { ...allowed, findings: [{ ...outside, inMain: 'kasse/10' }] })
      expect(apart).toMatchObject({ result: 'nicht bestanden', pack: undefined })
      expect(apart.beyond).toContain('drucker (1 P0 oder P1 offen: P0 K7')
      expect(seen(place, { ...allowed, findings: [{ ...outside, inMain: 'kasse/10' }] })).toMatchObject({
        result: 'nicht bestanden',
        open: { text: expect.stringMatching(/P0 K7 Bon doppelt \(das Ticket kasse\/10 gibt es weder/) }
      })
      expect(seen(place, { findings: [outside] }).result).toBe('nicht bestanden')
      // Nennt ihn eine Datei mit dem Ticket und eine ohne, steckt er trotzdem in main.
      const { inMain: _, ...bare } = outside
      expect(seen(place, { ...allowed, findings: [outside, bare] })).toMatchObject({
        result: 'nicht bestanden',
        open: { text: expect.stringContaining('nicht jede Datei') }
      })
      expect(seen(place, { ...allowed, findings: [outside] }).result).toBe('bestanden')
    })
  })

  describe('Ein „hält“ des Reviews zu einem Commit im Schnitt', () => {
    const held = (commit: string) => ({ verdict: 'hält', commit })

    it.each<[string, (at: Judge) => object]>([
      [
        'in cutReview neben dem „frei“ für den letzten Merge',
        ({ first }) => ({ review: free(first), cutReview: held(first) })
      ],
      ['in cutReview nach dem „frei“', ({ first, cut }) => ({ review: free(first), cutReview: held(cut) })],
      ['in cutReview vor dem „frei“', ({ at, first }) => ({ review: free(first), cutReview: held(at.base) })],
      ['in review neben dem „frei“ für den Teil', ({ first, cut }) => ({ review: held(first), cutReview: free(cut) })]
    ])('hält auf: %s', (_, entered) => {
      const at = three()
      expect(at.judge({ commit: at.first, ...entered(at) })).toMatchObject({
        result: 'nicht bestanden',
        pack: { state: 'nicht bestanden', text: expect.stringMatching(/^das Review hält/) }
      })
    })
  })

  describe('Ein erledigter P0 oder P1', () => {
    const done = { ...BUG, state: 'erledigt' }

    it('hält auf, wenn seine Behebung nicht im Schnitt steckt, und nicht, wenn sie darin steckt', () => {
      const at = three()
      expect(seen(at, { findings: [{ ...done, commit: at.later }] })).toMatchObject({
        result: 'nicht bestanden',
        open: { text: `P0 K7 Bon doppelt (erst nach dem Schnitt behoben: ${at.later.slice(0, 10)})` }
      })
      for (const commit of [at.first, at.cut.slice(0, 9)])
        expect(seen(at, { findings: [{ ...done, commit }] }).result).toBe('bestanden')
      expect(seen(at, { findings: [{ ...done, severity: 'P2', commit: at.later }] }).result).toBe('bestanden')
    })

    it('ist ohne den Commit der Behebung „nicht geprüft“, ebenso mit einem, den Git nicht kennt', () => {
      const at = three()
      for (const [commit, why] of [
        ['', /K7 Bon doppelt.*Commit der Behebung/],
        ['abcdef1234', /K7 Bon doppelt.*kennt Git/]
      ] as const)
        expect(seen(at, { findings: [{ ...done, ...(commit && { commit }) }] })).toMatchObject({
          result: 'unvollständig',
          open: { state: 'nicht geprüft', text: expect.stringMatching(why) }
        })
    })

    it('steht mit anderen zusammen, wenn sie derselbe Grund aufhält', () => {
      const findings = ['K7', 'K8'].map((id) => ({ ...done, id }))
      expect(seen(three(), { findings }).open?.text).toMatch(/^erledigt ohne .*: P0 K7 Bon doppelt; P0 K8 Bon doppelt$/)
    })

    it('steht mit Kennung im Hinweis, wenn sein Paket außerhalb liegt, und gilt mit offenem Ticket als Fehler aus main', () => {
      const at = three('Tickets', { [FILE]: TICKET })
      const later = { ...done, commit: at.later }
      const outside = at.judge({ commit: at.later }, { findings: [{ ...later, package: 'drucker' }] })
      expect([outside.result, outside.beyond]).toEqual(['bestanden', 'drucker (1 P0 oder P1 offen: P0 K7)'])
      const unclear = at.judge({ commit: at.later }, { findings: [{ ...done, package: 'drucker' }] })
      expect(unclear.beyond).toBe('drucker (1 P0 oder P1 unklar: P0 K7)')
      const known = seen(at, { ...allowed, findings: [{ ...later, inMain: 'kasse/09' }] })
      expect([known.result, known.known]).toEqual(['bestanden', expect.stringContaining('P0 K7 Bon doppelt')])
    })
  })
})
