// Das Lesen aus einem echten Repository: Reihenfolge, Merges, Löschen, Umschreiben, flacher Klon.
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'
import { historyAt, parseBatch } from '@scripts/leitstand/verlauf-git.ts'
import { gitIn, tempFolder } from './leitstand.testutil.ts'

const FILE = 'ab lage/lauf.json'
const TIME = 1_767_600_000

function repository() {
  const root = tempFolder()
  gitIn(root, 'init', '-q', '-b', 'main')
  mkdirSync(join(root, 'ab lage'))
  /** Ein Commit `minute` Minuten nach dem Anfang; `written` ist die Zeit des Autors, wenn sie abweicht. */
  const git = (minute: number, args: string[], written = minute) =>
    execFileSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], {
      stdio: 'ignore',
      env: {
        ...process.env,
        GIT_COMMITTER_DATE: `${TIME + minute * 60} +0000`,
        GIT_AUTHOR_DATE: `${TIME + written * 60} +0100`
      }
    })
  const save = (minute: number, text: string, written = minute, file = FILE) => {
    writeFileSync(join(root, file), text)
    git(minute, ['add', '-A'])
    git(minute, ['commit', '-q', '-m', 'Stand'], written)
  }
  return { root, git, save }
}
const read = (root: string, ref = 'main', file = FILE) => historyAt(root).read([{ ref, file }])[0]
const minutes = (root: string) => read(root)?.map(({ at, text }) => [(at / 1000 - TIME) / 60, text])

describe('Die Schnappschüsse einer Datei', () => {
  it('kommen in der Zeit des Commits, die ältesten zuerst, mit vollem Inhalt samt Umlauten und Umbrüchen', () => {
    const { root, save } = repository()
    save(0, 'grün\n\nzwei\n')
    save(1, 'egal', 1, 'andere.txt')
    save(2, '')
    save(3, 'ende')
    expect(minutes(root)).toEqual([
      [0, 'grün\n\nzwei\n'],
      [2, ''],
      [3, 'ende']
    ])
  })

  it('zählen, was ein Merge mitbringt, erst ab dem Merge', () => {
    const { root, git, save } = repository()
    save(0, 'eins')
    git(0, ['switch', '-q', '-c', 'seite'])
    save(1, 'nebenan eins')
    save(2, 'nebenan zwei')
    git(2, ['switch', '-q', 'main'])
    save(3, 'egal', 3, 'andere.txt')
    git(5, ['merge', '-q', '--no-ff', '-m', 'Merge', 'seite'])
    save(6, 'danach')
    expect(minutes(root)).toEqual([
      [0, 'eins'],
      [5, 'nebenan zwei'],
      [6, 'danach']
    ])
  })

  it('stehen nie vor ihrem Vorgänger, auch wenn eine Uhr falsch ging', () => {
    const { root, save } = repository()
    save(10, 'eins')
    save(4, 'zwei')
    expect(minutes(root)).toEqual([
      [10, 'eins'],
      [10, 'zwei']
    ])
  })

  it('kennen eine gelöschte Datei als leeren Platz und eine umgeschriebene Zeit', () => {
    const { root, git, save } = repository()
    save(0, 'eins')
    save(60, 'zwei', 5)
    rmSync(join(root, FILE))
    git(61, ['commit', '-q', '-a', '-m', 'weg'])
    expect(read(root)?.map(({ text, rewritten }) => [text, rewritten])).toEqual([
      ['eins', false],
      ['zwei', true],
      [undefined, false]
    ])
  })
})

describe('Mehrere Orte zugleich', () => {
  it('bekommen jeder seine Inhalte; unbekannte Branches und unerlaubte Namen keine', () => {
    const { root, save } = repository()
    save(0, 'eins')
    save(1, 'anders', 1, 'andere.txt')
    const places = [
      { ref: 'main', file: 'andere.txt' },
      { ref: 'gibt-es-nicht', file: FILE },
      { ref: '--output=x', file: FILE },
      { ref: 'main', file: '../lauf.json' },
      { ref: 'main', file: 'fehlt.json' },
      { ref: 'main', file: FILE }
    ]
    const texts = historyAt(root)
      .read(places)
      .map((one) => one?.map(({ text }) => text))
    expect(texts).toEqual([['anders'], undefined, undefined, undefined, [], ['eins']])
  })

  it('nehmen einen Pfad wörtlich, nicht als Muster', () => {
    const { root, save } = repository()
    save(0, 'eins')
    expect(read(root, 'main', 'ab lage')).toEqual([expect.objectContaining({ text: undefined })])
  })
})

it('Ein flacher Klon sagt, dass er es ist', () => {
  const { root, save } = repository()
  save(0, 'eins')
  save(1, 'zwei')
  const clone = join(tempFolder(), 'flach')
  execFileSync('git', ['clone', '-q', '--depth=1', pathToFileURL(root).href, clone], { stdio: 'ignore' })
  expect(historyAt(root).isShallow()).toBe(false)
  expect(historyAt(clone).isShallow()).toBe(true)
  expect(read(clone)?.map(({ text }) => text)).toEqual(['zwei'])
})

it('Eine abgeschnittene Ausgabe von cat-file endet, statt zu hängen', () => {
  expect(parseBatch(Buffer.from('abc blob 3\nxyz\nfehlt:x missing\nabc bl'))).toEqual(['xyz', undefined])
})
