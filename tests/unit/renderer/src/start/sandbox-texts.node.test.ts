import { describe, expect, it } from 'vitest'
import { en } from '@src/shared/i18n/en'
import { changesText, lossTexts } from '@src/renderer/src/start/sandbox-texts'

describe('changesText', () => {
  it('sagt nur bei einer gelesenen Null „Unchanged“', () => {
    const counts = (total: number) => ({ commits: 0, stashes: 0, files: 0, drafts: 0, worktrees: total, total })
    expect([counts(0), counts(1), counts(2), { reason: 'unknown' as const }].map((it) => changesText(en, it))).toEqual([
      'Unchanged',
      '1 change',
      '2 changes',
      'Changes unknown'
    ])
  })
})

describe('lossTexts', () => {
  it('nennt Änderungen und Worktrees einzeln und zählt keinen Worktree doppelt', () => {
    const counts = (total: number, worktrees: number) => ({
      commits: 0,
      stashes: 0,
      files: 0,
      drafts: 0,
      worktrees,
      total
    })
    expect(lossTexts(en, counts(3, 2))).toEqual(['1 change', '2 worktrees'])
    expect(lossTexts(en, counts(1, 1))).toEqual(['1 worktree'])
    expect(lossTexts(en, counts(2, 0))).toEqual(['2 changes'])
    expect(lossTexts(en, counts(0, 0))).toEqual(['Unchanged'])
    expect(lossTexts(en, { reason: 'unknown' })).toEqual(['Changes unknown'])
  })
})
