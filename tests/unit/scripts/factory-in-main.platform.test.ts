// Wann ein Fehler, der schon in main steckt, den Schnitt nicht aufhält, und womit ein erledigter Befund behoben ist: Es zählt der Stand
// am Commit des Schnitts. Wie factory-schnitt.platform.test.ts nur unter POSIX.
import { describe, expect, it } from 'vitest'
import { allowed, BUG, CODE, FILE, free, type Judge, marked, seen, three, TICKET } from './factory-schnitt.testutil.ts'

const agreed = { ...allowed, findings: [marked] }

/** Legt das Ticket auf einem Branch an, der erst nach dem Schnitt entstand, und schreibt dort `text` hinein. */
function onBranch({ at }: Judge, text: string): void {
  at.git('switch', '-q', '-C', 'pr-12/weiter', 'pr-12/stand')
  at.commit({ [FILE]: text }, 'Tickets')
  at.git('switch', '-q', 'pr-12/stand')
}

describe.skipIf(process.platform === 'win32')('Fehler aus main und Behebungen', { timeout: 120_000 }, () => {
  it.each(['K7 behoben', 'Befund K7: Bon einmal', 'K7 in stand-m2 gemergt', 'Bon einmal\n\nBehebt K7.'])(
    'sind „nicht geprüft“, wenn Code im Schnitt den Befund statt des Tickets nennt: %s',
    (message) => {
      const at = three(message, { ...CODE('bon'), [FILE]: TICKET })
      expect(seen(at, agreed)).toMatchObject({
        result: 'unvollständig',
        open: { state: 'nicht geprüft', text: expect.stringMatching(new RegExp(`${at.cut.slice(0, 10)}.*namedOnly`)) }
      })
      const packages = [
        { id: 'offline', commit: at.first, review: free(at.first), namedOnly: [at.cut] },
        { id: 'rest', commit: at.cut, review: free(at.cut) },
        { id: 'drucker', cutNote: 'außerhalb' }
      ]
      expect(seen(at, { ...agreed, packages }).result).toBe('bestanden')
      const text = three(message, { 'tests/bon.test.ts': '// Bon\n', [FILE]: TICKET })
      expect(seen(text, agreed).known).toContain('P0 K7 Bon doppelt')
    }
  )

  it.each(['erledigt', 'fertig', 'gebaut', 'implemented', 'merged', ''])(
    'sind „nicht geprüft“, wenn der Status ihres Tickets kein bekanntes Wort ist: „%s“',
    (status) => {
      const text = status ? `# Bon doppelt\n\n**Status:** ${status}\n` : '# Bon doppelt\n'
      expect(seen(three('Tickets', { [FILE]: text }), agreed)).toMatchObject({
        result: 'unvollständig',
        open: { state: 'nicht geprüft', text: expect.stringMatching(/kasse\/09 .*Status/) }
      })
    }
  )

  it.each(['stage: ready', 'status: claimed', 'status: needs-info\nstage: backlog'])(
    'halten mit offenem Ticket nicht auf: %s',
    (front) => {
      const at = three('Tickets', { [FILE]: `---\n${front}\n---\n\n# Bon doppelt\n` })
      expect(seen(at, agreed).result).toBe('bestanden')
    }
  )

  describe('Nach dem Schnitt behoben', () => {
    it('bleiben sie ausgenommen, auch wenn ihr Ticket damit auf dem Branch geschlossen ist', () => {
      const at = three()
      const more = { ...allowed, stand: 'pr-12/weiter' }
      onBranch(at, TICKET)
      expect(seen(at, { ...more, findings: [marked] }).result).toBe('bestanden')
      onBranch(at, '# Bon doppelt\n\n**Status:** done\n')
      const fixed = { ...marked, state: 'erledigt', commit: at.later }
      expect(seen(at, { ...more, findings: [fixed] })).toMatchObject({
        result: 'bestanden',
        known: expect.stringContaining(`seither behoben: ${at.later.slice(0, 10)}`)
      })
      // Ohne den Commit der Behebung weiß niemand, dass sie danach kam; ohne Behebung zählt das geschlossene Ticket.
      expect(seen(at, { ...more, findings: [{ ...marked, state: 'erledigt' }] }).result).toBe('unvollständig')
      expect(seen(at, { ...more, findings: [marked] }).result).toBe('nicht bestanden')
      // Ein Ticket, das es nirgends gibt, nimmt auch dann nichts aus.
      expect(seen(at, { ...allowed, findings: [fixed] }).result).toBe('nicht bestanden')
    })

    it.each(['done', 'wontfix'])('zählt ein im Schnitt geschlossenes Ticket weiter gegen sie: %s', (status) => {
      const at = three('Tickets', { [FILE]: `# Bon doppelt\n\n**Status:** ${status}\n` })
      const fixed = { ...marked, state: 'erledigt', commit: at.later }
      expect(seen(at, { ...allowed, findings: [fixed] }).result).toBe('nicht bestanden')
    })
  })

  it('halten auf, wenn ein Teil ihrer Behebung schon ungeprüft im Schnitt steckt', () => {
    const at = three('Bon', { ...CODE('bon'), [FILE]: TICKET })
    const text = expect.stringContaining(`${at.cut.slice(0, 10)} soll ihn beheben und steckt schon im Schnitt`)
    const said = { ...marked, state: 'geliefert', commit: at.cut }
    expect(seen(at, { ...allowed, findings: [said] })).toMatchObject({ result: 'nicht bestanden', open: { text } })
    const both = [
      { ...marked, state: 'erledigt', commit: at.cut },
      { ...marked, state: 'erledigt', commit: at.later }
    ]
    expect(seen(at, { ...allowed, findings: both })).toMatchObject({ result: 'nicht bestanden', open: { text } })
  })

  it('nehmen kein Ticket, nach dem ein Paket ohne Tickets im Schnitt heißt', () => {
    const at = three('Tickets', { [FILE]: TICKET })
    const own = { id: 'kasse-09', commit: at.first, review: free(at.first) }
    expect(at.judge(own, agreed)).toMatchObject({ result: 'nicht bestanden' })
    expect(at.judge(own, agreed).of('Offene P0 und P1')[0]?.text).toContain('gehört zum Paket kasse-09')
  })

  it('nennen den Ausweg auch zu einem Commit, der nur Tests ändert, und zu einem Befund ohne Paket', () => {
    const tests = three('kasse/09: Test zeigt den Fehler', { 'tests/bon.test.ts': '// Bon\n', [FILE]: TICKET })
    expect(seen(tests, agreed)).toMatchObject({
      result: 'nicht bestanden',
      open: { text: expect.stringContaining('trag sie am Paket offline unter namedOnly ein') }
    })
    const noted = [
      { id: 'offline', commit: tests.first, review: free(tests.first), namedOnly: [tests.cut] },
      { id: 'drucker', cutNote: 'außerhalb' }
    ]
    expect(seen(tests, { ...agreed, packages: noted }).result).toBe('bestanden')

    const { package: _, ...loose } = marked
    const code = three('fix(kasse/09): Bon', { ...CODE('bon'), [FILE]: TICKET })
    expect(seen(code, { ...allowed, findings: [loose] }).open?.text).toMatch(
      /Dem Befund fehlt sein Paket \(package\).*dort unter namedOnly/
    )
  })

  describe('Der Commit einer Behebung', () => {
    const [review, fixer] = [
      { ...BUG, state: 'erledigt' },
      { id: 'K7', package: 'offline', state: 'geliefert' }
    ]

    it('ist der des Reviews, auch wenn der Behebende einen anderen nennt', () => {
      const at = three()
      const by = (one: string, two: string) =>
        seen(at, {
          findings: [
            { ...review, commit: one },
            { ...fixer, commit: two }
          ]
        })
      expect(by(at.first, at.later)).toMatchObject({ result: 'bestanden' })
      expect(by(at.first, at.later).of('Behebung nicht vom Review bestätigt')).toEqual([])
      expect(by(at.later, at.first).result).toBe('nicht bestanden')
    })

    it('steht als Hinweis da, wenn ihn nur der Behebende nennt', () => {
      const at = three()
      const { result, of } = seen(at, { findings: [review, { ...fixer, commit: at.first }] })
      expect([result, of('Behebung nicht vom Review bestätigt')]).toEqual([
        'bestanden',
        [
          expect.objectContaining({
            state: 'Hinweis',
            text: expect.stringContaining(`P0 K7 Bon doppelt, ${at.first.slice(0, 10)}`)
          })
        ]
      ])
    })
  })
})
