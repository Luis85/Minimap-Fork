import { jsonWorktrees } from '@src/main/adapters/app-data/worktree-profile'
import { describe, expect, it, vi } from 'vitest'
import { createSetupApprovals } from '@src/main/git/setup-approval'
import type { PathPlatform } from '@src/shared/path-containment'
import { fakeAppData } from '@tests/fakes/app-data'
import type { AppData } from '@src/main/ports/app-data'

function approvalsOf(stored: unknown, platform: PathPlatform = 'posix') {
  const setKey = vi.fn<AppData['setKey']>(() => ({ ok: true }))
  const log = { error: vi.fn() }
  const appData = fakeAppData({
    read: () =>
      stored === 'unreadable'
        ? { ok: false, reason: 'io' }
        : { ok: true, value: stored as Record<string, unknown> | undefined },
    setKey
  })
  return { approvals: createSetupApprovals(jsonWorktrees(appData), log, platform), setKey, log }
}

describe('Zustimmung zu den Befehlen der Vorbereitung je Ordner (Q34)', () => {
  it('gilt nur für genau die gemerkte Liste des Ordners', () => {
    const { approvals } = approvalsOf({ '/repo': { commands: ['npm ci', 'npm run gen'] } })
    expect(approvals.approved('/repo', ['npm ci', 'npm run gen'])).toBe(true)
    expect(approvals.approved('/repo', ['npm ci'])).toBe(false)
    expect(approvals.approved('/repo', ['npm run gen', 'npm ci'])).toBe(false)
    expect(approvals.approved('/anders', ['npm ci', 'npm run gen'])).toBe(false)
  })

  it('merkt mehrere Listen: Eine neue verdrängt die frühere nicht, und „Entziehen“ nimmt alle (remote-control/156)', () => {
    const stored: Record<string, unknown> = { '/repo': { commands: ['npm ci'] } }
    const { approvals, setKey } = approvalsOf(stored)
    setKey.mockImplementation((_file, key, value) => {
      stored[key] = value
      return { ok: true }
    })
    const own = ['node scripts/install/prepare-worktree.mjs']
    expect(approvals.approved('/repo', own)).toBe(false)
    approvals.approve('/repo', own)
    approvals.approve('/repo', own)
    expect(stored['/repo']).toEqual({ commands: own, others: [['npm ci']] })
    expect([approvals.approved('/repo', own), approvals.approved('/repo', ['npm ci'])]).toEqual([true, true])
    expect(approvals.approved('/repo', [...own, 'npm ci'])).toBe(false)
    expect(approvals.commandsOf('/repo')).toEqual([...own, 'npm ci'])
    expect(approvals.revoke('/repo')).toBe(true)
    expect([approvals.approved('/repo', own), approvals.approved('/repo', ['npm ci'])]).toEqual([false, false])
  })

  it('behält nur die letzten zehn und liest einen beschädigten Rest nicht als Zustimmung', () => {
    const others = Array.from({ length: 10 }, (_, nth) => [`alt ${nth}`])
    const { approvals, setKey } = approvalsOf({ '/repo': { commands: ['neu'], others } })
    approvals.approve('/repo', ['jetzt'])
    expect(setKey).toHaveBeenCalledWith('worktree-setup.json', '/repo', {
      commands: ['jetzt'],
      others: [['neu'], ...others.slice(0, 8)]
    })
    const broken = approvalsOf({ '/repo': { commands: ['npm ci'], others: [['gut'], 'schlecht'] } }).approvals
    expect([broken.approved('/repo', ['npm ci']), broken.approved('/repo', ['schlecht'])]).toEqual([true, false])
  })

  it('merkt die Liste unter dem Ordner, unter Windows ohne Groß und klein und mit /', () => {
    const { approvals, setKey } = approvalsOf(undefined, 'win32')
    approvals.approve('C:\\Repo', ['npm ci'])
    expect(setKey).toHaveBeenCalledWith('worktree-setup.json', 'c:/repo', { commands: ['npm ci'] })
    const stored = approvalsOf({ 'c:/repo': { commands: ['npm ci'] } }, 'win32').approvals
    expect(stored.approved('C:\\REPO', ['npm ci'])).toBe(true)
  })

  it('ein ungültiger Eintrag oder eine unlesbare Datei gilt als nicht zugelassen', () => {
    expect(approvalsOf({ '/repo': { commands: 'npm ci' } }).approvals.approved('/repo', ['npm ci'])).toBe(false)
    const { approvals, log } = approvalsOf('unreadable')
    expect(approvals.approved('/repo', ['npm ci'])).toBe(false)
    expect(log.error).toHaveBeenCalled()
  })

  it('scheitert das Schreiben, bleibt es beim Protokoll', () => {
    const { approvals, setKey, log } = approvalsOf(undefined)
    setKey.mockReturnValue({ ok: false, reason: 'io' })
    expect(() => approvals.approve('/repo', ['npm ci'])).not.toThrow()
    expect(log.error).toHaveBeenCalled()
  })
})

describe('Erteilte Zustimmungen sehen und entziehen (worktree-management/19)', () => {
  it('nennt die zugelassene Liste des Ordners, sonst keine', () => {
    const { approvals } = approvalsOf({ 'c:/repo': { commands: ['npm ci'] } }, 'win32')
    expect(approvals.commandsOf('C:\\Repo')).toEqual(['npm ci'])
    expect(approvals.commandsOf('C:\\Anders')).toBeUndefined()
  })

  it('„Zustimmung entziehen“ entfernt den Eintrag des Ordners; danach fragt Minimap wieder', () => {
    const { approvals, setKey } = approvalsOf(undefined, 'win32')
    expect(approvals.revoke('C:\\Repo')).toBe(true)
    expect(setKey).toHaveBeenCalledWith('worktree-setup.json', 'c:/repo', undefined)
  })

  it('scheitert das Schreiben, sagt es nein und protokolliert', () => {
    const { approvals, setKey, log } = approvalsOf(undefined)
    setKey.mockReturnValue({ ok: false, reason: 'io' })
    expect(approvals.revoke('/repo')).toBe(false)
    expect(log.error).toHaveBeenCalledWith('worktree-setup.write', 'io')
  })
})
