/** Zu welchem Projekt ein Worktree gehört, gegen echte Dateien (mehrere-konten/21, D23, D24). */
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { projectPlaces } from '@src/main/adapters/node-files/project-places'

let base = ''
beforeEach(() => (base = realpathSync.native(mkdtempSync(path.join(tmpdir(), 'orte-')))))
afterEach(() => rmSync(base, { recursive: true, force: true }))
const at = (...parts: string[]) => path.join(base, ...parts)
const folder = (...parts: string[]) => (mkdirSync(at(...parts), { recursive: true }), at(...parts))

/** Ein Projekt mit einem Worktree an einem eigenen Ort, wie `git worktree add` ihn anlegt. */
function worktree(common = '../..') {
  folder('projekt', '.git', 'worktrees', 'x')
  folder('woanders', 'x', 'web')
  writeFileSync(at('projekt', '.git', 'worktrees', 'x', 'commondir'), `${common}\n`)
  writeFileSync(at('woanders', 'x', '.git'), `gitdir: ${at('projekt', '.git', 'worktrees', 'x')}\n`)
}

it('nennt zu einem Worktree denselben Ordner im Hauptprojekt', () => {
  worktree()
  expect(projectPlaces.counterpart(at('woanders', 'x'))).toBe(at('projekt'))
  expect(projectPlaces.counterpart(at('woanders', 'x', 'web'))).toBe(at('projekt', 'web'))
})

it('lässt Hauptprojekt, eigenen Klon, Ordner ohne Git und fehlende Ordner stehen', () => {
  worktree()
  folder('klon', '.git')
  folder('lose')
  for (const own of ['projekt', 'klon', 'lose', 'fehlt']) expect(projectPlaces.counterpart(at(own))).toBe(at(own))
})

it('behandelt ein Submodul und einen Worktree eines bloßen Repositorys als eigenes Projekt', () => {
  folder('projekt', '.git', 'modules', 'teil')
  folder('projekt', 'teil')
  writeFileSync(at('projekt', 'teil', '.git'), 'gitdir: ../.git/modules/teil\n')
  expect(projectPlaces.counterpart(at('projekt', 'teil'))).toBe(at('projekt', 'teil'))

  folder('bare.git', 'worktrees', 'y')
  folder('y')
  writeFileSync(at('bare.git', 'config'), '[core]\n\tbare = true\n')
  writeFileSync(at('bare.git', 'worktrees', 'y', 'commondir'), '../..\n')
  writeFileSync(at('y', '.git'), `gitdir: ${at('bare.git', 'worktrees', 'y')}\n`)
  expect(projectPlaces.counterpart(at('y'))).toBe(at('y'))
})

it('kennt das Projekt nicht, wenn der Git-Ordner ausgelagert ist und seinen Hauptordner nicht nennt', () => {
  folder('ablage', 'worktrees', 'z')
  folder('z')
  writeFileSync(at('ablage', 'config'), '[core]\n\tbare = false\n')
  writeFileSync(at('ablage', 'worktrees', 'z', 'commondir'), '../..\n')
  writeFileSync(at('z', '.git'), `gitdir: ${at('ablage', 'worktrees', 'z')}\n`)
  expect(projectPlaces.counterpart(at('z'))).toBeUndefined()
})

it('kennt das Projekt nicht, wenn der Git-Ordner fehlt oder die Verweise unbrauchbar sind', () => {
  worktree()
  rmSync(at('projekt'), { recursive: true })
  expect(projectPlaces.counterpart(at('woanders', 'x'))).toBeUndefined()
  worktree('../fehlt')
  expect(projectPlaces.counterpart(at('woanders', 'x'))).toBeUndefined()
  writeFileSync(at('woanders', 'x', '.git'), 'unlesbar')
  expect(projectPlaces.counterpart(at('woanders', 'x'))).toBeUndefined()
})

it.skipIf(process.platform === 'win32')('folgt Verknüpfungen auf den Worktree', () => {
  worktree()
  symlinkSync(at('woanders', 'x'), at('kurz'))
  expect(projectPlaces.counterpart(at('kurz', 'web'))).toBe(at('projekt', 'web'))
})

describe('Zugehörigkeit von beiden Seiten (app-rahmen/133, E324)', () => {
  const admin = () => at('projekt', '.git', 'worktrees', 'x')
  /** Wie `git worktree add`: Auch der Eintrag im Git-Ordner zeigt auf den Worktree. */
  function linked() {
    worktree()
    writeFileSync(path.join(admin(), 'gitdir'), `${at('woanders', 'x', '.git')}\n`)
  }

  it('nennt einen Worktree, wenn beide Seiten aufeinander zeigen, auch über eine Verknüpfung', () => {
    linked()
    const folderOfWorktree = at('woanders', 'x')
    expect(projectPlaces.linkOf(folderOfWorktree)).toEqual({ kind: 'worktree', folder: folderOfWorktree, counterpart: at('projekt') }) // prettier-ignore
    expect(projectPlaces.linkOf(at('woanders', 'x', 'web'))).toMatchObject({ counterpart: at('projekt', 'web') })
    expect(projectPlaces.worktreesOf(at('projekt'))).toEqual([folderOfWorktree])
    if (process.platform === 'win32') return
    symlinkSync(folderOfWorktree, at('verknuepft'))
    expect(projectPlaces.linkOf(at('verknuepft'))).toMatchObject({ kind: 'worktree', folder: folderOfWorktree })
  })

  it('kennt eigene Ordner, Klone und Ordner ohne Git als eigene', () => {
    linked()
    folder('klon', '.git')
    folder('lose')
    for (const own of ['projekt', 'klon', 'lose', 'fehlt'])
      expect(projectPlaces.linkOf(at(own))).toEqual({ kind: 'own' })
    expect(projectPlaces.worktreesOf(at('lose'))).toEqual([])
  })

  it('glaubt einem fremden Ordner nicht, der sich mit eigener `.git`-Datei als Worktree ausgibt', () => {
    linked()
    folder('fremd')
    // Zeigt auf den Eintrag eines echten Worktrees: Der zeigt auf den echten zurück.
    writeFileSync(at('fremd', '.git'), `gitdir: ${admin()}\n`)
    expect(projectPlaces.linkOf(at('fremd'))).toEqual({ kind: 'unknown' })
    // Bringt seinen eigenen Eintrag mit, der auf das Projekt und auf ihn selbst zeigt.
    folder('fremd', 'eigen')
    writeFileSync(at('fremd', 'eigen', 'commondir'), `${at('projekt', '.git')}\n`)
    writeFileSync(at('fremd', 'eigen', 'gitdir'), `${at('fremd', '.git')}\n`)
    writeFileSync(at('fremd', '.git'), 'gitdir: eigen\n')
    expect(projectPlaces.linkOf(at('fremd'))).toEqual({ kind: 'unknown' })
    expect(projectPlaces.worktreesOf(at('projekt'))).toEqual([at('woanders', 'x')])
  })

  it('kennt die Zugehörigkeit nicht, wenn der Eintrag im Hauptordner fehlt', () => {
    worktree()
    expect(projectPlaces.linkOf(at('woanders', 'x'))).toEqual({ kind: 'unknown' })
    expect(projectPlaces.worktreesOf(at('projekt'))).toEqual([])
  })
})
