/** Kommt ein Push an, aber seine Bestätigung nicht, schreibt der Kanal nichts doppelt (delivery-system/34). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BRANCH, closeShop, enter, env, git, lostPush, openShop, repo, setUp } from './session-channel.testutil'

vi.setConfig({ testTimeout: 120_000, hookTimeout: 60_000 })

beforeEach(openShop)
afterEach(closeShop)

const dokumente = [{ name: 'IDEEN.md', besitzer: 'alle', zweck: 'Verbesserungen.' }]

async function whileLosing<T>(how: Parameters<typeof lostPush>[0], work: () => Promise<T>) {
  const path = env['PATH']
  env['PATH'] = lostPush(how)
  return work().finally(() => (env['PATH'] = path))
}

// Gestellt mit einem Shell-Skript wie bei den Sperren in `session-channel.platform.test.ts`.
describe.skipIf(process.platform === 'win32')('die Verbindung reißt nach dem Push ab', () => {
  it.each([
    ['und niemand schrieb danach', false],
    ['und jemand schrieb gleich danach', true]
  ])('%s: Ein Eintrag steht einmal im Dokument', async (_, followed) => {
    await setUp(undefined, { dokumente })
    const one = await enter('codex-1')
    const add = () => one.call('dokument', '--name', 'IDEEN.md', '--anhaengen', '--text', 'Regal')
    expect(await whileLosing({ followed }, add)).toMatchObject({ code: 0, err: '' })
    git(one.cwd, 'fetch', '-q', repo, BRANCH)
    expect(git(one.cwd, 'show', 'FETCH_HEAD:kanal/dokumente/IDEEN.md').match(/Regal/g)).toHaveLength(1)
  })

  it('die eigene Pause gilt als gesetzt', async () => {
    await setUp()
    const lead = await enter('leitung')
    const ran = await whileLosing({}, () => lead.call('pausieren', '--text', 'Der Nutzer sagt Pause.'))
    expect(ran).toMatchObject({ code: 0, err: '' })
    expect((await lead.call('lesen')).out).toContain('PAUSE')
  })

  it('bleibt auch das Netz weg, sagt der Befehl, dass es ungewiss ist', async () => {
    await setUp()
    const one = await enter('codex-1')
    const ran = await whileLosing({ offline: true }, () => one.send('leitung', 'info', 'Hallo'))
    expect(ran).toMatchObject({ code: 2, err: expect.stringContaining('Ungewiss, ob es ankam') })
  })
})
