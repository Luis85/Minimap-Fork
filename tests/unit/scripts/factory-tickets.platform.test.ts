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
      text: 'kasse/05 steckt im Schnitt, die Laufdatei nennt keinen Commit des Pakets'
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
      text: 'Commits im Schnitt nennen kasse/05; ob es damit gebaut ist, ist nicht zu sehen'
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
      'drucker (1 P0 oder P1 offen)'
    ])
    at.git('branch', '-D', 'factory/kasse/art-director')
    lead(at, { ...withFree(commit, { id: 'drucker', started: true }), findings: [] })
    const { exit, result, of } = look(at, commit, ['--laufdateien'])
    expect([exit, result, of('Paket drucker')[0]?.state]).toEqual([1, 'unvollständig', 'nicht geprüft'])
  })
})
