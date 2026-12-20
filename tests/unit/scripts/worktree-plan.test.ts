// Reine Auswertung für `npm run worktree:*`: Ordnername, Porcelain-Ausgabe, Kandidaten zum Aufräumen.
import { describe, expect, it } from 'vitest'
import { parseWorktrees, tidyCandidates, worktreeFolder } from '../../../scripts/lib/worktree-plan.mjs'

describe('worktreeFolder', () => {
  it('macht aus dem Branch den Ordnernamen', () => {
    expect(worktreeFolder('feature/workflows-29')).toBe('feature-workflows-29')
    expect(worktreeFolder('refs/heads/claude/pr-276')).toBe('claude-pr-276')
  })

  it('ersetzt fremde Zeichen und lässt keine Ränder oder doppelten Striche', () => {
    expect(worktreeFolder('a//b  c')).toBe('a-b-c')
    expect(worktreeFolder('-x-')).toBe('x')
  })

  it('lehnt Namen ohne Inhalt ab', () => {
    expect(worktreeFolder('///')).toBeUndefined()
    expect(worktreeFolder('..')).toBeUndefined()
  })
})

const porcelain = [
  'worktree C:/repo',
  'HEAD aaa',
  'branch refs/heads/main',
  '',
  'worktree C:/repo/.claude/worktrees/x',
  'HEAD bbb',
  'detached',
  '',
  'worktree C:/repo/.claude/worktrees/y',
  'HEAD ccc',
  'branch refs/heads/feature/y',
  'locked',
  '',
  'worktree C:/repo/.claude/worktrees/z',
  'HEAD ddd',
  'branch refs/heads/z',
  'prunable gitdir file points to non-existent location',
  ''
].join('\r\n')

describe('parseWorktrees', () => {
  it('liest Pfad, HEAD, Branch und Merkmale; der erste Eintrag ist der Hauptcheckout', () => {
    const trees = parseWorktrees(porcelain)
    expect(trees.map((t) => [t.path, t.branch, t.detached, t.locked, t.prunable, t.main])).toEqual([
      ['C:/repo', 'main', false, false, false, true],
      ['C:/repo/.claude/worktrees/x', undefined, true, false, false, false],
      ['C:/repo/.claude/worktrees/y', 'feature/y', false, true, false, false],
      ['C:/repo/.claude/worktrees/z', 'z', false, false, true, false]
    ])
  })
})

describe('tidyCandidates', () => {
  const trees = parseWorktrees(porcelain)
  const root = 'C:/repo/.claude/worktrees'
  const clean = () => ({ dirty: false, merged: true, recent: false })

  it('wählt verwaiste und gemergte saubere Worktrees, nie Hauptcheckout, eigenen oder gesperrten', () => {
    const result = tidyCandidates(trees, { root, current: 'c:\\repo\\.claude\\worktrees\\q', facts: clean })
    expect(result).toEqual([
      { path: 'C:/repo/.claude/worktrees/x', reason: 'merged' },
      { path: 'C:/repo/.claude/worktrees/z', branch: 'z', reason: 'prunable' }
    ])
  })

  it('lässt Worktrees mit Änderungen oder ungemergtem HEAD stehen', () => {
    expect(
      tidyCandidates(trees.slice(0, 2), {
        root,
        current: '',
        facts: () => ({ dirty: true, merged: true, recent: false })
      })
    ).toEqual([])
    expect(
      tidyCandidates(trees.slice(0, 2), {
        root,
        current: '',
        facts: () => ({ dirty: false, merged: false, recent: false })
      })
    ).toEqual([])
  })

  it('lässt den eigenen Worktree stehen, auch mit anderer Schreibweise', () => {
    expect(
      tidyCandidates(trees.slice(0, 2), { root, current: 'c:\\REPO\\.claude\\worktrees\\x', facts: clean })
    ).toEqual([])
  })

  it('lässt kürzlich benutzte und Worktrees außerhalb von root stehen', () => {
    expect(
      tidyCandidates(trees.slice(0, 2), {
        root,
        current: '',
        facts: () => ({ dirty: false, merged: true, recent: true })
      })
    ).toEqual([])
    const outside = parseWorktrees('worktree C:/repo\nHEAD a\n\nworktree C:/other/x\nHEAD b\ndetached\n')
    expect(tidyCandidates(outside, { root, current: '', facts: clean })).toEqual([])
  })
})
