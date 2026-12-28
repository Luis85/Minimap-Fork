/** Der Kanal meldet nie „nichts da“, wenn er nur nicht lesen konnte oder im falschen Ordner sucht (delivery-system/24). */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { BRANCH, closeShop, enter, env, failingGit, git, openShop, repo, run, setUp } from './session-channel.testutil'

vi.setConfig({ testTimeout: 120_000, hookTimeout: 60_000 })

beforeEach(openShop)
afterEach(closeShop)

const LOCKED = 'error: unable to open object: Permission denied'
const dokumente = [{ name: 'IDEEN.md', besitzer: 'alle', zweck: 'Verbesserungen.' }]

/** Eine Session, die ihren Befehl aus einem Unterordner des Klons aufruft. */
async function deepInside(role: string) {
  const session = await enter(role)
  const folder = join(session.cwd, 'tief', 'unten')
  mkdirSync(folder, { recursive: true })
  const script = join(git(session.cwd, 'rev-parse', '--absolute-git-dir'), 'kanal.mjs')
  const call = (command: string, ...args: string[]) => run(folder, script, command, '--rolle', role, ...args)
  return { ...session, call }
}

/** Führt `work` mit einem `git` aus, bei dem der Aufruf `pattern` scheitert, einmal oder immer. */
async function whileFailing<T>(pattern: string, once: boolean, work: () => Promise<T>) {
  const path = env['PATH']
  env['PATH'] = failingGit(pattern, LOCKED, once)
  return work().finally(() => (env['PATH'] = path))
}

it('zeigt auch aus einem Unterordner jede Nachricht und nur neue als neu', async () => {
  await setUp()
  const lead = await enter('leitung')
  const one = await deepInside('codex-1')
  await lead.send('codex-1', 'auftrag', 'Lager bauen')
  expect((await one.call('lesen')).out).toContain('Neu für codex-1: 1')
  const again = await one.call('lesen')
  expect(again.out).toContain('Neu für codex-1: 0')
  expect(again.out).toContain('Wartet auf deine Antwort: 1')
})

// Gestellt mit einem Shell-Skript wie bei den Sperren in `session-channel.platform.test.ts`.
it.skipIf(process.platform === 'win32')('überschreibt auch aus einem Unterordner kein Dokument', async () => {
  await setUp(undefined, { dokumente })
  const one = await deepInside('codex-1')
  const add = (text: string) => one.call('dokument', '--name', 'IDEEN.md', '--anhaengen', '--text', text)
  expect((await add('Erste')).code).toBe(0)
  expect((await whileFailing('*" show "*IDEEN.md*', true, () => add('Zweite'))).code).toBe(0)
  git(one.cwd, 'fetch', '-q', repo, BRANCH)
  const text = git(one.cwd, 'show', 'FETCH_HEAD:kanal/dokumente/IDEEN.md')
  expect(text).toContain('Erste')
  expect(text).toContain('Zweite')
})

it.skipIf(process.platform === 'win32').each([
  ['eine Pause', 'pause.json', 'fortschritt'],
  ['einen Stand', 'stand/codex-1.md', 'fortschritt'],
  ['eine Ruhemarke', 'ruht/codex-1', 'fortschritt'],
  ['ein Lesezeichen', 'gelesen/leitung', 'lesen'],
  ['eine Nachricht', 'nachrichten/', 'lesen']
])('bricht ab, statt %s für nicht vorhanden zu halten', async (_, path, command) => {
  await setUp()
  const lead = await enter('leitung')
  const one = await enter('codex-1')
  await one.send('leitung', 'info', 'Hallo')
  await lead.call('pausieren', '--text', 'Der Nutzer sagt Pause.')
  await one.call('stand', '--ruht', '--text', 'ruht: Lager halb fertig')
  const ran = await whileFailing(`*" show "*kanal/${path}*`, false, () => lead.call(command))
  expect(ran).toMatchObject({ code: 2, err: expect.stringContaining('unable to open object') })
})
