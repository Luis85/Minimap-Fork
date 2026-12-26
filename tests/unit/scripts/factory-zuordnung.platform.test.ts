// Wem ein Commit im Schnitt gehört: Ein Paket mit offenem P0 sucht der Befehl unter jedem Namen, den ein Branch dafür trägt. Code, der
// keinem gehört, prüft factory-ohne-paket.platform.test.ts. Wie factory-schnitt.platform.test.ts nur unter POSIX.
import { describe, expect, it } from 'vitest'
import { BUG, free, three } from './factory-schnitt.testutil.ts'

describe.skipIf(process.platform === 'win32')('Zuordnung von Commits', { timeout: 120_000 }, () => {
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
