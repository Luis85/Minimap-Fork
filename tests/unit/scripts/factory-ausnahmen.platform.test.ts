// Was einen Schnitt trotz fehlender Angaben bestehen lässt: ein eigenes Urteil über den Teil, eine fertige Übertragung, ein Eintrag für
// Commits, die ein Ticket nur nennen, und Fehler, die schon in main stecken. Je mit der Gegenprobe, dass es ohne die Angabe nicht
// greift. Wie factory-schnitt.platform.test.ts nur unter POSIX.
import { describe, expect, it } from 'vitest'
import type { Shop } from './factory.testutil.ts'
import { cutWith, GREEN, greenOn, lead, look } from './factory-schnitt.testutil.ts'

const CODE = (name: string) => ({ [`src/${name}.ts`]: 'export {}\n' })
const RELEASED = { product: 'frei', ux: 'frei', architecture: 'frei' }
const free = (commit: string) => ({ verdict: 'frei', commit })

/** Drei Commits: `first` und `cut` stecken im Schnitt, `later` nicht. Dazu ein freies Paket, damit der Schnitt eines hat. */
function three(message = 'Kasse aufgeräumt', files: Record<string, string> = CODE('zwei')) {
  const { at, commit: first } = cutWith(GREEN)
  const cut = at.commit(files, message)
  const later = at.commit(CODE('drei'), 'Später')
  greenOn(at, cut)
  const judge = (pack: object, more: object = {}) => {
    lead(at, {
      packages: [
        { id: 'offline', commit: first, review: free(first) },
        { id: 'drucker', ...pack }
      ],
      ...more
    })
    const seen = look(at, cut, ['--laufdateien'])
    at.git('branch', '-D', 'factory/kasse/art-director')
    return { ...seen, pack: seen.of('Paket drucker')[0], beyond: seen.of('Nicht in diesem Commit')[0]?.text }
  }
  return { at, first, cut, later, judge }
}

describe.skipIf(process.platform === 'win32')('Ausnahmen beim Schnitt', { timeout: 120_000 }, () => {
  describe('Ein übertragenes Paket', () => {
    it('braucht kein Urteil mehr, wenn alle drei Freigaben und die Übertragung denselben vollen Commit nennen', () => {
      const { first, judge } = three()
      const done = { commit: first, release: { commit: first, ...RELEASED }, delivered: first }
      expect(judge(done)).toMatchObject({
        result: 'bestanden',
        pack: { state: 'bestanden', text: expect.stringMatching(/mit allen drei Freigaben übertragen .*ohne Urteil/) }
      })
      expect(judge({ ...done, review: free(first.slice(0, 9)) }).pack?.state).toBe('bestanden')
    })

    it('hält ohne eine dieser Angaben, bei einem „hält“ und mit gekürztem Hash weiter auf', () => {
      const { first, cut, judge } = three()
      const release = { commit: first, ...RELEASED }
      for (const part of [
        { release },
        { delivered: first },
        { delivered: first, release: { ...release, ux: 'nicht frei' } },
        { delivered: first, release: { commit: first, product: 'frei', ux: 'frei' } },
        { delivered: first, release: { ...release, commit: cut } },
        { delivered: first.slice(0, 9), release: { ...release, commit: first.slice(0, 9) } },
        { delivered: first, release, review: { verdict: 'hält', commit: first } }
      ])
        expect(judge({ commit: first, ...part }), JSON.stringify(part)).toMatchObject({
          exit: 1,
          pack: { state: 'nicht bestanden' }
        })
    })

    it('verlangt für einen späteren Merge wieder ein Urteil, eingetragen oder nur in Git zu sehen', () => {
      const entered = three()
      const done = (commit: string) => ({ release: { commit, ...RELEASED }, delivered: commit })
      const { first, cut } = entered
      const merged = { commit: cut, tickets: [{ id: 'kasse/05', merges: [first, cut] }] }
      expect(entered.judge({ ...merged, ...done(first) }).pack?.state).toBe('nicht bestanden')
      expect(entered.judge({ ...merged, ...done(first), review: free(cut) }).pack?.state).toBe('bestanden')
      const seen = three('kasse/05: Bon neu')
      const known = { commit: seen.first, tickets: ['kasse/05'], ...done(seen.first) }
      expect(seen.judge(known).pack).toMatchObject({
        state: 'nicht bestanden',
        text: expect.stringContaining(`danach kam vom Paket noch ${seen.cut.slice(0, 10)}`)
      })
    })
  })

  describe('Ein Paket ohne eingetragenen letzten Merge', () => {
    it('besteht mit „frei“ für einen vollen Commit im Schnitt und sagt, was fehlt', () => {
      const { first, judge } = three()
      expect(judge({ review: free(first) })).toMatchObject({
        result: 'bestanden',
        pack: { text: expect.stringMatching(/^frei für .*sein letzter Merge ist nicht eingetragen \(commit\)$/) }
      })
      expect(judge({ review: free(first), tickets: [{ id: 'kasse/05', merges: [first] }] }).pack?.state).toBe(
        'bestanden'
      )
    })

    it('besteht nicht mit gekürztem Hash, „hält“, offenen Tickets oder etwas danach', () => {
      const { first, cut, judge } = three()
      for (const part of [
        { review: free(first.slice(0, 9)) },
        { review: { verdict: 'hält', commit: first } },
        { review: free(first), tickets: ['kasse/05'] },
        { review: free(first), tickets: [{ id: 'kasse/05', merges: [cut] }] }
      ])
        expect(judge(part).pack?.state, JSON.stringify(part)).toBe('nicht bestanden')
      const named = three("Merge branch 'pr-12/drucker'")
      expect(named.judge({ review: free(named.first) }).pack?.state).toBe('nicht bestanden')
    })
  })

  describe('Ein Paket, das nur zum Teil im Schnitt steckt', () => {
    const tickets = (inside: string, outside: string) => [
      { id: 'kasse/05', merges: [inside] },
      { id: 'kasse/06', merges: [outside] }
    ]

    it('besteht nur mit einem eigenen Urteil über den Teil und nennt, was fehlt', () => {
      const { first, later, judge } = three()
      const pack = { tickets: tickets(first, later) }
      const held = judge(pack)
      expect([held.result, held.pack?.text]).toEqual([
        'nicht bestanden',
        expect.stringMatching(new RegExp(`nur zum Teil .*nicht darin: ${later.slice(0, 10)}; .*cutReview`))
      ])
      // Das Urteil über das ganze Paket ersetzt es nicht.
      expect(judge({ ...pack, commit: later, review: free(later) }).pack?.state).toBe('nicht bestanden')
      expect(judge({ ...pack, commit: later, review: free(later), cutReview: free(first) })).toMatchObject({
        result: 'bestanden',
        pack: { text: expect.stringMatching(/^steckt nur zum Teil im Schnitt, .*der Teil ist frei für/) }
      })
    })

    it('hält mit einem Urteil auf, das den Teil nicht deckt', () => {
      const { first, cut, later, judge } = three()
      const pack = { tickets: tickets(cut, later) }
      for (const cutReview of [free(first), free(later), free(cut.slice(0, 9)), { verdict: 'hält', commit: cut }])
        expect(judge({ ...pack, cutReview }).pack?.state, JSON.stringify(cutReview)).toBe('nicht bestanden')
      const review = { verdict: 'hält', commit: first }
      expect(judge({ ...pack, review, cutReview: free(cut) }).pack?.text).toBe('das Review hält es')
      expect(judge({ ...pack, cutReview: free(cut) }).pack?.state).toBe('bestanden')
    })

    it('lässt seine offenen P0 und P1 weiter aufhalten', () => {
      const { first, later, judge } = three()
      const findings = [{ id: 'K2', package: 'drucker', severity: 'P1', title: 'Bon weg', state: 'offen' }]
      const { result, of } = judge({ tickets: tickets(first, later), cutReview: free(first) }, { findings })
      expect([result, of('Offene P0 und P1')[0]?.text]).toEqual(['nicht bestanden', 'P1 K2 Bon weg'])
    })
  })

  describe('Ein Commit, der ein Ticket nur nennt', () => {
    const TEXT = { 'tests/bon.test.ts': '// Bon\n', '.scratch/kasse/issues/05-bon.md': '# Bon\n' }
    const pack = { started: true, tickets: ['kasse/05'] }
    const findings = [{ id: 'K2', package: 'drucker', severity: 'P0', title: 'Bon weg', state: 'offen' }]

    it('zählt erst nicht mehr, wenn er am Paket steht, und wird dann genannt', () => {
      const { cut, judge } = three('kasse/05: Kriterium und Test', TEXT)
      expect(judge(pack).pack).toMatchObject({
        state: 'nicht bestanden',
        text: expect.stringMatching(new RegExp(`${cut.slice(0, 10)}.*namedOnly`))
      })
      expect(judge({ ...pack, namedOnly: [cut] })).toMatchObject({
        result: 'bestanden',
        beyond: `drucker (laut Eintrag nur genannt in ${cut.slice(0, 10)})`
      })
    })

    it('löst auch „nicht geprüft“ bei einem offenen P0, aber nur für genau diesen Commit', () => {
      const { first, cut, judge } = three('Entwurf, siehe kasse/05', { 'docs/plan.md': '# Plan\n' })
      expect(judge(pack, { findings }).pack?.state).toBe('nicht geprüft')
      expect(judge({ ...pack, namedOnly: [first] }, { findings }).pack?.state).toBe('nicht geprüft')
      expect(judge({ ...pack, namedOnly: [cut] }, { findings }).result).toBe('bestanden')
    })

    it.each(['kasse/05 gemergt', "Merge branch 'pr-12/kasse-05'"])(
      'zählt trotz Eintrag, wenn er das Ticket laut Betreff bringt und Code ändert: %s',
      (message) => {
        const { cut, judge } = three(message)
        expect(judge({ ...pack, namedOnly: [cut] }).pack?.state).toBe('nicht bestanden')
      }
    )

    it('zählt trotz Eintrag auch als Branch des Pakets und laut Stufe des Tickets', () => {
      const branch = three("Merge branch 'pr-12/drucker'")
      const entry = { cutNote: 'außerhalb', namedOnly: [branch.cut] }
      expect(branch.judge(entry).pack?.state).toBe('nicht geprüft')
      const stage = three('Board', { '.scratch/kasse/issues/05-bon.md': '---\nstage: verify\n---\n\n# Bon\n' })
      expect(stage.judge({ ...pack, namedOnly: [stage.cut] }).pack?.state).toBe('nicht bestanden')
    })
  })

  describe('Ein P1, der schon in main steckt', () => {
    const bug = { id: 'K7', package: 'offline', severity: 'P1', title: 'Bon doppelt', state: 'offen' }
    const allowed = { inMainFindings: 'Hinweis' }
    const TICKET = '# Bon doppelt\n\n**Status:** ready-for-agent\n'
    const withTicket = (text = TICKET) => three('Tickets', { '.scratch/kasse/issues/09-bon-doppelt.md': text })
    const seen = ({ judge }: ReturnType<typeof three>, more: object) => {
      const { result, of } = judge({ cutNote: 'außerhalb' }, more)
      return { result, open: of('Offene P0 und P1')[0]?.text, known: of('Schon in main')[0] }
    }

    it('hält mit eigenem Ticket nicht auf, wenn das Vorhaben es vereinbart, und steht namentlich da', () => {
      expect(seen(withTicket(), { ...allowed, findings: [{ ...bug, inMain: 'kasse/09' }] })).toMatchObject({
        result: 'bestanden',
        known: { state: 'Hinweis', text: expect.stringContaining('P1 K7 Bon doppelt, Ticket kasse/09 im Schnitt') }
      })
    })

    it('hält ohne die Vereinbarung auf, auch mit Ticket', () => {
      const stands = seen(withTicket(), { findings: [{ ...bug, inMain: 'kasse/09' }] })
      expect([stands.result, stands.open, stands.known]).toEqual([
        'nicht bestanden',
        expect.stringContaining('das Vorhaben vereinbart es nicht'),
        undefined
      ])
      const said = seen(withTicket(), { inMainFindings: 'hält auf', findings: [{ ...bug, inMain: 'kasse/09' }] })
      expect(said.result).toBe('nicht bestanden')
    })

    it('glaubt dem Titel nichts und verlangt ein offenes Ticket, das es gibt', () => {
      const place = withTicket()
      const title = 'Bon doppelt (schon in main, Ticket kasse/09)'
      expect(seen(place, { ...allowed, findings: [{ ...bug, title }] }).result).toBe('nicht bestanden')
      for (const [inMain, why] of [
        ['kasse/10', 'gibt es weder im Schnitt'],
        ['kasse/09-anders', 'gibt es weder im Schnitt'],
        ['schon in main', 'ist kein Ticket']
      ])
        expect(seen(place, { ...allowed, findings: [{ ...bug, inMain }] })).toMatchObject({
          result: 'nicht bestanden',
          open: expect.stringContaining(why ?? '')
        })
      for (const status of ['resolved', 'wontfix']) {
        const closed = withTicket(`# Bon doppelt\n\n**Status:** ${status}\n`)
        expect(seen(closed, { ...allowed, findings: [{ ...bug, inMain: 'kasse/09' }] }).open).toContain('geschlossen')
      }
    })

    it('findet das Ticket auf einem Branch der Laufdateien, aber auf keinem anderen', () => {
      const place = three()
      const onBranch = (at: Shop) => {
        at.git('switch', '-q', '-c', 'pr-12/stand-m2')
        at.commit({ '.scratch/kasse/issues/09-bon-doppelt.md': TICKET }, 'Tickets')
        at.git('switch', '-q', 'pr-12/stand')
      }
      onBranch(place.at)
      const findings = [{ ...bug, inMain: 'kasse/09' }]
      expect(seen(place, { ...allowed, findings }).result).toBe('nicht bestanden')
      const strands = [{ title: 'Kasse', milestones: [{ title: 'M2', stand: 'pr-12/stand-m2' }] }]
      expect(seen(place, { ...allowed, findings, strands })).toMatchObject({
        result: 'bestanden',
        known: { text: expect.stringContaining('auf pr-12/stand-m2') }
      })
    })

    it('gilt nicht für eine unbekannte Schwere und nicht, wenn ihn jemand ohne das Feld nennt', () => {
      const place = withTicket()
      const marked = { ...bug, inMain: 'kasse/09' }
      expect(seen(place, { ...allowed, findings: [{ ...marked, severity: 'hoch' }] }).result).toBe('nicht bestanden')
      expect(seen(place, { ...allowed, findings: [marked, bug] }).result).toBe('nicht bestanden')
    })
  })
})
