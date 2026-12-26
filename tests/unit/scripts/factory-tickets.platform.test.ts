// Wie `schnitt` in Git nachsieht, ob ein Paket im Commit steckt, dessen Merge die Laufdatei nicht nennt. Wie
// factory-schnitt.platform.test.ts nur unter POSIX.
import { describe, expect, it } from 'vitest'
import { cutWith, GREEN, greenOn, lead, look, withFree } from './factory-schnitt.testutil.ts'

describe.skipIf(process.platform === 'win32')('Pakete ohne eingetragenen Commit', { timeout: 60_000 }, () => {
  it.each<[string, Record<string, string>, string]>([
    ['als Merge seines Branches', { 'src/fuenf.ts': 'export {}\n' }, "Merge branch 'pr-12/kasse-05' into pr-12/stand"],
    ['als einzelner Commit', { 'src/fuenf.ts': 'export {}\n' }, 'kasse/05-bon: gebaut'],
    [
      'als Textticket mit einem Merge, der nur Text ändert',
      { '.scratch/kasse/issues/05-adr.md': '# ADR zum Bon\n', 'docs/bon.md': '# Bon\n' },
      'kasse/05 gemergt'
    ],
    [
      'laut Stufe im Ticket',
      { '.scratch/kasse/issues/05-bon.md': '---\nstage: build\n---\n\n# Bon drucken\n' },
      'Board nachgetragen'
    ],
    ...[
      '---\nstage: closed\n---\n\n# Bon drucken\n',
      '# Bon drucken\n\n**Status:** resolved\n',
      '# Bon drucken\n\n**Status:** done\n'
    ].map((text): [string, Record<string, string>, string] => [
      'als geschlossen im Ticket',
      { '.scratch/kasse/issues/05-bon.md': text },
      'Bon'
    ]),
    ['als Branch mit Titel', { 'src/fuenf.ts': 'export {}\n' }, "Merge branch 'pr-12/kasse-05-bon' into pr-12/stand"],
    ['als zweites Ticket im Betreff', { 'src/fuenf.ts': 'export {}\n' }, 'kasse/04 und kasse/05 gemergt'],
    ['als bloße Zahl daneben', { 'src/fuenf.ts': 'export {}\n' }, 'kasse/04 und 05 in den Umbau gemergt']
  ])('findet ein Paket ohne eingetragenen Commit in Git: %s', (_, files, message) => {
    const { at } = cutWith(GREEN)
    const commit = at.commit(files, message)
    greenOn(at, commit)
    lead(at, withFree(commit, { id: 'drucker', started: true, tickets: ['kasse/05'] }))
    const { exit, result, of } = look(at, commit, ['--laufdateien'])
    expect([exit, result]).toEqual([1, 'nicht bestanden'])
    expect(of('Paket drucker')[0]).toMatchObject({
      state: 'nicht bestanden',
      text: expect.stringMatching(
        /^kasse\/05 steckt im Schnitt, die Laufdatei nennt keinen Commit des Pakets(?:; Commits: |$)/
      )
    })
    expect(of('Offene P0 und P1')[0]).toMatchObject({ state: 'nicht bestanden', text: 'P0 K2 Bon weg' })
  })

  it.each([
    'feat: kasse/05 gebaut',
    'Bon und kasse/05 fertig',
    'Ausdruck\n\nBringt kasse/05.',
    "Merge branch 'pr-12/befunde-kasse-05' into pr-12/stand",
    "Merge branch 'pr-12/stand' into pr-12/kasse-05"
  ])('sagt „nicht geprüft“, wenn ein Commit das Ticket nur nennt und ein P0 daran hängt: %s', (message) => {
    const { at } = cutWith(GREEN)
    const commit = at.commit({ 'src/fuenf.ts': 'export {}\n' }, message)
    greenOn(at, commit)
    const content = withFree(commit, { id: 'drucker', started: true, tickets: ['kasse/05'] })
    lead(at, content)
    const held = look(at, commit, ['--laufdateien'])
    expect(held.exit).toBe(1)
    expect(held.of('Paket drucker')[0]).toMatchObject({
      state: 'nicht geprüft',
      text: expect.stringMatching(
        /^Commits im Schnitt nennen kasse\/05; ob es damit gebaut ist, ist nicht zu sehen; Commits: [0-9a-f]{10}\./
      )
    })
    at.git('branch', '-D', 'factory/kasse/art-director')
    lead(at, { ...content, findings: [] })
    expect(look(at, commit, ['--laufdateien']).of('Nicht in diesem Commit')[0]?.text).toBe(
      'drucker (Commits im Schnitt nennen kasse/05)'
    )
  })

  it.each([
    ['kasse/05-bon gemergt', 'kasse/05-rabatt', [], 'bestanden'],
    ["Merge branch 'pr-12/kasse-05-bon' into pr-12/stand", 'kasse/05-rabatt', [], 'bestanden'],
    ['kasse/05-rabatt gemergt', 'kasse/05-rabatt', ['nicht bestanden'], 'nicht bestanden'],
    ['kasse/05 gemergt', 'kasse/05-rabatt', ['nicht geprüft'], 'nicht bestanden'],
    ['kasse/05-bon gemergt', 'kasse/05', ['nicht geprüft'], 'nicht bestanden']
  ])('unterscheidet zwei Tickets mit derselben Nummer: „%s“, das Paket nennt %s', (message, ticket, states, result) => {
    const { at } = cutWith(GREEN)
    at.commit(
      { '.scratch/kasse/issues/05-bon.md': '# Bon\n', '.scratch/kasse/issues/05-rabatt.md': '# Rabatt\n' },
      'Tickets'
    )
    const commit = at.commit({ 'src/fuenf.ts': 'export {}\n' }, message)
    greenOn(at, commit)
    lead(at, withFree(commit, { id: 'drucker', started: true, tickets: [ticket] }))
    const cut = look(at, commit, ['--laufdateien'])
    expect([cut.of('Paket drucker').map(({ state }) => state), cut.result]).toEqual([states, result])
  })

  it('liest die Stufe nur aus der gemeinten Datei, wenn zwei Tickets eine Nummer tragen', () => {
    const { at } = cutWith(GREEN)
    const commit = at.commit(
      {
        '.scratch/kasse/issues/05-bon.md': '---\nstage: verify\n---\n\n# Bon\n',
        '.scratch/kasse/issues/05-rabatt.md': '# Rabatt\n'
      },
      'Tickets'
    )
    greenOn(at, commit)
    const stateOf = (ticket: string) => {
      lead(at, withFree(commit, { id: 'drucker', tickets: [ticket] }))
      const [found] = look(at, commit, ['--laufdateien']).of('Paket drucker')
      at.git('branch', '-D', 'factory/kasse/art-director')
      return found?.state
    }
    expect(['kasse/05-bon', 'kasse/05-rabatt', 'kasse/05'].map(stateOf)).toEqual([
      'nicht bestanden',
      undefined,
      'nicht geprüft'
    ])
  })

  it('findet das Ticket auch in einem Merge, der über einen anderen Stand hineinkam', () => {
    const { at } = cutWith(GREEN)
    at.git('switch', '-q', '-c', 'pr-12/kasse-05')
    at.commit({ 'src/fuenf.ts': 'export {}\n' }, 'Bon')
    at.git('switch', '-q', '-c', 'pr-12/stand-m2', 'pr-12/stand')
    at.commit({ 'src/zwei.ts': 'export {}\n' }, 'zwei')
    const say = (from: string, message: string) =>
      at.git('-c', 'user.name=t', '-c', 'user.email=t@t', 'merge', '-q', '--no-ff', '-m', message, from)
    say('pr-12/kasse-05', 'kasse/05 gemergt')
    at.git('switch', '-q', 'pr-12/stand')
    say('pr-12/stand-m2', 'Stand m2 dazu')
    const commit = at.git('rev-parse', 'HEAD')
    greenOn(at, commit)
    lead(at, withFree(commit, { id: 'drucker', tickets: [{ id: 'kasse/5', merges: [] }] }))
    expect(look(at, commit, ['--laufdateien']).of('Paket drucker')[0]?.state).toBe('nicht bestanden')
  })

  it('sagt „nicht geprüft“ zu einem Paket ohne Commit und Ticket, und zählt nachgetragenen Tickettext nicht als gebaut', () => {
    const { at } = cutWith(GREEN)
    const commit = at.commit({ '.scratch/kasse/issues/05-bon.md': '# Bon drucken\n' }, 'kasse/05: Ticket')
    greenOn(at, commit)
    lead(at, withFree(commit, { id: 'drucker', started: true, tickets: ['kasse/05'] }))
    const later = look(at, commit, ['--laufdateien'])
    expect([later.result, later.of('Nicht in diesem Commit')[0]?.text]).toEqual([
      'bestanden',
      'drucker (1 P0 oder P1 offen: P0 K2)'
    ])
    at.git('branch', '-D', 'factory/kasse/art-director')
    lead(at, { ...withFree(commit, { id: 'drucker', started: true }), findings: [] })
    const { exit, result, of } = look(at, commit, ['--laufdateien'])
    expect([exit, result, of('Paket drucker')[0]?.state]).toEqual([1, 'unvollständig', 'nicht geprüft'])
  })

  const HELD = { id: 'drucker', started: true, tickets: ['kasse/05'] }
  const CODE = { 'src/fuenf.ts': 'export {}\n' }
  /** Der Schnitt nach einem Commit mit diesem Betreff; an `pack` hängt der P0 „K2“, außer `more` sagt es anders. */
  const after = (
    message: string,
    files: Record<string, string>,
    pack: object,
    more: object | ((commit: string) => object) = {}
  ) => {
    const { at } = cutWith(GREEN)
    const commit = at.commit(files, message)
    greenOn(at, commit)
    lead(at, { ...withFree(commit, { id: 'drucker', ...pack }), ...(typeof more === 'function' ? more(commit) : more) })
    const cut = look(at, commit, ['--laufdateien'])
    return { ...cut, pack: cut.of('Paket drucker')[0], beyond: cut.of('Nicht in diesem Commit')[0]?.text }
  }

  it.each(['kasse/04–06 gemergt', 'kasse/04 bis kasse/06 gemergt', 'kasse/04/05 gemergt', 'Kasse/05', 'kasse/04; 05'])(
    'liest übliche Schreibweisen: %s',
    (message) => {
      expect(after(message, CODE, HELD)).toMatchObject({
        result: 'nicht bestanden',
        pack: { state: 'nicht bestanden' }
      })
    }
  )

  it.each([
    ['04, 05 und 06 gemergt', /nennen kasse\/05;/],
    ['K1 bis 3 in den Umbau gemergt', /nennen K2;/],
    ["Merge branch 'pr-12/drucker'", /nennt drucker;/],
    ["Merge branch 'pr-12/drucker/2'", /nennt drucker;/],
    ["Merge branch 'pr-12/drucker/2-nachtrag'", /nennt drucker;/],
    ["Merge branch 'pr-12/drucker/2026-12-25'", /nennt drucker;/],
    ['drucker/2 gemergt', /nennt drucker;/],
    ['Bon drucken (#12)', /bringt einen Pull Request, der kein Ticket nennt/],
    ['Merge pull request #12 from wer/bon-2', /bringt einen Pull Request, der kein Ticket nennt/],
    ['Umstieg auf node/24 (#12)', /bringt einen Pull Request, der kein Ticket nennt/],
    ['Bon drucken (#12)\n\nSiehe docs/2 und kasse/04.', /bringt einen Pull Request, der kein Ticket nennt/],
    ['K2/K3 in den Umbau gemergt', /nennen K2;/],
    ['K1-3 gemergt', /nennen K2;/],
    ['drucker gemergt', /nennt drucker;/],
    ['fix(ci): Drucker', /nennt drucker;/],
    ['kasse/04 (Bon) und 05 (Storno) gemergt', /nennen kasse\/05;/],
    ['kasse/04, dann 05', /nennen kasse\/05;/],
    ['kasse 05 gemergt', /nennen kasse\/05;/]
  ])('sagt „nicht geprüft“ zu einem offenen P0, wenn offen bleibt, ob das Paket darin ist: %s', (message, text) => {
    const { exit, pack } = after(message, CODE, HELD)
    expect([exit, pack]).toEqual([
      1,
      expect.objectContaining({ state: 'nicht geprüft', text: expect.stringMatching(text) })
    ])
    expect(after(message, CODE, HELD, { findings: [] }).result).toBe('bestanden')
  })

  it('hält ein Paket mit offenem P0 nicht auf, wenn der Pull Request ein anderes Ticket nennt', () => {
    expect(after('Bon drucken, kasse/04 (#12)', CODE, HELD).result).toBe('bestanden')
  })

  it.each([
    ['kasse/05 gemergt', 'docs/a.md'],
    ['kasse/05: Skill', '.claude/skills/factory/SKILL.md']
  ])('übergeht einen Merge nicht, der nur Text außerhalb von .scratch/ ändert: %s, %s', (message, file) => {
    expect(after(message, { [file]: '# Text\n' }, HELD)).toMatchObject({
      result: 'nicht bestanden',
      pack: { state: 'nicht geprüft', text: expect.stringContaining('nennen kasse/05') }
    })
    expect(after(message, { [file]: '# Text\n' }, HELD, { findings: [] }).beyond).toContain('nennen kasse/05')
    expect(after(message, { '.scratch/kasse/plan.md': '# Plan\n' }, HELD).result).toBe('bestanden')
  })

  it.each(['.claude/skills/x/SKILL.md', 'docs/b.md'])(
    'übergeht einen Pull Request ohne Ticket nicht, der nur Text ändert: %s',
    (file) => {
      for (const message of ['Skill verbessert (#12)', 'Merge pull request #12 from wer/skill'])
        expect(after(message, { [file]: '# Text\n' }, HELD).pack?.state).toBe('nicht geprüft')
    }
  )

  it('erkennt am Stand, dass es ein Ticket nicht gibt', () => {
    const files = { ...CODE, '.scratch/kasse/issues/04-bon.md': '# Bon\n' }
    expect(after('Bon, kasse/04 (#12)', files, HELD).result).toBe('bestanden')
    expect(after('Bon, kasse/09 (#12)', files, HELD).pack?.state).toBe('nicht geprüft')
  })

  describe('mit einem Commit außerhalb des Schnitts, etwa dem vor einem Squash', () => {
    /** Wie `after`, das Paket nennt aber einen Commit auf einem anderen Branch. */
    const stale = (message: string, pack: object, more: object = {}) => {
      const { at } = cutWith(GREEN)
      at.git('switch', '-q', '-c', 'pr-12/alt')
      const old = at.commit({ 'src/alt.ts': 'export {}\n' }, 'Bon')
      at.git('switch', '-q', 'pr-12/stand')
      const commit = at.commit(CODE, message)
      greenOn(at, commit)
      lead(at, { ...withFree(commit, { id: 'drucker', commit: old, ...pack }), ...more })
      return look(at, commit, ['--laufdateien'])
    }

    it.each([
      ["Merge branch 'pr-12/drucker'", { cutNote: 'außerhalb' }],
      ["Merge branch 'pr-12/drucker'", { tickets: ['kasse/05'] }],
      ["Merge branch 'pr-12/drucker/2'", { tickets: ['kasse/05'] }],
      ['Bon drucken (#12)', { tickets: ['kasse/05'] }]
    ])('sucht es bei offenem P0 trotzdem in Git: %s, %j', (message, pack) => {
      expect(stale(message, pack).of('Paket drucker')[0]?.state).toBe('nicht geprüft')
    })

    it('verlangt sonst keinen Eintrag, außer es hat kein Ticket und sein Branch steckt darin', () => {
      const none = { findings: [] }
      expect(stale('Bon drucken', {}, none).result).toBe('bestanden')
      expect(stale("Merge branch 'pr-12/drucker-2'", {}, none).result).toBe('bestanden')
      for (const branch of ['pr-12/drucker', 'pr-12/drucker/2'])
        expect(stale(`Merge branch '${branch}'`, {}, none).of('Paket drucker')[0]?.state).toBe('nicht geprüft')
    })
  })

  describe('mit einem Eintrag von Hand', () => {
    it('sagt neben Tickets, dass er nicht zählt', () => {
      expect(after('Bon', CODE, { ...HELD, cutNote: 'außerhalb' }).beyond).toBe(
        'drucker (1 P0 oder P1 offen: P0 K2; der Eintrag „außerhalb“ zählt nicht, das Paket hat Tickets)'
      )
    })

    it.each([
      [{ cutNote: 'ohne Ticket' }, 'laut Eintrag ohne Ticket; laut Laufdatei nicht begonnen'],
      [{ cutNote: 'ohne Ticket', started: false }, 'laut Eintrag ohne Ticket; laut Laufdatei nicht begonnen'],
      [{ cutNote: 'außerhalb' }, 'laut Eintrag außerhalb'],
      [{ cutNote: 'außerhalb', started: true }, 'laut Eintrag außerhalb']
    ])('glaubt ihn und nennt es im Hinweis: %j', (pack, text) => {
      const { exit, beyond } = after('Bon', CODE, pack, { findings: [] })
      expect([exit, beyond]).toEqual([0, `drucker (${text})`])
    })

    it.each([
      { started: true },
      { review: { verdict: 'hält', commit: 'abc1234' } },
      { release: { commit: 'abc1234', product: 'frei' } },
      { delivered: 'abc1234' }
    ])('glaubt „ohne Ticket“ nicht mehr, sobald das Paket begonnen ist: %j', (sign) => {
      const { at } = cutWith(GREEN)
      at.git('switch', '-q', '-c', 'pr-12/alt')
      const old = at.commit({ 'src/alt.ts': 'export {}\n' }, 'Bon')
      at.git('switch', '-q', 'pr-12/stand')
      const commit = at.commit(CODE, 'Bon')
      greenOn(at, commit)
      const pack = JSON.parse(
        JSON.stringify({ id: 'drucker', cutNote: 'ohne Ticket', ...sign }).replace('abc1234', old)
      )
      lead(at, { ...withFree(commit, pack), findings: [] })
      const { exit, result, of } = look(at, commit, ['--laufdateien'])
      expect([exit, result]).toEqual([1, 'unvollständig'])
      expect(of('Paket drucker')[0]).toMatchObject({
        state: 'nicht geprüft',
        text: expect.stringMatching(/begonnen.*Trag seinen Commit ein.*außerhalb/)
      })
    })

    it.each([
      { id: 'K7', severity: 'P1', state: 'erledigt' },
      { id: 'K7', severity: 'P2', state: 'offen' }
    ])('glaubt „ohne Ticket“ nicht, wenn es einen Befund daran gibt oder gab: %j', (finding) => {
      // Erledigt ist er im Schnitt nur, wenn seine Behebung darin steckt.
      const on = (id: string) => (commit: string) => ({
        findings: [{ ...finding, package: id, title: 'Bon schief', commit }]
      })
      expect(after('drucker gemergt', CODE, { cutNote: 'ohne Ticket' }, on('drucker'))).toMatchObject({
        result: 'unvollständig',
        pack: { state: 'nicht geprüft', text: expect.stringContaining('das Paket ist begonnen') }
      })
      expect(after('Bon', CODE, { cutNote: 'ohne Ticket' }, on('offline')).result).toBe('bestanden')
    })

    it('hält ein Paket weiter für begonnen, wenn ein späterer Eintrag started:false sagt', () => {
      const { at, commit } = cutWith(GREEN)
      const { packages } = withFree(commit, { id: 'drucker', cutNote: 'ohne Ticket', started: true })
      lead(at, { packages: [...packages, { id: 'drucker', started: false }] })
      expect(look(at, commit, ['--laufdateien']).of('Paket drucker')[0]?.state).toBe('nicht geprüft')
    })

    it.each([
      ['bon-druck', "Merge branch 'pr-12/bon-druck/2'"],
      ['bon-druck', 'Merge pull request #12 from wer/bon-druck/2'],
      ['drucker', "Merge branch 'pr-12/drucker/2'"]
    ])(
      'zählt er nicht, wenn ein Branch `<paket>/<nummer>` darin steckt und kein solches Ticket: %s, %s',
      (id, message) => {
        const { result, of } = after(message, CODE, { id, cutNote: 'außerhalb' }, { findings: [] })
        expect([result, of(`Paket ${id}`)[0]?.state]).toEqual(['unvollständig', 'nicht geprüft'])
      }
    )

    describe('an einem Paket, das wie ein Bereich heißt', () => {
      const id = 'geteilte-domaene'
      /** Mit den Tickets, die die Betreffe nennen. */
      const AREA = {
        ...CODE,
        [`.scratch/${id}/issues/13-ports.md`]: '# Ports\n',
        [`.scratch/${id}/issues/14-rest.md`]: '# Rest\n'
      }
      const outside = { id, cutNote: 'außerhalb', started: true }
      const none = { findings: [] }

      it.each([`${id}/13: Ports`, `${id}/{13,14} gemergt`, `${id}/13-ports und 14`, `Merge branch 'pr-12/${id}/13'`])(
        'zählt er, wenn nur Tickets des Bereichs genannt sind: %s',
        (message) => {
          const { exit, beyond } = after(message, AREA, outside, none)
          expect([exit, beyond]).toEqual([0, `${id} (laut Eintrag außerhalb)`])
        }
      )

      it.each([`Merge branch 'pr-12/${id}'`, `${id}/13 und ${id} gemergt`])(
        'zählt er nicht, wenn das Paket selbst genannt ist: %s',
        (message) => {
          const { exit, of } = after(message, AREA, outside, none)
          expect([exit, of(`Paket ${id}`)[0]?.state]).toEqual([1, 'nicht geprüft'])
        }
      )

      it('rutscht ohne Tickets und ohne Eintrag nicht durch, wenn sein Commit außerhalb liegt', () => {
        const { at } = cutWith(GREEN)
        at.git('switch', '-q', '-c', 'pr-12/alt')
        const old = at.commit({ 'src/alt.ts': 'export {}\n' }, 'Ports')
        at.git('switch', '-q', 'pr-12/stand')
        const commit = at.commit(AREA, `${id}/13: Ports`)
        greenOn(at, commit)
        const judged = (pack: object, more: object = none) => {
          lead(at, { ...withFree(commit, { id, commit: old, ...pack }), ...more })
          const [found] = look(at, commit, ['--laufdateien']).of(`Paket ${id}`)
          at.git('branch', '-D', 'factory/kasse/art-director')
          return found
        }
        expect(judged({})).toMatchObject({
          state: 'nicht geprüft',
          text: expect.stringMatching(/nennt Tickets aus geteilte-domaene.*Trag seine Tickets ein/)
        })
        expect(judged({ cutNote: 'ohne Ticket' })?.state).toBe('nicht geprüft')
        expect(judged({ cutNote: 'außerhalb' })).toBeUndefined()
        expect(judged({ cutNote: 'außerhalb' }, {})?.state).toBe('nicht geprüft')
        expect(judged({ tickets: [`${id}/12`] }, {})).toBeUndefined()
        expect(judged({ tickets: [`${id}/13`] })?.state).toBe('nicht bestanden')
      })
    })

    it('verdeckt damit keinen offenen P0', () => {
      const { exit, pack, of } = after('Bon', CODE, { cutNote: 'außerhalb' })
      expect([exit, pack]).toEqual([
        1,
        expect.objectContaining({ state: 'nicht geprüft', text: expect.stringContaining('zählt nicht') })
      ])
      expect(of('Offene P0 und P1')[0]).toMatchObject({ state: 'nicht bestanden', text: 'P0 K2 Bon weg' })
    })

    it('zählt nicht, wenn Git das Ticket oder den Branch des Pakets im Schnitt findet', () => {
      const cutNote = 'außerhalb'
      expect(after('kasse/05 gemergt', CODE, { ...HELD, cutNote }, { findings: [] }).pack?.state).toBe(
        'nicht bestanden'
      )
      const branch = after("Merge branch 'pr-12/drucker'", CODE, { cutNote }, { findings: [] })
      expect(branch.pack?.state).toBe('nicht geprüft')
    })

    it('zählt nicht, wenn ein Commit des Pakets im Schnitt steckt', () => {
      const { at, commit } = cutWith(GREEN)
      lead(at, withFree(commit, { id: 'drucker', commit, cutNote: 'außerhalb' }))
      const { of } = look(at, commit, ['--laufdateien'])
      expect(of('Paket drucker')[0]).toMatchObject({ state: 'nicht bestanden', text: 'ohne Urteil des Reviews' })
      expect(of('Offene P0 und P1')[0]?.state).toBe('nicht bestanden')
    })
  })
})
