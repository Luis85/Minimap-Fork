/** Die Prüfsummen im Spiegel sind an die Akte und ihren Pull Request gebunden (native-pull-requests/36). */
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { bodyText, readBody } from '@src/shared/record-body'
import { addLine, syncedBody } from '@scripts/lib/pr-record.mjs'
import { countOf } from '../shared/record-headings.testutil'

const mirror = '## Kommentare auf GitHub'
const target = { id: 'hier', url: 'https://github.com/o/r/pull/7', number: 7 }
const origin = 'Text\n\n## Übergaben\n\n- Eigen'

function sync(text: string, lines: string[], source = target, body = 'Text') {
  const comments = lines.map((body) => ({ author: { login: 'kim' }, body, createdAt: '2026-12-22' }))
  const pr = { body, comments, url: source.url, number: source.number }
  return bodyText(syncedBody(readBody(text, undefined, source.id), pr, (rest) => rest))
}

it.each([
  ['Kennung', { ...target, id: 'andere' }],
  ['Projekt', { ...target, url: 'https://github.com/a/b/pull/7' }]
] as const)('bewahrt einen längeren Spiegel bei abweichendem Feld „%s“', (_kind, source) => {
  const copied = sync(origin, ['Kopie eins', 'Kopie zwei'], source).split(mirror)[1]!.trim()
  const real = sync(origin, ['Aktuell'])
  let text = real.replace(mirror, mirror + '\n\n' + copied)
  for (const lines of [['Aktuell'], ['Änderung'], [], [], ['Aktuell']]) {
    text = sync(text, lines)
    expect(countOf(text, copied)).toBe(1)
    expect(countOf(text, mirror)).toBe(1)
    expect(countOf(text, 'Aktuell')).toBe(lines.includes('Aktuell') ? 1 : 0)
    expect(countOf(text, 'Änderung')).toBe(lines.includes('Änderung') ? 1 : 0)
    expect(sync(text, lines)).toBe(text)
  }
})

it.each([{ initial: [] }, { initial: ['Start'] }])(
  'nutzt denselben lokalen Spiegel wieder, am Anfang $initial',
  ({ initial }) => {
    const note = mirror + '\n\n- Meine Zeile'
    const common = 'Text\n\n' + note
    let text = sync(common, initial)
    const steps: [string, string[]][] = [
      [common, ['Neu']],
      ['Andere', ['Geändert']],
      ['Anfang\n\n' + note, ['Wieder']],
      ['Andere', []],
      [common, []],
      ['Andere', ['Geändert']],
      ['Andere', []]
    ]
    for (const [body, lines] of steps) {
      text = sync(text, lines, target, body)
      expect(sync(text, lines, target, body)).toBe(text)
      expect(readBody(text, undefined, target.id).description).toBe(body)
      expect(countOf(text, '- Meine Zeile')).toBe(1)
      if (!body.includes(mirror)) expect(countOf(text, mirror)).toBe(1)
      for (const label of ['Start', 'Neu', 'Geändert', 'Wieder'])
        expect(countOf(text, label)).toBe(lines.includes(label) ? 1 : 0)
    }
  }
)

it('erneuert bei einem vorangestellten fremden Abschnitt nur den eigenen Spiegel', () => {
  const other = { ...target, id: 'andere', url: 'https://github.com/x/y/pull/7' }
  const copied = mirror + sync(origin, ['Kopie eins', 'Kopie zwei'], other).split(mirror)[1]!
  const real = sync(origin, ['Aktuell'])
  let text = real.replace(mirror, copied + '\n\n' + mirror)
  for (const lines of [['Aktuell'], ['Änderung'], [], [], ['Aktuell']]) {
    text = sync(text, lines)
    expect(countOf(text, copied)).toBe(1)
    expect(countOf(text, 'Aktuell')).toBe(lines.includes('Aktuell') ? 1 : 0)
    expect(countOf(text, 'Änderung')).toBe(lines.includes('Änderung') ? 1 : 0)
    expect(sync(text, lines)).toBe(text)
  }
})

it.each(['--set', '--sync'])(
  'beachtet bei %s eine bereits mit der Beschreibung geteilte Mitarbeit',
  (mode) => {
    const dir = mkdtempSync(join(tmpdir(), 'minimap-mitarbeit-'))
    try {
      const folder = join(dir, '.minimap', 'pull-requests')
      mkdirSync(folder, { recursive: true })
      const file = join(folder, target.id + '.md')
      const head = 'schema_version: 3\nid: hier\ntitle: Titel\nstage: design\nbranch: x\nbase: main\ngithub: null'
      writeFileSync(file, '---\n' + head + '\n---\n\n# Titel\n\nText\n\n## Kommentare\n\n- Eigen\n')
      const run = (args: string[], body?: string) => {
        const input = {
          ...target,
          title: 'Titel',
          headRefName: 'x',
          baseRefName: 'main',
          state: 'OPEN',
          body,
          comments: []
        }
        const script = '.claude/skills/claim-pr/pr-record.mjs'
        execFileSync(process.execPath, [script, '--dir', dir, ...args], { input: body ? JSON.stringify(input) : '' })
        return readFileSync(file, 'utf8')
      }
      const add = ['--set', '--id', target.id, '--contributor', 'kim']
      const description = run(add).split('Stufe: design\n\n')[1]!.trim()
      run(['--sync'], description)
      if (mode === '--set') run(add)
      else run(['--sync', '--contributor', 'kim'], description)
      const next = run(['--sync'], 'Neu')
      expect(countOf(next, '## Mitarbeit')).toBe(1)
      expect(countOf(next, ' · kim')).toBe(1)
      expect(next).toContain('- Eigen')
    } finally {
      rmSync(dir, { recursive: true, force: true, maxRetries: 5 })
    }
  },
  60_000
)

it('erkennt nur die Zeile im geteilten Abschnitt als vorhandene Mitarbeit', () => {
  const section = '## Mitarbeit\n\n- kim'
  const original = readBody('Text\n\n' + section)
  const pr = { body: '- rae\n\n' + section }
  const next = syncedBody(original, pr, (rest, body) => {
    expect(addLine(rest, 'Mitarbeit', '- kim', body)).toBe(rest)
    return addLine(rest, 'Mitarbeit', '- rae', body)
  })
  expect(next.rest).toContain('- rae')
  expect(next.description).toBe(pr.body)
})

it('lässt den harten Markdown-Umbruch an der geteilten Zeile, auch beim Erneuern des Spiegels', () => {
  const shared = 'Text\n\n' + mirror + '\n\n- A'
  const other = '## Übergaben\n\n- Bleibt'
  const first = sync(shared + '  \n\n' + other, ['Eins'], target, shared)
  const next = sync(first, ['Zwei'])
  const cleared = sync(next, [])
  expect(next).toContain('- A  \n')
  expect(next).not.toContain('Eins')
  expect(cleared).not.toContain('Zwei')
  expect(cleared).toContain('- A  \n')
  expect(cleared).toContain(other)
  expect(sync(cleared, [])).toBe(cleared)
})

it('erneuert den in die Beschreibung kopierten Spiegel schon beim ersten Abgleich', () => {
  const original = 'Text\n\n' + mirror + '\n\nPrivat'
  const copied = sync(original, ['Alt'])
  const changed = sync(copied, ['Zwei'], target, copied)
  expect(readBody(changed, undefined, target.id).description).toBe(copied)
  expect(countOf(changed, 'Privat')).toBe(1)
  expect(sync(changed, ['Zwei'], target, copied)).toBe(changed)
  const cleared = sync(changed, [])
  expect(cleared).not.toContain('Zwei')
  expect(cleared).not.toContain('Alt')
  expect(cleared).toContain(original)
  expect(sync(cleared, [])).toBe(cleared)
})

it('findet die belegten Kommentarzeilen beiderseits eines eingefügten eigenen Abschnitts', () => {
  const original = sync(origin, ['Alt', 'Zwei'])
  const note = '## Notizen\n\n  Privat'
  const edited = original.replace('Alt\n', 'Alt\n' + note + '\n\n')
  const cleared = sync(edited, [])
  expect(cleared).toContain(note)
  expect(cleared).not.toContain('Zwei')
  expect(cleared).not.toContain('Alt')
  expect(sync(cleared, [])).toBe(cleared)
})

it('behält beim echten Abgleich eine eingerückte erste Überschrift mit und ohne ID-Zeile', () => {
  const dir = mkdtempSync(join(tmpdir(), 'minimap-einzug-'))
  try {
    const folder = join(dir, '.minimap', 'pull-requests')
    mkdirSync(folder, { recursive: true })
    const file = join(folder, target.id + '.md')
    const head = 'schema_version: 3\nid: hier\ntitle: Titel\nstage: design\nbranch: x\nbase: main\ngithub: null'
    const script = '.claude/skills/claim-pr/pr-record.mjs'
    const pr = { ...target, title: 'Neu', headRefName: 'x', baseRefName: 'main', state: 'OPEN', body: 'Text' }
    const note = '  ' + mirror + '\n\n  Privat  '
    const comment = { body: 'GitHub', author: { login: 'kim' }, createdAt: '2026-12-22' }
    for (const label of ['', '`hier` · Stufe: design\n\n']) {
      writeFileSync(
        file,
        '---\n' + head + '\n---\n\n   # Eigen\n\n' + label + 'Alt\n\n' + note + '\n\n ## Übergaben\n\nNotiz\n'
      )
      for (const comments of [[comment], []]) {
        execFileSync(process.execPath, [script, '--dir', dir, '--sync'], { input: JSON.stringify({ ...pr, comments }) })
        const text = readFileSync(file, 'utf8')
        expect(text.match(/^ {0,3}# .*/gm)).toEqual(['   # Eigen'])
        expect(text).toContain(note + '\n')
        expect(countOf(text, mirror)).toBe(1)
        expect(countOf(text, ' · GitHub')).toBe(comments.length)
        expect(text).toContain(' ## Übergaben\n\nNotiz')
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 })
  }
})

it('teilt die lokalen Abschnitte auch über neu hinzugekommene Kommentare hinweg', () => {
  const first = 'Text\n\n  ' + mirror + '\n\n- Zeile eins'
  const both = first + '  \n\n ## Zweite\n\n  Notiz'
  const local = both + '\n\n## Übergaben\n\n- Bleibt'
  const one = sync(local, ['Dazu'], target, first)
  const two = sync(one, ['Geändert'], target, both)
  expect(countOf(two, '- Zeile eins')).toBe(1)
  expect(countOf(two, '  Notiz')).toBe(1)
  expect(readBody(two, undefined, target.id).description).toBe(both)
  expect(sync(two, ['Geändert'], target, both)).toBe(two)
  expect(sync(two, [])).toBe(local)
})

it.each([
  ['vor der Liste', '## Notizen', '- 2026-12-22'],
  ['zwischen Kommentaren', mirror, '- 2026-12-22 · kim · Zwei'],
  ['vor der Marke', mirror, '<!-- minimap: GitHub ']
])('findet die ganze belegte Liste bei einer zusätzlichen Überschrift %s', (_place, heading, at) => {
  const note = heading + '\n\nPrivat'
  const original = sync(origin, ['Eins', 'Zwei'])
  const edited = original.replace(at, note + '\n\n' + at)
  for (const comments of [[], ['Neu']]) {
    const changed = sync(edited, comments)
    expect(changed).toContain(note)
    expect(changed).not.toContain('Eins')
    expect(changed).not.toContain('Zwei')
    expect(countOf(changed, ' · Neu')).toBe(comments.length)
    expect(sync(changed, comments)).toBe(changed)
  }
})

it.each(['', '  '])('teilt bei Zeilenende „%s“ beide Abschnitte trotz eigener Notiz und erneuerter Liste', (ending) => {
  const common = mirror + '\n\nA1\nB2\n\n## Danach\n\nC3'
  const local = common.replace('A1', 'A1' + ending + '\nNotiz')
  let text = sync(common, [], target, common).replace('A1', 'A1' + ending + '\nNotiz')
  for (const comments of [['Neu'], ['Änderung'], []]) {
    text = sync(text, comments, target, common)
    expect(readBody(text, undefined, target.id).description).toBe(common)
    for (const phrase of ['Notiz', 'A1', 'B2', 'C3']) expect(countOf(text, phrase)).toBe(1)
    expect(sync(text, comments, target, common)).toBe(text)
  }
  expect(sync(text, [])).toContain(local)
})

it('erneuert auch eine alte Liste mit passenden Links unter zwei Spiegelüberschriften ganz', () => {
  const line = (n: number) => `- 2026-12-22 · kim · Original${n} ([Link](${target.url}#issuecomment-${n}))`
  const original = [origin, mirror, line(1), mirror, 'Notiz', line(2)].join('\n\n')
  for (const comments of [[], ['Neu']]) {
    const once = sync(original, comments)
    expect(once).toContain('Notiz')
    expect(once).not.toContain('Original')
    expect(sync(once, comments)).toBe(once)
  }
})

it.each(['## Nur Beispiel', '- 2026-12-22 · kim · Beispiel ([Link](' + target.url + '#issuecomment-1))'])(
  'zählt im Codeblock ohne Marke die Beispielzeile „%s“ nicht zum Spiegel',
  (sample) => {
    const original = origin + '\n\n' + mirror + '\n\n~~~md\n' + sample + '\n~~~'
    const changed = sync(original, ['Neu'])
    expect(changed).toContain(original)
    expect(sync(changed, ['Neu'])).toBe(changed)
    expect(sync(changed, [])).toBe(original)
  }
)

it.each(['erste', 'letzte', 'alle', 'mittlere'])(
  'schützt bearbeitete Linkzeilen bei geteilter oder gekürzter Liste, geändert ist die Position „%s“',
  (part) => {
    const update = (text: string, lines: string[]) => {
      const comments = lines.map((body, i) => ({
        author: { login: 'kim' },
        body,
        url: target.url + '#issuecomment-' + String(i + 1),
        createdAt: '2026-12-22'
      }))
      const pr = { ...target, body: 'Text', comments }
      return bodyText(syncedBody(readBody(text, undefined, target.id), pr, (rest) => rest))
    }
    const names = ['erste', 'mittlere', 'letzte']
    let changed = update(origin + '\n\n' + mirror + '\n\nPrivat', names)
    if (part !== 'mittlere') {
      const before = '- 2026-12-22 · kim · '
      for (const name of names.slice(1))
        changed = changed.replace(before + name, '\n' + mirror + '\n\n' + before + name)
    }
    const mine = names.filter((name) => part === name || part === 'alle')
    for (const name of mine) changed = changed.replace(' · ' + name, ' · Eigene Fassung ' + name)
    for (const comments of part === 'mittlere' ? [['Neu'], []] : [[], ['Neu'], []]) {
      changed = update(changed, comments)
      expect(changed).toContain('Privat')
      for (const name of mine) expect(countOf(changed, 'Eigene Fassung ' + name)).toBe(1)
      for (const name of names) expect(changed).not.toContain(' · ' + name + ' ([Link]')
      expect(update(changed, comments)).toBe(changed)
    }
  }
)

function linkedSync(text: string, lines: string[]) {
  const comments = lines.map((body, i) => ({
    author: { login: 'kim' },
    body,
    createdAt: '2026-12-22',
    url: target.url + '#issuecomment-' + String(i + 1)
  }))
  return bodyText(
    syncedBody(readBody(text, undefined, target.id), { ...target, body: 'Text', comments }, (rest) => rest)
  )
}

it.each(['Einzug', 'Umbruch'])('erkennt die Spiegelmarke auch mit %s', (kind) => {
  const real = linkedSync(origin, ['Alt', 'Zwei'])
  const edited = real
    .replace(' · Alt ', ' · Eigene Fassung ')
    .replace(/^<!-- minimap: GitHub .*$/m, (mark) => (kind === 'Einzug' ? '  ' + mark : mark + '  '))
  const cleared = linkedSync(edited, [])
  expect(countOf(cleared, 'Eigene Fassung')).toBe(1)
  expect(cleared).not.toContain('Zwei')
  expect(linkedSync(cleared, [])).toBe(cleared)
})

it.each(['vor der Marke', 'vor der Liste', 'vor einem Umbruch', 'vor zwei geänderten Zeilen'])(
  'lässt ein eigenes Zitat aus der Übergabe %s unverändert',
  (where) => {
    const real = linkedSync(origin, ['Alt', 'Zwei'])
    const [a, b] = real.match(/^- 2026.*$/gm)!
    const both = where === 'vor zwei geänderten Zeilen'
    const note = '## Übergaben\n\nFür später aufheben\n\n' + a + (both ? '\n' + b : '') + '\n\nEnde des Auszugs'
    const edited =
      where === 'vor der Marke'
        ? real.replace('<!-- minimap: GitHub', note + '\n\n<!-- minimap: GitHub')
        : real.replace(
            a! + '\n' + b,
            note +
              '\n\n' +
              mirror +
              '\n\n' +
              (where === 'vor einem Umbruch' ? a + '  ' : '  ' + a) +
              '\n' +
              b +
              (both ? '  ' : '')
          )
    const cleared = linkedSync(edited, [])
    expect(countOf(cleared, note)).toBe(1)
    if (!both) expect(cleared).not.toContain('Zwei')
    if (where === 'vor der Marke') expect(countOf(cleared, ' · Alt ')).toBe(1)
    else expect(countOf(cleared, ' · Alt ')).toBe(2)
    expect(linkedSync(cleared, [])).toBe(cleared)
  }
)

it('erneuert bei einem Verweis im Vorwort den vorhandenen Spiegel', () => {
  const intro = '[Kommentare auf GitHub]: ' + target.url + '\n\n# Eigene Akte\n\n'
  const linked = '## [Kommentare auf GitHub]'
  const own = linked + '\n\nNur intern'
  const start = intro + 'Text\n\n' + own
  const next = sync(start, ['Erste'])
  expect(next).toContain(own)
  expect(next).not.toContain(mirror)
  const updated = sync(intro + next, ['Zweite'])
  expect(updated).toContain(own)
  expect(updated).not.toContain('Erste')
  expect(updated).not.toContain(mirror)
  expect(sync(intro + updated, ['Zweite'])).toBe(updated)
})

it('nutzt bei der Definition in der Beschreibung denselben Spiegel für den nächsten Abgleich', () => {
  const text = 'Text\n\n[Kommentare auf GitHub]: ' + target.url
  const own = '## [Kommentare auf GitHub]\n\nNur intern'
  const start = text + '\n\n' + own
  const next = sync(start, ['Erste'], target, text)
  expect(next).toContain(own)
  expect(next).not.toContain(mirror)
  expect(sync(next, ['Erste'], target, text)).toBe(next)
})

it.each(['ersetzen', 'leeren'])('kann nach Entfall der Definition in der Beschreibung den Spiegel %s', (action) => {
  for (const label of ['Kommentare auf GitHub', 'Kommentare', 'GitHub']) {
    const text = 'Text\n\n[' + label + ']: ' + target.url
    const own = mirror.replace(label, '[' + label + ']') + '\n\nNur intern'
    const first = sync(text + '\n\n' + own, ['ALT'], target, text)
    const comments = action === 'ersetzen' ? ['NEU'] : []
    const next = sync(first, comments, target, 'Neu')
    expect(next, label).toContain(own)
    expect(next, label).not.toContain('ALT')
    expect(next, label).not.toContain(mirror)
    expect(countOf(next, ' · NEU')).toBe(comments.length)
    expect(sync(next, comments, target, 'Neu')).toBe(next)
    const cleared = sync(next, [], target, 'Weiter')
    expect(cleared).not.toContain('ALT')
    expect(cleared).not.toContain('NEU')
    expect(readBody(cleared, undefined, target.id)).toMatchObject({ description: 'Weiter', rest: own })
  }
})

it.each(['ohne Definition', 'mit neuer Definition'])(
  'behält Klartext in der alten Linkform unter einer Klammerüberschrift %s',
  (mode) => {
    const own =
      '## [Kommentare auf GitHub]\n\n- 2026-12-22 · kim · Von Hand ergänzt ([Link](' +
      target.url +
      '#issuecomment-120))'
    const original = origin + '\n\n' + own
    const text = mode === 'ohne Definition' ? 'Neu' : 'Neu\n\n[Kommentare auf GitHub]: ' + target.url
    for (const comments of [[], ['Abgleich']]) {
      const first = sync(original, comments, target, text)
      expect(first).toContain(own)
      expect(sync(first, comments, target, text)).toBe(first)
      expect(sync(first, [], target, 'Ende')).toContain(own)
    }
  }
)

it('erneuert alte Kommentarzeilen auch beim Wegfall ihrer Verweisdefinition', () => {
  const prior = 'Text\n\n[Kommentare auf GitHub]: ' + target.url
  const heading = '## [Kommentare auf GitHub]\n\nNotiz'
  const original =
    prior + '\n\n' + heading + '\n\n- 2026-12-22 · kim · Vorher ([Link](' + target.url + '#issuecomment-120))'
  const first = sync(original, ['Nachher'], target, 'Neu')
  expect(first).toContain(heading)
  expect(first).not.toContain('Vorher')
  expect(readBody(sync(first, [], target, 'Neu'), undefined, target.id)).toMatchObject({
    description: 'Neu',
    rest: heading
  })
})
