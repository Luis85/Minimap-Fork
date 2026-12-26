// Code im Schnitt, den kein Paket nennt, heißt „nicht geprüft“, gleich wie die Pakete stehen; und ein Merge, der nur Geprüftes
// hereinholt, bringt nichts Neues (FACTORY-58, FACTORY-70). Wie factory-schnitt.platform.test.ts nur unter POSIX.
import { describe, expect, it } from 'vitest'
import { CODE, cutWith, free, GREEN, greenOn, lead, look, RELEASED, three } from './factory-schnitt.testutil.ts'

const kasse = { id: 'kasse-06', started: true }
const OPEN = 'Code ohne Paket'

/** Ein Stand, in den Branches gemergt werden; `judge` prüft ihn mit genau diesen Paketen. */
function merging() {
  const { at, commit: first } = cutWith(GREEN)
  const merge = (from: string, message: string, more: Record<string, string> = {}) => {
    at.git('-c', 'user.name=t', '-c', 'user.email=t@t', 'merge', '-q', '--no-ff', '-m', message, from)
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
            new RegExp(`^kein Paket nennt ${cut.slice(0, 10)} „.*“\\. Trag .*schnitt-m<nummer>`)
          )
        })
      ])
      const entered = judge(pack)
      expect([entered.result, entered.of(OPEN)], way).toEqual(['bestanden', []])
    }
  })

  it('zählt nicht, wenn er höchstens Markdown und Tests ändert', () => {
    const { first, loose } = three('Bon', { 'tests/bon.test.ts': '// Bon\n', 'docs/bon.md': '# Bon\n' })
    expect(loose({ commit: first, review: free(first) }).result).toBe('bestanden')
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

    it('hält weiter auf, wenn hinter dem geprüften Commit noch einer kam', () => {
      const { branch, merge, judge } = merging()
      const [judged = ''] = branch('bon', 'Bon', 'Bon runden')
      const cut = merge('bon', 'Bon gemergt')
      expect(judge({ id: 'bon', commit: judged, review: free(judged) }).open).toContain(cut.slice(0, 10))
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
