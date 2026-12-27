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
