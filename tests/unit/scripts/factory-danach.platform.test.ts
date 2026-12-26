// Was nach dem geprüften Stand noch am Paket kam: Ein Commit, der es bringt, hält auf; einer, der es nur lose nennt, heißt „nicht
// geprüft“, bis ihn jemand einträgt. Kein Weg zum „bestanden“ verschweigt ihn. Wie factory-schnitt.platform.test.ts nur unter POSIX.
import { describe, expect, it } from 'vitest'
import { CODE, free, RELEASED, three } from './factory-schnitt.testutil.ts'

type Judge = ReturnType<typeof three>

/** Jeder Weg, auf dem das Urteil über `first` für das Paket genügt. */
const WAYS: Record<string, (at: Judge) => object> = {
  'frei für den letzten Merge': ({ first }) => ({ commit: first, review: free(first) }),
  'der Teil frei ohne eingetragenen Merge': ({ first }) => ({ cutReview: free(first) }),
  'der Teil frei neben einem alten „frei“': ({ first, at }) => ({
    commit: first,
    review: free(at.base),
    cutReview: free(first)
  }),
  'nur zum Teil im Schnitt': ({ first, later }) => ({ commit: later, cutReview: free(first) })
}
const tickets = ({ first }: Judge) => ({ tickets: [{ id: 'kasse/05', merges: [first] }] })
const findings = [{ id: 'K2', package: 'drucker', severity: 'P2', title: 'Bon schief', state: 'erledigt' }]

describe.skipIf(process.platform === 'win32')('Commits nach dem geprüften Stand', { timeout: 120_000 }, () => {
  it.each([
    'Bon neu gerechnet (kasse/05)',
    "Merge branch 'pr-12/befunde-kasse-05'",
    "Merge branch 'pr-12/drucker-befunde'",
    'Befund K2 behoben',
    'Drucker: Bon neu gerechnet',
    'fix(drucker): Bon'
  ])('heißen lose genannt „nicht geprüft“, bis sie unter namedOnly stehen: %s', (message) => {
    const at = three(message)
    for (const [way, entered] of Object.entries(WAYS)) {
      const pack = { ...entered(at), ...tickets(at) }
      const { result, pack: seen } = at.judge(pack, { findings })
      expect([result, seen?.state], way).toEqual(['unvollständig', 'nicht geprüft'])
      expect(seen?.text, way).toMatch(new RegExp(`${at.cut.slice(0, 10)}.*namedOnly`))
      expect(at.judge({ ...pack, namedOnly: [at.first] }, { findings }).result, way).toBe('unvollständig')
      const noted = at.judge({ ...pack, namedOnly: [at.cut] }, { findings })
      expect([noted.result, noted.pack?.text], way).toEqual([
        'bestanden',
        expect.stringContaining(`laut Eintrag nur genannt in ${at.cut.slice(0, 10)}`)
      ])
    }
  })

  it('halten auf, wenn sie laut Betreff ein Ticket des Pakets bringen, mit Code auch trotz namedOnly', () => {
    const at = three('kasse/05: Bon neu')
    for (const [way, entered] of Object.entries(WAYS))
      for (const more of [{}, { namedOnly: [at.cut] }]) {
        const { pack } = at.judge({ ...entered(at), ...tickets(at), ...more })
        expect([pack?.state, pack?.text], way).toEqual([
          'nicht bestanden',
          expect.stringContaining(`danach kam vom Paket noch ${at.cut.slice(0, 10)}`)
        ])
      }
  })

  it('halten auf, wenn die Laufdatei sie als Merge nennt, auch neben einem „frei“ für commit', () => {
    const { first, cut, judge } = three()
    const pack = { commit: first, review: free(first), tickets: [{ id: 'kasse/05', merges: [first, cut] }] }
    expect(judge(pack).pack).toMatchObject({
      state: 'nicht bestanden',
      text: expect.stringContaining(`danach kam vom Paket noch ${cut.slice(0, 10)}`)
    })
    expect(judge({ ...pack, commit: cut, review: free(cut) }).result).toBe('bestanden')
  })

  it('urteilt nach dem späteren „frei“, wenn die Übertragung älter ist', () => {
    const at = three('Drucker: Bon', CODE('bon'))
    const done = { release: { commit: at.at.base, ...RELEASED }, delivered: at.at.base }
    const { pack } = at.judge({ commit: at.first, review: free(at.first), ...done })
    expect([pack?.state, pack?.text]).toEqual(['nicht geprüft', expect.stringMatching(/^frei für/)])
    expect(at.judge({ commit: at.cut, review: free(at.cut), ...done }).result).toBe('bestanden')
  })

  it('nennt den Ausweg und zählt nicht mehr, wenn sie nur Tests ändern und eingetragen sind', () => {
    const at = three('kasse/05: Test', { 'tests/bon.test.ts': '// Bon\n' })
    const pack = { commit: at.first, review: free(at.first), tickets: ['kasse/05'] }
    expect(at.judge(pack).pack).toMatchObject({ state: 'nicht bestanden', text: expect.stringContaining('namedOnly') })
    expect(at.judge({ ...pack, namedOnly: [at.cut] })).toMatchObject({
      result: 'bestanden',
      pack: { text: expect.stringContaining(`laut Eintrag nur genannt in ${at.cut.slice(0, 10)}`) }
    })
  })

  it('halten auf, wenn offen bleibt, welches von zwei Tickets mit der Nummer sie bringen', () => {
    const at = three('kasse/05 gemergt', {
      ...CODE('bon'),
      '.scratch/kasse/issues/05-bon.md': '# Bon\n',
      '.scratch/kasse/issues/05-rabatt.md': '# Rabatt\n'
    })
    const pack = { commit: at.first, review: free(at.first), tickets: ['kasse/05-bon'] }
    expect(at.judge(pack).pack).toMatchObject({
      state: 'nicht bestanden',
      text: expect.stringContaining(`danach kam vom Paket noch ${at.cut.slice(0, 10)}`)
    })
  })

  it('halten auf, wenn das Ticket selbst nur Text bringt und sie nur diesen ändern', () => {
    const at = three('kasse/05: ADR', { '.scratch/kasse/issues/05-adr.md': '# ADR zum Bon\n' })
    const pack = { commit: at.first, review: free(at.first), tickets: ['kasse/05'] }
    expect(at.judge(pack).pack?.state).toBe('nicht bestanden')
  })

  it('heißen „nicht geprüft“, wenn sie ein Ticket aus einem Bereich nennen, der wie ein Paket ohne Tickets heißt', () => {
    const at = three('drucker/13: Ports', { ...CODE('ports'), '.scratch/drucker/issues/13-ports.md': '# Ports\n' })
    const pack = { commit: at.first, review: free(at.first) }
    expect(at.judge(pack).pack).toMatchObject({
      state: 'nicht geprüft',
      text: expect.stringContaining(at.cut.slice(0, 10))
    })
    expect(at.judge({ ...pack, tickets: ['drucker/12'] }).pack?.state).toBe('bestanden')
  })

  it('zählen nicht, wenn sie ein Paket mit längerem Namen nennen, das es gibt', () => {
    const at = three("Merge branch 'pr-12/drucker-kasse'")
    const pack = { commit: at.first, review: free(at.first) }
    expect(at.judge(pack).pack?.state).toBe('nicht geprüft')
    const packages = [
      { id: 'drucker', ...pack },
      { id: 'drucker-kasse', commit: at.cut, review: free(at.cut) }
    ]
    expect(at.judge({}, { packages }).pack?.state).toBe('bestanden')
  })

  it('stehen im Text, ohne aufzuhalten, wenn sie nur Markdown ändern', () => {
    const at = three('Entwurf, siehe kasse/05', { 'docs/plan.md': '# Plan\n' })
    expect(at.judge({ commit: at.first, review: free(at.first), tickets: ['kasse/05'] })).toMatchObject({
      result: 'bestanden',
      pack: { text: expect.stringContaining(`nur Text, der es nennt: ${at.cut.slice(0, 10)}`) }
    })
  })

  it('halten auf, wenn das Markdown ein Skill ist: Der wird ausgeliefert', () => {
    const at = three('Grillen neu, siehe kasse/05', { '.claude/skills/grillen/SKILL.md': '# Grillen\n' })
    const pack = { commit: at.first, review: free(at.first), tickets: ['kasse/05'] }
    expect(at.judge(pack).pack?.state).toBe('nicht geprüft')
  })

  it('zählen nicht, wenn der Name zu einem anderen Paket gehört oder nichts vom Paket dasteht', () => {
    const others = { findings: [{ id: 'K3', package: 'offline', severity: 'P2', title: 'x', state: 'erledigt' }] }
    for (const message of ["Merge branch 'pr-12/offline'", 'Befund K3 behoben', 'Kasse aufgeräumt']) {
      const at = three(message, CODE('neu'))
      expect(at.judge({ commit: at.first, review: free(at.first), ...tickets(at) }, others).pack?.state, message).toBe(
        'bestanden'
      )
    }
  })
})
