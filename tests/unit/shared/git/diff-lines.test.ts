import { describe, expect, it } from 'vitest'
import table from '@fixtures/git/diff-lines.json'
import workingTable from '@fixtures/git/working-changes.json'
import { addedFilePatch, diffLinesOf } from '@src/shared/git/diff-lines'
import type { GitAnswer } from '@src/shared/git/git-availability'
import { workingStateOf } from '@src/shared/git/working-changes'

describe('Zeilen eines Diffs (fixtures/git/diff-lines.json)', () => {
  it.each(table.patches)('$name', ({ patch, expected }) => {
    expect(diffLinesOf(patch)).toEqual(expected)
  })
})

describe('Eine nicht verfolgte Datei als Diff', () => {
  it.each(table.added)('$name', ({ text, expected }) => {
    expect(addedFilePatch(text)).toBe(expected)
  })
})

describe('Änderungen im Arbeitsordner (fixtures/git/working-changes.json)', () => {
  it.each(workingTable.states)('$name', ({ status, staged, unstaged, expected }) => {
    expect(workingStateOf(status, staged as GitAnswer, unstaged as GitAnswer) ?? null).toEqual(expected)
  })
})
