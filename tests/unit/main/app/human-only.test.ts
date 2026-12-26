/**
 * Erteilen und Client-Tokens im ganzen Zusammenbau (agenten-zugriff/44), ausgelöst wie in echt über die Kanäle des
 * Fensters und die Tür: Wo der Klartext eines Tokens nie steht, was der Schalter `mcpServerMinimap` nicht abschaltet, und
 * dass kein Client sich selbst Rechte gibt.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { sha256OfText } from '@src/main/adapters/node-hash'
import { runMinimapCli } from '@src/main/app/minimap-cli'
import { agentAccess } from '@src/shared/contract/agent-access'
import { clientTokens } from '@src/shared/contract/client-tokens'
import { grantJournal } from '@src/shared/contract/grant-journal'
import { mcpEndpoint } from '@src/shared/contract/mcp-endpoint'
import { settings } from '@src/shared/contract/settings'
import { memoryJournal } from '@tests/fakes/event-journal'
import { memoryAgentDoor } from '@tests/fakes/agent-door'
import { fakePage } from '@tests/fakes/connection'
import { run, settle, started, useComposeFolder } from './compose-fakes'
import { card, started as startedApp } from './grant-journal.testutil'

useComposeFolder()

/** Der Text jeder Datei im Datenordner der App. */
const written = (): string =>
  readdirSync(run.folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => readFileSync(join(entry.parentPath, entry.name), 'utf8'))
    .join('\n')

it('der Klartext steht nur in der Antwort: nicht in Protokoll, Überwachung, Ereignis, Journal oder Fehlertext', async () => {
  const events = memoryJournal()
  const page = fakePage(1)
  started.pages = [page]
  const app = await startedApp(undefined, undefined, { eventJournal: () => events })
  const { token, holder } = await app.asking()
  await app.call(agentAccess.grant, card(holder, 'see', '1h'))
  await app.call(agentAccess.setPreGrant, { holder, level: 'control' })
  expect(await app.cli(['client-tokens', 'create', '--name', 'Zweites'], token)).toMatchObject({ reason: 'human-only' })

  // Ein Fehler, der mitten im Anlegen und im Widerrufen kommt.
  app.file.failWrites = true
  const failures = [await app.call(clientTokens.create, { name: 'Neu' })]
  app.file.failWrites = false
  app.tokenFile.failWrites = true
  failures.push(await app.call(clientTokens.create, { name: 'Neu' }))
  failures.push(await app.call(clientTokens.revoke, { clientId: holder.clientId }))
  expect(failures).toEqual(failures.map(() => ({ reason: 'write-failed' })))

  const monitor = await app.call(mcpEndpoint.monitor)
  const listed = await app.call(clientTokens.list)
  const journal = await app.call(grantJournal.page, { limit: 50, everyFolder: true })
  app.stop()
  await settle()
  const places = {
    Protokoll: readFileSync(join(run.folder, 'logs', 'main.log'), 'utf8'),
    Dateien: written(),
    Überwachung: JSON.stringify(monitor),
    Ereignisse: JSON.stringify(events),
    Fenster: JSON.stringify(page.send.mock.calls),
    Journal: JSON.stringify([app.file.entries, journal]),
    Fehlertext: JSON.stringify(failures),
    Liste: JSON.stringify(listed)
  }
  // Ohne Inhalt suchte der Test ins Leere.
  expect(places.Protokoll).toContain('agent-api.grant-journal')
  expect(places.Ereignisse).toContain('access.granted')
  expect(places.Fenster).toContain(clientTokens.changed.channel)
  expect(places.Journal).toContain('token-created')
  const secret = token.slice('mmc_'.length)
  for (const [place, text] of Object.entries(places))
    for (const part of [secret, sha256OfText(token)]) expect(text, place).not.toContain(part)
})

it('der Schalter mcpServerMinimap schaltet die Tür ab, nicht die Karte und nicht die Token-Verwaltung', async () => {
  const app = await startedApp()
  const { holder, token } = await app.asking()
  await app.send(settings.set, { key: 'mcpServerMinimap', value: false })
  expect(await app.cli(['ecs', 'inspect'], token)).toMatchObject({ reason: 'server-disabled' })

  expect(await app.call(agentAccess.grant, card(holder))).toEqual({ ok: true })
  await app.call(agentAccess.setPreGrant, { holder, level: 'control' })
  expect(await app.call(agentAccess.list)).toMatchObject({ grants: [{ holder, level: 'control' }], requests: [] })
  const made = await app.tokenOfWindow()
  expect(await app.call(clientTokens.list)).toHaveLength(2)
  expect(await app.call(clientTokens.revoke, { clientId: made.holder.clientId })).toEqual({ ok: true })
  expect(await app.call(grantJournal.page, { limit: 5, everyFolder: false })).toMatchObject({ ok: true })
})

it('ein Client mit „Steuern“ gibt weder sich noch anderen etwas, und die Übersicht der CLI nennt es ihm nicht', async () => {
  const app = await startedApp()
  const { holder, token } = await app.tokenOfWindow()
  await app.call(agentAccess.setPreGrant, { holder, level: 'control' })
  const before = [await app.call(agentAccess.list), await app.call(clientTokens.list), app.file.entries.length]
  const who = JSON.stringify(holder)
  for (const argv of [
    ['access', 'grant', '--holder', who, '--level', 'control', '--duration', 'app'],
    ['access', 'pre-grant', '--holder', who, '--level', 'control'],
    ['client-tokens', 'create', '--name', 'Zweites'],
    ['client-tokens', 'revoke', '--client-id', holder.clientId]
  ])
    expect(await app.cli(argv, token), argv.join(' ')).toMatchObject({ ok: false, reason: 'human-only' })
  expect([await app.call(agentAccess.list), await app.call(clientTokens.list), app.file.entries.length]).toEqual(before)

  const known = (await app.cli(['catalog', 'list'], token)).result as { operations: { id: string }[] }
  expect(known.operations.map(({ id }) => id)).toContain('board.show')
  expect(known.operations.filter(({ id }) => /^(access|client-tokens)\./.test(id))).toEqual([])
})

it('auch ohne laufende App nennt die Übersicht der CLI nicht, was nur der Mensch auslöst', async () => {
  const { client } = memoryAgentDoor()
  const { stdout } = await runMinimapCli({ argv: ['--help'], env: {}, cwd: '/', locale: 'de', door: client })
  expect(stdout).toContain('board show')
  expect(stdout).not.toMatch(/^ {2}(access|client-tokens) /m)
})
