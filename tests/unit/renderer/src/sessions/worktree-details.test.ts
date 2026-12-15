import { beforeEach, describe, expect, it } from 'vitest'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import {
  cappedList,
  committedRows,
  comparisonLabel,
  fileTarget,
  filteredRows,
  shortHash,
  uncommittedRows
} from '@src/renderer/src/sessions/worktree-details'

beforeEach(() => setLanguage('de'))

describe('Wohin ein Klick auf eine Datei führt (worktree-management/16)', () => {
  const file = { path: 'src/a b.ts', change: 'modified' as const }

  it('im Hauptordner in die Vorschau', () => {
    expect(fileTarget('/repo', null, file, 'posix')).toEqual({ kind: 'preview', entry: 'src/a b.ts' })
  })

  it('in einem Worktree in der Umgebung in die Vorschau, als Eintrag der Umgebung', () => {
    expect(fileTarget('/repo', '/repo/.claude/worktrees/x', file, 'posix')).toEqual({
      kind: 'preview',
      entry: '.claude/worktrees/x/src/a b.ts'
    })
    expect(fileTarget('C:\\repo', 'C:/repo/wt', file, 'win32')).toEqual({ kind: 'preview', entry: 'wt/src/a b.ts' })
  })

  it('in einem Worktree neben dem Ordner: ein Dokument mit dem Programm des Systems', () => {
    expect(fileTarget('/repo', '/repo.worktrees/x', { path: 'docs/a b.md', change: 'modified' }, 'posix')).toEqual({
      kind: 'system',
      worktree: '/repo.worktrees/x',
      file: 'docs/a b.md'
    })
  })

  it('in einem Worktree neben dem Ordner: Programmcode nur lesend in der Vorschau, nie mit einem Programm', () => {
    for (const path of ['src/a b.ts', 'App.vue', 'skript.py', 'start.cmd', 'Makefile']) {
      expect(fileTarget('/repo', '/repo.worktrees/x', { path, change: 'modified' }, 'posix')).toEqual({
        kind: 'worktree',
        worktree: '/repo.worktrees/x',
        file: path
      })
    }
  })

  it('eine gelöschte Datei und ein neuer Ordner öffnen nichts', () => {
    expect(fileTarget('/repo', null, { path: 'weg.txt', change: 'deleted' }, 'posix')).toBeUndefined()
    expect(fileTarget('/repo', null, { path: 'neu/', change: 'untracked' }, 'posix')).toBeUndefined()
  })
})

describe('Zeilen der Dateien', () => {
  const place = { environmentPath: '/repo', worktree: null, platform: 'posix' as const }

  it('committet: Art als Wort, Zeilen oder binär, alter Pfad bei Umbenennung', () => {
    const rows = committedRows(
      [
        { path: 'b.md', from: 'a.md', change: 'renamed', added: 1, deleted: 2 },
        { path: 'bild.png', from: null, change: 'added', added: null, deleted: null }
      ],
      place
    )
    expect(rows.map(({ path, from, word, lines }) => ({ path, from, word, lines }))).toEqual([
      { path: 'b.md', from: 'a.md', word: 'umbenannt', lines: { added: 1, deleted: 2 } },
      { path: 'bild.png', from: null, word: 'neu', lines: 'binary' }
    ])
  })

  it('offen: Art und Vormerkung als Wort, ohne Zeilen', () => {
    const rows = uncommittedRows(
      [
        { path: 'a.txt', from: null, change: 'modified', staging: 'partly' },
        { path: 'neu.txt', from: null, change: 'untracked', staging: 'unstaged' },
        { path: 'k.txt', from: null, change: 'conflict', staging: 'unstaged' }
      ],
      place
    )
    expect(rows.map(({ word, staging, lines }) => [word, staging, lines])).toEqual([
      ['geändert', 'teils vorgemerkt', undefined],
      ['nicht verfolgt', '', undefined],
      ['Konflikt', '', undefined]
    ])
  })
})

describe('Diff und Filter der Dateien (worktree-management/30)', () => {
  const place = { environmentPath: '/repo', worktree: '/wt', platform: 'posix' as const }
  const rows = committedRows(
    [
      { path: 'src/Karte.ts', from: 'src/plan.ts', change: 'renamed', added: 1, deleted: 2 },
      { path: 'weg.md', from: null, change: 'deleted', added: 0, deleted: 1 }
    ],
    place
  )

  it('jede Zeile nennt ihren Diff je Liste; nur ein ganz neuer Ordner hat keinen', () => {
    expect(rows.map(({ diff, gone }) => [diff, gone])).toEqual([
      [{ worktree: '/wt', comparison: { kind: 'branch' }, path: 'src/Karte.ts' }, false],
      [{ worktree: '/wt', comparison: { kind: 'branch' }, path: 'weg.md' }, true]
    ])
    const open = uncommittedRows(
      [
        { path: 'a.txt', from: null, change: 'untracked', staging: 'unstaged' },
        { path: 'neu/', from: null, change: 'untracked', staging: 'unstaged' }
      ],
      place
    )
    expect(open.map(({ diff }) => diff)).toEqual([
      { worktree: '/wt', comparison: { kind: 'uncommitted' }, path: 'a.txt' },
      undefined
    ])
  })

  it('der Filter sucht in Pfad und altem Pfad, ohne Groß und Klein', () => {
    const found = (query: string) => filteredRows(rows, query).map(({ path }) => path)
    expect(found(' KARTE ')).toEqual(['src/Karte.ts'])
    expect(found('plan')).toEqual(['src/Karte.ts'])
    expect(found('')).toHaveLength(2)
    expect(found('fehlt')).toEqual([])
  })
})

describe('Lange Listen', () => {
  const list = Array.from({ length: 30 }, (_, index) => index)

  it('zeigen zuerst einen Teil, dann mehr', () => {
    expect(cappedList(list, { total: 30, limit: 20 })).toMatchObject({ more: 10, beyond: 0 })
    expect(cappedList(list, { total: 30, limit: 520 })).toMatchObject({ more: 0, beyond: 0 })
  })

  it('nennen, was über der Grenze des Hauptprozesses liegt, erst nach dem Aufklappen', () => {
    expect(cappedList(list, { total: 130, limit: 20 })).toMatchObject({ more: 10, beyond: 0 })
    expect(cappedList(list, { total: 130, limit: 30 })).toMatchObject({ more: 0, beyond: 100 })
  })
})

it('womit verglichen wird: nur ein voller Hash steht kurz da, ein Branch aus Hex-Zeichen ganz', () => {
  const label = (tip: string) =>
    comparisonLabel({ worktree: '/w', comparison: { kind: 'branch' }, path: 'a.ts' }, { base: 'main', tip })
  expect(label('b'.repeat(40))).toBe('bbbbbbbb ← main')
  expect(label('b'.repeat(64))).toBe('bbbbbbbb ← main')
  expect(label('b'.repeat(41))).toBe(`${'b'.repeat(41)} ← main`)
})

it('ein Commit steht kurz da', () => {
  expect(shortHash('f7bf1b0b61470349f2b79768c434b663fef501f8')).toBe('f7bf1b0b')
})
