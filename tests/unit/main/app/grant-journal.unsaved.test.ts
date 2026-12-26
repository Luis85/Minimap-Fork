/**
 * Das Journal der Erteilungen, wenn etwas dazwischenkommt (agenten-zugriff/45): Einstellungen, die sich nicht speichern oder
 * lesen lassen, eine Umgebung in zwei Schreibweisen, ein abgebrochenes Anlegen. Im ganzen Zusammenbau, mit echter
 * `settings.json`; dazu, dass das Fenster liest, was von außerhalb kam.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { PreGrantedAccess } from '@src/main/agent-api'
import { grantJournal } from '@src/shared/contract/grant-journal'
import { agentAccess } from '@src/shared/contract/agent-access'
import { clientTokens } from '@src/shared/contract/client-tokens'
import { memoryGrantJournalFile } from '@tests/fakes/grant-journal'
import { run, useComposeFolder } from './compose-fakes'
import { card, linesOf, started, tokensOf, type App } from './grant-journal.testutil'

useComposeFolder()

const settingsPath = () => join(run.folder, 'settings.json')
const writeAccess = (agentApiAccess: PreGrantedAccess) =>
  writeFileSync(settingsPath(), JSON.stringify({ agentApiAccess }))
const storedAccess = () =>
  (JSON.parse(readFileSync(settingsPath(), 'utf8')) as { agentApiAccess: object }).agentApiAccess

/** `settings.json` lässt sich nicht schreiben; der Rückweg stellt den Inhalt wieder her. */
function blockSettings(): () => void {
  const before = readFileSync(settingsPath(), 'utf8')
  rmSync(settingsPath())
  mkdirSync(settingsPath())
  return () => {
    rmSync(settingsPath(), { recursive: true })
    writeFileSync(settingsPath(), before)
  }
}
const restarted = ({ stop, file, tokenFile }: App) => {
  stop()
  return started(file, tokenFile)
}
const grantsOf = async (app: App) => ((await app.call(agentAccess.list)) as { grants: object[] }).grants

describe('settings.json lässt sich nicht speichern', () => {
  it('eine neue Stufe gilt nicht, die Karte bleibt, und nach dem Neustart kam nichts von außerhalb', async () => {
    const app = await started()
    const { holder, key } = await app.asking()
    await app.call(agentAccess.setPreGrant, { holder, level: 'view' })
    const free = blockSettings()
    const stored = { holder: key, environment: run.folder, level: 'see', term: 'stored' }
    expect(
      await linesOf(app, () =>
        expect(app.call(agentAccess.setPreGrant, { holder, level: 'see' })).rejects.toThrow('nicht speichern')
      )
    ).toEqual([
      { kind: 'raised', ...stored, before: 'view', way: 'settings' },
      { kind: 'lowered', ...stored, level: 'view', before: 'see', way: 'not-saved' }
    ])
    expect(await app.call(agentAccess.list)).toMatchObject({
      grants: [{ holder, level: 'view', preGranted: true }],
      requests: [{ holder, level: 'see' }]
    })
    free()
    expect(await linesOf(app, () => restarted(app))).toEqual([])
  })

  it('„Beenden“ wirkt in diesem Lauf; das Journal sagt, dass die Stufe in der Datei steht', async () => {
    const app = await started()
    const { holder, key } = await app.tokenOfWindow()
    await app.call(agentAccess.setPreGrant, { holder, level: 'see' })
    const free = blockSettings()
    const stored = { holder: key, environment: run.folder, level: 'see', term: 'stored' }
    expect(await linesOf(app, () => app.call(agentAccess.revoke, { holder }))).toEqual([
      { kind: 'ended', ...stored, way: 'window-list' },
      { kind: 'granted', ...stored, way: 'not-saved' }
    ])
    expect(await grantsOf(app)).toEqual([])
    free()
    let next: App | undefined
    expect(await linesOf(app, async () => (next = await restarted(app)))).toEqual([])
    expect(await grantsOf(next!)).toMatchObject([{ holder, level: 'see', preGranted: true }])
  })
})

describe('gibt dieselbe Stufe wieder etwas, steht ihre Zeile da', () => {
  /** Erteilt `level`; danach startet die App über einer `settings.json` mit `text`. */
  async function afterUnreadable(level: string, text: string) {
    const app = await started()
    const { holder, key } = await app.tokenOfWindow()
    await app.call(agentAccess.setPreGrant, { holder, level })
    app.stop()
    writeFileSync(settingsPath(), text)
    const next = await started(app.file, app.tokenFile)
    expect(await grantsOf(next)).toEqual([])
    const stored = { holder: key, environment: run.folder, level: 'see', term: 'stored' }
    return { app: next, holder, stored, preGrant: () => next.call(agentAccess.setPreGrant, { holder, level: 'see' }) }
  }

  it.each(['see', 'control'])(
    'nach unlesbaren Einstellungen, in denen „%s“ stand; ohne schreibbares Journal gilt sie nicht',
    async (level) => {
      const { app, stored, preGrant } = await afterUnreadable(level, '{"agentApi')
      app.file.failWrites = true
      await expect(preGrant()).rejects.toThrow('Journal')
      expect(await grantsOf(app)).toEqual([])
      app.file.failWrites = false
      expect(await linesOf(app, preGrant)).toEqual([{ kind: 'granted', ...stored, way: 'settings' }])
      expect(await grantsOf(app)).toMatchObject([{ level: 'see', preGranted: true }])
    }
  )

  it('schreibt Minimap eine neuere settings.json nicht, gilt sie nicht, und der nächste Start hält nichts für fremd', async () => {
    const { app, stored, preGrant } = await afterUnreadable('see', JSON.stringify({ version: 99 }))
    const lines = await linesOf(app, () => expect(preGrant()).rejects.toThrow('nicht speichern'))
    expect(lines).toEqual([
      { kind: 'granted', ...stored, way: 'settings' },
      { kind: 'granted', ...stored, way: 'not-saved' }
    ])
    expect(await grantsOf(app)).toEqual([])
  })

  it('nach einem „Beenden“, das sich nicht speichern ließ', async () => {
    const app = await started()
    const { holder, key } = await app.tokenOfWindow()
    await app.call(agentAccess.setPreGrant, { holder, level: 'control' })
    const free = blockSettings()
    await app.call(agentAccess.revoke, { holder })
    const preGrant = () => app.call(agentAccess.setPreGrant, { holder, level: 'control' })
    app.file.failWrites = true
    await expect(preGrant()).rejects.toThrow('Journal')
    expect(await grantsOf(app)).toEqual([])
    app.file.failWrites = false
    free()
    expect(await linesOf(app, preGrant)).toEqual([
      { kind: 'granted', holder: key, environment: run.folder, level: 'control', term: 'stored', way: 'settings' }
    ])
    expect(await grantsOf(app)).toMatchObject([{ level: 'control' }])
  })
})

it('ein Ende ohne schreibbares Journal heißt nach dem Neustart nicht „außerhalb von Minimap geändert“', async () => {
  const app = await started()
  const { holder } = await app.tokenOfWindow()
  await app.call(agentAccess.setPreGrant, { holder, level: 'see' })
  app.file.failWrites = true
  await app.call(agentAccess.revoke, { holder })
  expect(await app.call(grantJournal.page, { limit: 20, everyFolder: false })).toMatchObject({ value: { pending: 1 } })
  app.stop()
  app.file.failWrites = false
  expect(await linesOf(app, () => started(app.file, app.tokenFile))).toMatchObject([
    { kind: 'ended', level: 'see', way: 'unexplained' }
  ])
})

describe('hebt eine Änderung und beendet zugleich, und die Hebung scheitert', () => {
  const at = () => run.folder
  async function twoClients() {
    writeAccess({ [at()]: { 'client:a': 'see', 'client:b': 'see', 'client:c': 'control' } })
    const app = await started(undefined, tokensOf('a', 'b', 'c'))
    return { app, act: () => app.setAccess({ [at()]: { 'client:a': 'control', 'client:c': 'view' } }) }
  }
  const left = [
    { holder: { clientId: 'a' }, level: 'see' },
    { holder: { clientId: 'c' }, level: 'view' }
  ]

  it('an settings.json: Das Ende und die Senkung wirken trotzdem', async () => {
    const { app, act } = await twoClients()
    blockSettings()
    act()
    expect(await grantsOf(app)).toMatchObject(left)
  })

  it('am Journal: ebenso, und die Zeilen dafür kommen nach', async () => {
    const { app, act } = await twoClients()
    app.file.failWrites = true
    act()
    expect(await grantsOf(app)).toMatchObject(left)
    expect(storedAccess()).toEqual({ [at()]: { 'client:a': 'see', 'client:c': 'view' } })
    app.file.failWrites = false
    expect(await linesOf(app, () => app.tokenOfWindow())).toMatchObject([
      { kind: 'ended', holder: 'client:b', way: 'settings' },
      { kind: 'lowered', holder: 'client:c', level: 'view', way: 'settings' },
      { kind: 'token-created' }
    ])
  })
})

it('settings.json war beim Start nicht lesbar: nichts gilt als entfernt, und danach nichts als fremd', async () => {
  const app = await started()
  const { holder } = await app.tokenOfWindow()
  await app.call(agentAccess.setPreGrant, { holder, level: 'see' })
  const honest = readFileSync(settingsPath(), 'utf8')
  app.stop()
  writeFileSync(settingsPath(), '{"agentApi')
  const broken = await started(app.file, app.tokenFile)
  expect(await grantsOf(broken)).toEqual([])
  broken.stop()
  writeFileSync(settingsPath(), honest)
  expect(await linesOf(app, () => started(app.file, app.tokenFile))).toEqual([])
  expect(app.file.entries.filter((one) => 'level' in one)).toHaveLength(1)
})

it('settings.json war bei den ersten beiden Starts nicht lesbar: Was danach von Hand dazukommt, heißt „außerhalb“', async () => {
  writeFileSync(settingsPath(), '{"agentApi')
  const first = await started()
  first.stop()
  const app = await started(first.file, first.tokenFile)
  const { holder, key } = await app.tokenOfWindow()
  await app.call(agentAccess.setPreGrant, { holder, level: 'see' })
  app.stop()
  writeAccess({ [run.folder]: { [key]: 'see', 'client:evil': 'control' } })
  expect(await linesOf(app, () => started(app.file, app.tokenFile))).toMatchObject([
    { kind: 'granted', holder: 'client:evil', level: 'control', way: 'outside' }
  ])
})

it('dieselbe Umgebung in zwei Schreibweisen: „Beenden“ nimmt beide heraus, eine Änderung führt sie zusammen', async () => {
  const twice = {
    [run.folder]: { 'client:abc': 'see', 'client:b': 'control' },
    [`${run.folder}/`]: { 'client:abc': 'control' }
  }
  writeAccess(twice as PreGrantedAccess)
  const app = await started(undefined, tokensOf('abc', 'b'))
  const holder = { kind: 'client', clientId: 'abc' }
  expect(await linesOf(app, () => app.call(agentAccess.revoke, { holder }))).toMatchObject([
    { kind: 'ended', holder: 'client:abc', level: 'control', way: 'window-list' }
  ])
  expect(storedAccess()).toEqual({ [run.folder]: { 'client:b': 'control' } })
  app.stop()

  const other: PreGrantedAccess = {
    [run.folder]: { 'client:b': 'control', 'client:abc': 'see' },
    [`${run.folder}/`]: { 'client:abc': 'control', 'client:b': 'see' }
  }
  writeAccess(other)
  const again = await started(app.file, app.tokenFile)
  // Liste und „Vorab erteilt“ nennen je Halter einmal die Stufe, die gilt.
  expect(await grantsOf(again)).toMatchObject([{ level: 'control' }, { level: 'control' }])
  expect(await again.call(agentAccess.preGrants)).toMatchObject([{ level: 'control' }, { level: 'control' }])
  expect(await linesOf(app, () => again.call(agentAccess.setPreGrant, { holder, level: 'off' }))).toMatchObject([
    { kind: 'blocked', holder: 'client:abc', before: 'control', way: 'settings' }
  ])
  expect(storedAccess()).toEqual({ [run.folder]: { 'client:b': 'control', 'client:abc': 'off' } })
  again.stop()
  expect(await linesOf(app, () => started(app.file, app.tokenFile))).toEqual([])
})

describe('Wege mit zwei Folgen', () => {
  it('„Aus“ beendet auch die laufende Stufe, auf demselben Weg', async () => {
    const app = await started()
    const { holder, key } = await app.asking()
    await app.call(agentAccess.grant, card(holder))
    const at = { holder: key, environment: run.folder, way: 'settings' }
    expect(await linesOf(app, () => app.call(agentAccess.setPreGrant, { holder, level: 'off' }))).toEqual([
      { kind: 'blocked', ...at, term: 'stored' },
      { kind: 'ended', ...at, level: 'see', term: '15m' }
    ])
  })

  it('ein widerrufenes Token nimmt sein gespeichertes „Aus“ mit', async () => {
    const app = await started()
    const { holder, key } = await app.tokenOfWindow()
    await app.call(agentAccess.setPreGrant, { holder, level: 'off' })
    const at = { holder: key, environment: run.folder }
    expect(await linesOf(app, () => app.call(clientTokens.revoke, { clientId: holder.clientId }))).toEqual([
      { kind: 'token-revoked', ...at, way: 'window-token' },
      { kind: 'unblocked', ...at, term: 'stored', way: 'token-revoked' }
    ])
    expect(storedAccess()).toEqual({})
  })

  it('minimap token create ohne eingetragene Stufe lässt kein Token zurück; auch der Widerruf nennt create', async () => {
    const file = memoryGrantJournalFile()
    const append = file.append.bind(file)
    file.append = (notes) => (notes.some(({ kind }) => kind === 'granted') ? { reason: 'write-failed' } : append(notes))
    const app = await started(file)
    const create = ['token', 'create', '--folder', '.', '--name', 'Skript', '--level', 'see']
    expect(
      await linesOf(app, async () => expect(await app.cli(create)).toMatchObject({ reason: 'write-failed' }))
    ).toMatchObject([
      { kind: 'token-created', way: 'cli-create' },
      { kind: 'token-revoked', way: 'cli-create' }
    ])
    expect(await app.call(clientTokens.list)).toEqual([])
  })
})

it('ohne Zeile gilt auch über den allgemeinen Kanal der Einstellungen keine Stufe', async () => {
  const app = await started(undefined, tokensOf('abc'))
  app.file.failWrites = true
  app.setAccess({ [run.folder]: { 'client:abc': 'control' } })
  expect(await grantsOf(app)).toEqual([])
  app.file.failWrites = false
  app.setAccess({ [run.folder]: { 'client:abc': 'control' } })
  expect(await grantsOf(app)).toMatchObject([{ level: 'control' }])
})

it('ein Client ohne gültiges Token bekommt aus einer noch offenen Liste weder Stufe noch Zeile (REL-148)', async () => {
  const app = await started()
  const { holder } = await app.asking()
  await app.call(clientTokens.revoke, { clientId: holder.clientId })
  const lines = await linesOf(app, async () => {
    expect(await app.call(agentAccess.setPreGrant, { holder, level: 'control' })).toEqual({ reason: 'unknown-client' })
    expect(await app.call(agentAccess.grant, card(holder))).toEqual({ reason: 'no-request' })
  })
  expect(lines).toEqual([])
  expect(await grantsOf(app)).toEqual([])
})

it('„Alle beenden“ nimmt gespeicherte Stufen auch heraus, solange die Token-Datei nicht lesbar ist (REL-148)', async () => {
  const app = await started()
  const { holder, key } = await app.tokenOfWindow()
  await app.call(agentAccess.setPreGrant, { holder, level: 'control' })
  app.tokenFile.unreadable = true
  const blind = await restarted(app)
  expect(await linesOf(blind, () => blind.call(agentAccess.revokeAll))).toEqual([
    { kind: 'ended', holder: key, environment: run.folder, level: 'control', term: 'stored', way: 'window-list' }
  ])
  expect(storedAccess()).toEqual({})
  app.tokenFile.unreadable = false
  expect(await grantsOf(await restarted(blind))).toEqual([])
})

it('das Fenster liest, was außerhalb von Minimap geändert wurde, und nur seinen Ordner', async () => {
  const first = await started()
  first.stop()
  writeAccess({ [run.folder]: { 'client:evil': 'control' }, '/fremd': { 'client:evil': 'see' } })
  const app = await started(first.file, first.tokenFile)
  const page = await app.call(grantJournal.page, { limit: 20, everyFolder: false })
  expect(page).toMatchObject({
    ok: true,
    value: {
      entries: [{ kind: 'granted', holder: 'client:evil', level: 'control', way: 'outside' }, { kind: 'began' }],
      more: false,
      unreadable: 0,
      newer: false,
      pending: 0
    }
  })
})
