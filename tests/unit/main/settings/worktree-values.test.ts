/** Was ein Worktree von seinem Hauptordner erbt (app-rahmen/133, E324), mit echten Ordnern und Profilen. */
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { projectPlaces } from '@src/main/adapters/node-files/project-places'
import { rememberingWorktrees } from '@src/main/settings'
import { withWorktrees } from '@src/main/settings/worktree-values'
import { absolutePath } from '@src/shared/brands'
import { ownWindow, settingsProfile } from '@tests/unit/main/settings/settings-profile.testutil'

let base = ''
const at = (name: string) => absolutePath(path.join(base, name))
beforeEach(() => {
  base = realpathSync.native(mkdtempSync(path.join(tmpdir(), 'minimap-erbe-')))
  const admin = path.join(base, 'haupt', '.git', 'worktrees', 'w')
  mkdirSync(admin, { recursive: true })
  for (const name of ['w', 'fremd']) {
    mkdirSync(at(name))
    writeFileSync(path.join(at(name), '.git'), `gitdir: ${admin}\n`)
  }
  writeFileSync(path.join(admin, 'commondir'), '../..\n')
  writeFileSync(path.join(admin, 'gitdir'), `${path.join(at('w'), '.git')}\n`)
})
afterEach(() => rmSync(base, { recursive: true, force: true }))

function started(stored: Record<string, unknown>) {
  const profile = settingsProfile({ worktrees: projectPlaces })
  profile.write('settings.json', stored)
  return { profile, settings: profile.start() }
}
const images = 'core.markdownImageAccess'
const access = 'core.agentApiAccess'

describe('Ein Worktree', () => {
  it('ohne eigenen Eintrag erbt den Wert des Hauptordners, für jeden Leser', async () => {
    const allow = { 'x.example.org': 'allow' }
    const server = { name: 'docs', transport: { type: 'http', url: 'http://127.0.0.1:1/mcp' } }
    const { settings } = started({
      markdownImageAccess: { [at('haupt')]: allow },
      agentApiAccess: { [at('haupt')]: { 'client:a': 'see' } },
      ollamaFolderMcpServers: { [at('haupt')]: [server] }
    })
    expect(settings.layer.current(images, at('w'))).toEqual(allow)
    expect(settings.layer.current(access, at('w'))).toEqual({ 'client:a': 'see' })
    expect(settings.all().markdownImageAccess).toEqual({ [at('haupt')]: allow, [at('w')]: allow })
    expect(settings.applied('agentApiAccess')[at('w')]).toEqual({ 'client:a': 'see' })
    // Gespeichert ist nur, was der Nutzer selbst gewählt hat.
    expect(settings.get('agentApiAccess')).toEqual({ [at('haupt')]: { 'client:a': 'see' } })
    expect(await settings.ollamaServers(at('w'))).toEqual([server])
  })

  it('mit eigenem Eintrag behält ihn, lockert aber nicht, was der Hauptordner verbietet', () => {
    const { settings } = started({
      markdownImageAccess: {
        [at('haupt')]: { 'gesperrt.example.org': 'block', 'x.example.org': 'allow' },
        [at('w')]: { 'gesperrt.example.org': 'allow', 'y.example.org': 'allow' }
      },
      agentApiAccess: { [at('haupt')]: { 'client:a': 'off' }, [at('w')]: { 'client:a': 'control', 'client:b': 'see' } }
    })
    const narrowed = { 'gesperrt.example.org': 'block', 'y.example.org': 'allow' }
    expect(settings.layer.current(images, at('w'))).toEqual(narrowed)
    expect(settings.all().markdownImageAccess[at('w')]).toEqual(narrowed)
    expect(settings.applied('agentApiAccess')[at('w')]).toEqual({ 'client:a': 'off', 'client:b': 'see' })
  })

  it('bekommt mit der ersten Wahl einen eigenen Eintrag, auch einen leeren', () => {
    const { settings } = started({ markdownImageAccess: { [at('haupt')]: { 'x.example.org': 'allow' } } })
    const rest = { [at('haupt')]: { 'x.example.org': 'allow' as const } }
    settings.fromWindow({ key: 'markdownImageAccess', value: rest }, ownWindow, at('w'))
    expect(settings.layer.current(images, at('w'))).toEqual({})
    expect(settings.all().markdownImageAccess[at('w')]).toEqual({})
    expect(settings.layer.current(images, at('haupt'))).toEqual({ 'x.example.org': 'allow' })
  })

  it('erbt nichts, wenn der Eintrag des Hauptordners unlesbar ist, auch nicht mit eigenem', async () => {
    const { settings } = started({
      markdownImageAccess: { [at('haupt')]: { 'x.example.org': 'vielleicht' }, [at('w')]: { 'x.example.org': 'allow' } }
    })
    expect(settings.layer.current(images, at('w'))).toEqual({})
    expect(await settings.layer.get(images, at('w'))).toMatchObject({ source: 'strictest' })
    expect(settings.all().markdownImageAccess).toEqual({})
  })

  it('erbt nichts, wenn der Hauptordner fehlt', () => {
    const { settings } = started({ agentApiAccess: { [at('haupt')]: { 'client:a': 'see' } } })
    rmSync(at('haupt'), { recursive: true })
    expect(settings.layer.current(access, at('w'))).toEqual({})
    expect(settings.applied('agentApiAccess')[at('w')]).toBeUndefined()
  })
})

it('ein fremder Ordner, der sich mit eigener .git-Datei als Worktree ausgibt, erbt nichts und bekommt keine Server', async () => {
  const { settings } = started({
    markdownImageAccess: { [at('haupt')]: { 'x.example.org': 'allow' } },
    agentApiAccess: { [at('haupt')]: { 'client:a': 'control' } },
    ollamaFolderMcpServers: {
      [at('haupt')]: [{ name: 'docs', transport: { type: 'http', url: 'http://127.0.0.1:1/' } }]
    }
  })
  expect(settings.layer.current(images, at('fremd'))).toEqual({})
  expect(settings.layer.current(access, at('fremd'))).toEqual({})
  expect(settings.applied('agentApiAccess')).not.toHaveProperty([at('fremd')])
  expect(await settings.ollamaServers(at('fremd'))).toEqual([])
})

it('merkt sich die Liste der Worktrees nur kurz, die Zugehörigkeit nie', () => {
  let now = 0
  const worktreesOf = vi.fn(() => ['/w'])
  const linkOf = vi.fn((path: string) => (path === '/w' ? ({ kind: 'worktree', folder: '/w', counterpart: '/m' } as const) : ({ kind: 'own' } as const))) // prettier-ignore
  const links = rememberingWorktrees({ worktreesOf, linkOf, realPath: (path) => path }, () => now)
  const applied = () => withWorktrees(access, { '/m': { 'client:a': 'see' } }, [], links, 'posix')
  expect(applied()).toHaveProperty(['/w'])
  worktreesOf.mockReturnValue([])
  expect(applied()).toHaveProperty(['/w'])
  now = 2_000
  expect(applied()).not.toHaveProperty(['/w'])
})
