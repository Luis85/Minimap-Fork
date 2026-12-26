// Was einen Schnitt trotz fehlender Angaben bestehen lässt: ein eigenes Urteil über den Teil, ein Eintrag für Commits, die ein Ticket
// nur nennen, und Fehler, die schon in main stecken; eine Übertragung gehört nicht dazu. Je mit der Gegenprobe, dass es ohne die Angabe nicht
// greift. Wie factory-schnitt.platform.test.ts nur unter POSIX.
import { describe, expect, it } from 'vitest'
import type { Shop } from './factory.testutil.ts'
import { CODE, free, RELEASED, three } from './factory-schnitt.testutil.ts'

/** Was danach kommt, ändert keinen Code: Ein unfertiges Paket hielte ihn sonst auf (factory-zuordnung.platform.test.ts). */
const onlyTest = () => three('Kasse aufgeräumt', { 'tests/zwei.test.ts': '// zwei\n' })

describe.skipIf(process.platform === 'win32')('Ausnahmen beim Schnitt', { timeout: 120_000 }, () => {
  describe('Ein übertragenes Paket', () => {
    const done = (commit: string) => ({ release: { commit, ...RELEASED }, delivered: commit })

    it('braucht ein Urteil des Reviews wie jedes andere: Freigaben und Übertragung ersetzen es nicht', () => {
      const { first, judge } = three()
      const pack = { commit: first, ...done(first) }
      expect(judge(pack).pack).toMatchObject({ state: 'nicht bestanden', text: 'ohne Urteil des Reviews' })
      expect(judge({ ...pack, review: free(first.slice(0, 9)) }).pack?.text).toContain('ohne vollen Hash')
      expect(judge({ ...pack, review: { verdict: 'hält', commit: first } }).pack?.state).toBe('nicht bestanden')
      expect(judge({ ...pack, review: free(first) }).result).toBe('bestanden')
      // Das Urteil über genau diesen Schnitt genügt auch hier.
      expect(judge({ ...pack, cutReview: free(first) }).result).toBe('bestanden')
    })

    it('verlangt für einen späteren Merge wieder ein Urteil, eingetragen oder nur in Git zu sehen', () => {
      const entered = three()
      const { first, cut } = entered
      const merged = { commit: cut, tickets: [{ id: 'kasse/05', merges: [first, cut] }] }
      expect(entered.judge({ ...merged, ...done(first), review: free(first) }).pack?.state).toBe('nicht bestanden')
      expect(entered.judge({ ...merged, ...done(first), review: free(cut) }).pack?.state).toBe('bestanden')
      const seen = three('kasse/05: Bon neu')
      const known = { commit: seen.first, tickets: ['kasse/05'], ...done(seen.first), review: free(seen.first) }
      expect(seen.judge(known).pack).toMatchObject({
        state: 'nicht bestanden',
        text: expect.stringContaining(`danach kam vom Paket noch ${seen.cut.slice(0, 10)}`)
      })
    })
  })

  describe('Ein Paket ohne eingetragenen letzten Merge', () => {
    it('besteht nur mit einem eigenen Urteil über den Teil und sagt, was fehlt', () => {
      const { first, judge } = onlyTest()
      expect(judge({ cutReview: free(first) })).toMatchObject({
        result: 'bestanden',
        pack: { text: expect.stringMatching(/^sein letzter Merge ist nicht eingetragen \(commit\); .*frei für/) }
      })
      for (const part of [
        { review: free(first) },
        { review: free(first), tickets: [{ id: 'kasse/05', merges: [first] }] }
      ])
        expect(judge(part).pack, JSON.stringify(part)).toMatchObject({
          state: 'nicht bestanden',
          text: expect.stringMatching(/nicht eingetragen \(commit\).*cutReview/)
        })
    })

    it('besteht nicht mit gekürztem Hash, „hält“, offenen Tickets oder etwas danach', () => {
      const { first, cut, judge } = three()
      for (const part of [
        { cutReview: free(first.slice(0, 9)) },
        { cutReview: { verdict: 'hält', commit: first } },
        { review: free(first), tickets: ['kasse/05'] },
        { cutReview: free(first), tickets: [{ id: 'kasse/05', merges: [cut] }] }
      ])
        expect(judge(part).pack?.state, JSON.stringify(part)).toBe('nicht bestanden')
      const named = three("Merge branch 'pr-12/drucker'")
      expect(named.judge({ cutReview: free(named.first) }).pack?.state).toBe('nicht bestanden')
    })
  })

  describe('Ein Paket, das nur zum Teil im Schnitt steckt', () => {
    const tickets = (inside: string, outside: string) => [
      { id: 'kasse/05', merges: [inside] },
      { id: 'kasse/06', merges: [outside] }
    ]

    it('besteht nur mit einem eigenen Urteil über den Teil und nennt, was fehlt', () => {
      const { first, later, judge } = onlyTest()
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

    it('nennt ein „hält“ des Reviews zu dem, was nicht im Schnitt steckt', () => {
      const { first, later, judge } = onlyTest()
      const { result, pack } = judge({ review: { verdict: 'hält', commit: later }, cutReview: free(first) })
      expect([result, pack?.text]).toEqual([
        'bestanden',
        expect.stringContaining(`das Review hält das Paket im Stand ${later.slice(0, 10)}`)
      ])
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
      const { first, cut, judge } = three('Entwurf, siehe kasse/05')
      expect(judge(pack, { findings }).pack?.state).toBe('nicht geprüft')
      expect(judge({ ...pack, namedOnly: [first] }, { findings }).pack?.state).toBe('nicht geprüft')
      expect(judge({ ...pack, namedOnly: [cut] }, { findings }).result).toBe('bestanden')
    })

    it('braucht auch bei offenem P0 keinen Eintrag, wenn er nur Markdown ändert: Nennen ist nicht Bauen', () => {
      const plan = three('Entwurf, siehe kasse/05 und 06', { 'docs/plan.md': '# Plan\n' })
      expect(plan.judge(pack, { findings })).toMatchObject({
        result: 'bestanden',
        beyond: expect.stringContaining('Commits im Schnitt nennen kasse/05')
      })
      // Bringt das Ticket selbst nur Text, könnte es damit gebaut sein.
      const adr = { 'docs/plan.md': '# Plan\n', '.scratch/kasse/issues/05-adr.md': '# ADR zum Bon\n' }
      expect(three('Entwurf, siehe kasse/05', adr).judge(pack, { findings }).pack?.state).toBe('nicht geprüft')
    })

    it('hält mit offenem P0 auf, wenn das Markdown ein Skill ist: Der wird ausgeliefert', () => {
      const skill = three('Skill grillen neu (kasse/05)', {
        '.claude/skills/grillen/SKILL.md': '# Grillen\n',
        '.scratch/kasse/issues/05-bon.md': '# Bon\n\n**Type:** task\n'
      })
      expect(skill.judge(pack, { findings }).pack?.state).toBe('nicht geprüft')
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
    const CLOSED = '# Bon doppelt\n\n**Status:** resolved\n'
    const FILE = '.scratch/kasse/issues/09-bon-doppelt.md'
    const marked = { ...bug, inMain: 'kasse/09' }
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

    it('richtet sich nach dem Schnitt, wenn das Ticket darin steht: Ein älterer Branch macht es nicht wieder offen', () => {
      const place = three('Tickets', { [FILE]: CLOSED })
      place.at.git('switch', '-q', '-c', 'pr-12/alt', place.first)
      place.at.commit({ [FILE]: TICKET }, 'Tickets')
      place.at.git('switch', '-q', 'pr-12/stand')
      const more = { ...allowed, stand: 'pr-12/alt', findings: [marked] }
      expect(seen(place, more)).toMatchObject({
        result: 'nicht bestanden',
        open: expect.stringContaining('das Ticket kasse/09 ist im Schnitt geschlossen')
      })
    })

    it('zählt im Schnitt nur dessen Stand, sonst jeden Branch, der das Ticket kennt', () => {
      const branches = (place: ReturnType<typeof three>) => {
        for (const [name, text] of [
          ['pr-12/offen', TICKET],
          ['pr-12/zu', CLOSED]
        ] as const) {
          place.at.git('switch', '-q', '-c', name, place.first)
          place.at.commit({ [FILE]: text }, 'Tickets')
        }
        place.at.git('switch', '-q', 'pr-12/stand')
        const strands = [{ title: 'Kasse', milestones: [{ title: 'M2', stand: 'pr-12/zu' }] }]
        return seen(place, { ...allowed, stand: 'pr-12/offen', strands, findings: [marked] })
      }
      // Im Schnitt offen: Dass es auf einem Branch schon zu ist, sagt nichts über ihn.
      expect(branches(withTicket()).result).toBe('bestanden')
      expect(branches(three())).toMatchObject({
        result: 'nicht bestanden',
        open: expect.stringContaining('das Ticket kasse/09 ist auf pr-12/zu geschlossen')
      })
    })

    it('sagt „nicht geprüft“, wenn Git einen Branch der Laufdateien nicht kennt, außer das Ticket steht im Schnitt', () => {
      const place = three()
      place.at.git('switch', '-q', '-c', 'pr-12/offen')
      place.at.commit({ [FILE]: TICKET }, 'Tickets')
      place.at.git('switch', '-q', 'pr-12/stand')
      const more = { ...allowed, stand: 'pr-12/offen', findings: [marked] }
      expect(seen(place, more).result).toBe('bestanden')
      const strands = [{ title: 'Kasse', milestones: [{ title: 'M2', stand: 'fork/pr-12/fremd' }] }]
      expect(seen(place, { ...more, strands })).toMatchObject({
        result: 'unvollständig',
        open: expect.stringContaining('fork/pr-12/fremd kennt Git hier nicht. Erst git fetch')
      })
      expect(seen(withTicket(), { ...more, strands }).result).toBe('bestanden')
    })

    it('verlangt den ganzen Namen, wenn mehrere Tickets die Nummer tragen', () => {
      const other = '.scratch/kasse/issues/09-anders.md'
      const place = three('Tickets', { [FILE]: CLOSED, [other]: TICKET })
      const judged = (inMain: string) => seen(place, { ...allowed, findings: [{ ...bug, inMain }] })
      expect(judged('kasse/09')).toMatchObject({
        result: 'nicht bestanden',
        open: expect.stringMatching(/mehrere Tickets tragen die Nummer kasse\/09.*09-anders.*09-bon-doppelt/)
      })
      expect(judged('kasse/09-bon-doppelt').open).toContain('geschlossen')
      expect(judged('kasse/09-anders').result).toBe('bestanden')
    })

    it('nimmt kein Ticket, das der Schnitt selbst baut', () => {
      const place = withTicket()
      const { first, later } = place
      const mine = (ticket: object | string, inMain = 'kasse/09') =>
        place.judge(
          { commit: first, review: free(first), tickets: [ticket] },
          { ...allowed, findings: [{ ...bug, inMain }] }
        )
      for (const ticket of [
        'kasse/09',
        { id: 'kasse/09', merges: [first] },
        { id: 'kasse/09-bon-doppelt', merges: [] }
      ]) {
        const held = mine(ticket)
        expect(held.result, JSON.stringify(ticket)).toBe('nicht bestanden')
        expect(held.of('Offene P0 und P1')[0]?.text).toContain('gehört zum Paket drucker, das im Schnitt steckt')
      }
      // Der Teil mit diesem Ticket kommt erst später.
      const tickets = [
        { id: 'kasse/05', merges: [first] },
        { id: 'kasse/09', merges: [later] }
      ]
      const apart = place.judge({ tickets, cutReview: free(first) }, { ...allowed, findings: [marked] })
      expect(apart.result).toBe('bestanden')
    })

    it('nimmt kein Ticket, das ein Commit im Schnitt laut Betreff bringt', () => {
      const place = three('kasse/09: Bon einmal', { ...CODE('bon'), [FILE]: TICKET })
      const held = seen(place, { ...allowed, findings: [marked] })
      expect(held.result).toBe('nicht bestanden')
      expect(held.open).toContain(`im Schnitt bringt es schon ein Commit (${place.cut.slice(0, 10)})`)
    })

    it('gilt nicht für eine unbekannte Schwere und nicht, wenn ihn jemand ohne das Feld nennt', () => {
      const place = withTicket()
      expect(seen(place, { ...allowed, findings: [{ ...marked, severity: 'hoch' }] }).result).toBe('nicht bestanden')
      expect(seen(place, { ...allowed, findings: [marked, bug] }).result).toBe('nicht bestanden')
    })
  })
})
