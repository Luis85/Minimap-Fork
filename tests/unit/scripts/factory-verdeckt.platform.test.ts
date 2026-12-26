// Code ohne Paket, den der letzte Stand allein nicht verrät: Die Nummer trug damals ein zweites Ticket (FACTORY-75), oder ein Merge,
// der nur Dokumente bringt, hat ihn unterwegs verworfen (FACTORY-77). Wie factory-schnitt.platform.test.ts nur unter POSIX.
import { describe, expect, it } from 'vitest'
import { CODE, cutWith, free, GREEN, greenOn, lead, look, merging, OPEN, three } from './factory-schnitt.testutil.ts'

const [BON, RABATT] = ['05-bon', '05-rabatt'].map((name) => `.scratch/kasse/issues/${name}.md`) as [string, string]
/** Lang genug, dass Git eine umbenannte Datei wiedererkennt. */
const TEXT = (name: string) => `# ${name}\n\n${Array.from({ length: 20 }, (_, nth) => `${name} ${nth}\n`).join('')}`

/** Ein Stand, der mit einem freien Commit beginnt; `judge` prüft seine Spitze mit einem Paket, das für sie frei ist. */
function numbering() {
  const { at } = cutWith(GREEN)
  const id = ['-c', 'user.name=t', '-c', 'user.email=t@t']
  const git = (message: string, ...change: string[]): void => {
    at.git(...change)
    at.git(...id, 'commit', '-q', '--amend', '--no-edit', '-m', message)
  }
  /** Ändert Tickets in einem eigenen Commit. */
  const change = (message: string, ...commands: string[][]): void => {
    at.commit({ 'docs/notiz.md': `${message}\n` }, message)
    for (const command of commands) git(message, ...command)
  }
  const judge = (tickets: string[]) => {
    const tip = at.commit(CODE('spitze'), 'Danach')
    greenOn(at, tip)
    lead(at, {
      packages: [
        { id: 'bon', tickets, commit: tip, review: free(tip) },
        { id: 'rest', commit: tip, review: free(tip) }
      ]
    })
    const { result, of } = look(at, tip, ['--laufdateien'])
    return { result, open: of(OPEN)[0]?.text }
  }
  return { at, change, judge }
}

describe.skipIf(process.platform === 'win32')('Verdeckter Code ohne Paket', { timeout: 120_000 }, () => {
  describe('Trug zwischen Basis und Schnitt ein zweites Ticket die Nummer', () => {
    it.each<[string, string[]]>([
      ['umnummeriert', ['mv', RABATT, RABATT.replace('05-', '08-')]],
      ['gelöscht', ['rm', '-q', RABATT]]
    ])('gehört Code, der nur sie nennt, zu keinem Paket, auch wenn es danach %s wurde', (_, command) => {
      const { at, change, judge } = numbering()
      const merged = at.commit(
        { ...CODE('rabatt'), [BON]: TEXT('Bon'), [RABATT]: TEXT('Rabatt') },
        'kasse/05 in stand gemergt'
      )
      change('Tickets aufgeräumt', command)
      expect(judge(['kasse/05-bon'])).toEqual({
        result: 'unvollständig',
        open: expect.stringContaining(`kein Paket nennt ${merged.slice(0, 10)} „kasse/05 in stand gemergt“. `)
      })
    })

    it.each<[string, string[]]>([
      ['umnummeriert', ['mv', RABATT, RABATT.replace('05-', '08-')]],
      ['gelöscht', ['rm', '-q', RABATT]]
    ])('zählt es auch, wenn es nur auf einem gemergten Branch so hieß und noch dort %s wurde', (_, command) => {
      const { at, first, merge, judge } = merging()
      at.git('switch', '-q', '-c', 'kasse-05', first)
      at.commit({ ...CODE('rabatt'), [RABATT]: TEXT('Rabatt') }, 'Rabatt')
      at.commit({ 'docs/notiz.md': 'Umnummeriert\n' }, 'Umnummeriert')
      at.git(...command)
      at.git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--amend', '--no-edit')
      at.git('switch', '-q', 'pr-12/stand')
      at.commit({ [BON]: TEXT('Bon') }, 'Ticket')
      const cut = merge('kasse-05', "Merge branch 'kasse-05'")
      const bon = { id: 'bon', tickets: ['kasse/05-bon'], cutReview: free(cut) }
      expect(judge(bon).open).toContain(cut.slice(0, 10))
    })
  })

  it('stört es nicht, wenn das Ticket danach nur einen anderen Namen bekam', () => {
    const { at, change, judge } = numbering()
    at.commit({ ...CODE('bon'), [BON]: TEXT('Bon') }, 'kasse/05 in stand gemergt')
    change('Ticket umbenannt', ['mv', BON, BON.replace('bon', 'bon-drucken')])
    expect(judge(['kasse/05-bon-drucken'])).toEqual({ result: 'bestanden', open: undefined })
  })

  it('hält an, wenn es danach anders hieß und ein neues Ticket seinen alten Namen bekam', () => {
    const { at, change, judge } = numbering()
    const merged = at.commit({ ...CODE('rabatt'), [RABATT]: TEXT('Rabatt') }, 'kasse/05 in stand gemergt')
    change('Ticket umbenannt', ['mv', RABATT, BON])
    at.commit({ [RABATT]: '# Ein neues Ticket\n' }, 'Neues Ticket')
    expect(judge(['kasse/05-bon']).open).toContain(merged.slice(0, 10))
  })

  it('hält an, wenn ein anderes Ticket es unter derselben Nummer ablöste, davor und danach', () => {
    const { at, change, judge } = numbering()
    const before = at.commit({ ...CODE('rabatt'), [RABATT]: TEXT('Rabatt') }, 'kasse/05: Rabatt')
    at.write(BON, TEXT('Bon'))
    change('Neu geschnitten', ['rm', '-q', RABATT])
    const after = at.commit(CODE('bon'), 'kasse/05: Bon')
    const { open } = judge(['kasse/05-bon'])
    expect(open).toContain(before.slice(0, 10))
    expect(open).toContain(after.slice(0, 10))
  })

  it('hält an, wenn die Datei zwar umbenannt, aber zu einem Zehntel oder mehr umgeschrieben wurde', () => {
    const { at, change, judge } = numbering()
    const merged = at.commit({ ...CODE('rabatt'), [RABATT]: TEXT('Rabatt') }, 'kasse/05 in stand gemergt')
    at.write(BON, TEXT('Rabatt').replaceAll(/Rabatt 1\d$/gmu, 'Bon'))
    change('Neu geschnitten', ['rm', '-q', RABATT])
    expect(judge(['kasse/05-bon']).open).toContain(merged.slice(0, 10))
  })

  it.each(["Merge branch 'kasse-05'", 'kasse/05 in stand gemergt'])(
    'hält an, wenn der Branch älter ist als die Ablösung: %s',
    (message) => {
      const { at, merge, judge } = merging()
      at.commit({ [RABATT]: TEXT('Rabatt') }, 'Ticket')
      at.git('switch', '-q', '-c', 'kasse-05')
      at.commit(CODE('rabatt'), 'Rabatt gebaut')
      at.git('switch', '-q', 'pr-12/stand')
      at.git('rm', '-q', RABATT)
      at.commit({ [BON]: TEXT('Bon'), [RABATT.replace('05-', '08-')]: '# Rabatt, neu gefasst\n' }, 'Neu geschnitten')
      const cut = merge('kasse-05', message)
      const { result, open } = judge({ id: 'bon', tickets: ['kasse/05-bon'], cutReview: free(cut) })
      expect(result).toBe('unvollständig')
      expect(open).toContain(cut.slice(0, 10))
    }
  )

  it.each(['kasse/05 in stand gemergt', "Merge branch 'kasse-05-befunde'"])(
    'gehört er einem Paket, das alle Tickets mit der Nummer trägt: %s',
    (message) => {
      const { first, loose } = three(message, { ...CODE('rabatt'), [BON]: TEXT('Bon'), [RABATT]: TEXT('Rabatt') })
      expect(loose({ tickets: ['kasse/05-bon', 'kasse/05-rabatt'] }).of(OPEN)).toEqual([])
      expect(loose({ tickets: ['kasse/05-bon'] }).of(OPEN)[0]?.text).toContain(
        'Tragen mehrere Tickets die Nummer im Betreff, hilft nur merges.'
      )
      // Auf zwei Pakete verteilt bleibt offen, welches Urteil ihn deckt.
      const [bon, rabatt] = ['bon', 'rabatt'].map((id) => ({ id, tickets: [`kasse/05-${id}`] }))
      const split = loose({}, { packages: [{ id: 'erstes', commit: first, review: free(first) }, bon, rabatt] })
      expect(split.of(OPEN)).toHaveLength(1)
    }
  )

  describe('Ein Merge, der nur Dokumente bringt', () => {
    /** `sammel` holt den geprüften Branch `druck`, ohne dass davon Code übrig bleibt, und der Stand holt `sammel`. */
    const dropping = (drop: (at: ReturnType<typeof merging>, druck: string) => string, file = 'docs/plan.md') => {
      const all = merging()
      const [druck = ''] = all.branch('druck', 'Druck')
      all.at.git('switch', '-q', '-c', 'sammel', all.first)
      all.at.commit({ [file]: '# Plan\n' }, 'Plan')
      const dropped = drop(all, druck)
      all.at.git('switch', '-q', 'pr-12/stand')
      return { ...all, dropped, pack: { id: 'druck', commit: druck, review: free(druck) } }
    }

    it.each<[string, Parameters<typeof dropping>[0], string]>([
      ['beim Mergen', ({ merge }) => merge('druck', 'Stand geholt', {}, ['-s', 'ours']), 'docs/plan.md'],
      [
        'beim Mergen, auch unter einem Merge nur mit Tickets,',
        ({ merge }) => merge('druck', 'Stand geholt', {}, ['-s', 'ours']),
        '.scratch/kasse/plan.md'
      ],
      [
        'danach',
        ({ at, merge }) => {
          merge('druck', 'Stand geholt')
          at.git('-c', 'user.name=t', '-c', 'user.email=t@t', 'revert', '-m', '1', '--no-edit', 'HEAD')
          return at.git('rev-parse', 'HEAD')
        },
        'docs/plan.md'
      ]
    ])('hält auf, wenn sein Branch geprüften Code %s verwarf, und nennt die Stelle', (_, drop, file) => {
      const { merge, judge, dropped, pack } = dropping(drop, file)
      const cut = merge('sammel', 'Plan gemergt')
      const { result, open } = judge(pack)
      expect(result).toBe('unvollständig')
      expect(open).toContain(`kein Paket nennt ${cut.slice(0, 10)} „Plan gemergt“ (darin ${dropped.slice(0, 10)} „`)
      const plan = { id: 'plan', tickets: [{ id: 'kasse/07', merges: [dropped] }], cutReview: free(cut) }
      expect(judge(pack, plan).open).toBeUndefined()
    })

    it('hält nicht auf, wenn sein Branch den Stand holte und dabei nur in einem Dokument einen Konflikt löste', () => {
      const { at, first, merge, judge } = merging()
      at.git('switch', '-q', '-c', 'plan', first)
      at.commit({ 'docs/plan.md': '# Neu\n' }, 'Plan')
      at.git('switch', '-q', 'pr-12/stand')
      const bon = at.commit({ ...CODE('bon'), 'docs/plan.md': '# Alt\n' }, 'Bon')
      at.git('switch', '-q', 'plan')
      merge('pr-12/stand', 'Stand geholt', { 'docs/plan.md': '# Beides\n' }, ['-X', 'ours'])
      at.git('switch', '-q', 'pr-12/stand')
      merge('plan', 'Plan gemergt')
      expect(judge({ id: 'bon', commit: bon, review: free(bon) })).toMatchObject({
        result: 'bestanden',
        open: undefined
      })
    })
  })
})
