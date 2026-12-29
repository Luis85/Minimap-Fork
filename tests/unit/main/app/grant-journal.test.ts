/**
 * Das Journal der Erteilungen im ganzen Zusammenbau (agenten-zugriff/45, E84): je Weg, der eine Stufe oder ein Token
 * setzt, seine Zeile, ausgelöst wie in echt, also über die Kanäle des Fensters und `minimap token` an der Tür. Dazu, dass
 * ohne Zeile keine Stufe gilt und nirgends ein Token steht.
 */
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { composeHeadless } from '@src/main/app/compose'
import type { PreGrantedAccess } from '@src/main/agent-api'
import { autopilotLocks } from '@src/main/adapters/app-data/autopilot-locks'
import { nodeGitFiles } from '@src/main/adapters/node-files/git-files'
import { fileGrantJournal } from '@src/main/adapters/grant-journal'
import { sha256OfText } from '@src/main/adapters/node-hash'
import type { GrantWay } from '@src/shared/agent-api/grant-journal'
import { readAutopilotConfig } from '@src/shared/autopilot/config'
import { absolutePath } from '@src/shared/brands'
import { agentAccess } from '@src/shared/contract/agent-access'
import { clientTokens } from '@src/shared/contract/client-tokens'
import { settings } from '@src/shared/contract/settings'
import { memoryGrantJournalFile } from '@tests/fakes/grant-journal'
import { fakeShell, parts, run, settle, useComposeFolder } from './compose-fakes'
import { card, linesOf, started, startedOver, type App } from './grant-journal.testutil'

useComposeFolder()

describe('jeder Weg mit seiner Zeile', () => {
  it('die Karte: erteilen, heben, senken und ablehnen', async () => {
    const app = await started()
    const { holder, key, token } = await app.asking()
    const at = { holder: key, environment: run.folder, way: 'window-card' }
    expect(await linesOf(app, () => app.call(agentAccess.grant, card(holder)))).toEqual([
      { kind: 'granted', ...at, level: 'see', term: '15m' }
    ])
    const change = ['ecs', 'edit', '--expected', 'null', '--gap', '32']
    expect(await app.cli(change, token)).toMatchObject({ reason: 'access-pending' })
    expect(await linesOf(app, () => app.call(agentAccess.grant, card(holder, 'control', '1h')))).toEqual([
      { kind: 'raised', ...at, level: 'control', before: 'see', term: '1h' }
    ])
    await app.call(agentAccess.revoke, { holder })
    const other = await app.asking()
    expect(await linesOf(app, () => app.call(agentAccess.decline, { holder: other.holder }))).toEqual([
      { kind: 'declined', holder: other.key, environment: run.folder, level: 'see', way: 'window-card' }
    ])
  })

  it('die Einstellungen: vorab erteilen, heben und auf „Aus“ stellen', async () => {
    const app = await started()
    const { holder, key } = await app.tokenOfWindow()
    const at = { holder: key, environment: run.folder, term: 'stored', way: 'settings' }
    const set = (level: string) => linesOf(app, () => app.call(agentAccess.setPreGrant, { holder, level }))
    expect(await set('see')).toEqual([{ kind: 'granted', ...at, level: 'see' }])
    expect(await set('control')).toEqual([{ kind: 'raised', ...at, level: 'control', before: 'see' }])
    expect(await set('control')).toEqual([])
    expect(await set('off')).toEqual([{ kind: 'blocked', ...at, before: 'control' }])
  })

  it('der allgemeine Kanal der Einstellungen erteilt nichts mehr, in keinem Ordner (agenten-zugriff/44)', async () => {
    const app = await started()
    const access: PreGrantedAccess = { [run.folder]: { 'client:abc': 'control' }, '/fremd': { 'client:abc': 'see' } }
    expect(await linesOf(app, () => app.setAccess(access))).toEqual([])
    expect(await app.call(agentAccess.list)).toEqual({ grants: [], requests: [] })
    expect(await app.call(settings.all)).toMatchObject({ agentApiAccess: {} })
    expect(readFileSync(join(run.folder, 'logs', 'main.log'), 'utf8')).toContain('settings.set')
  })

  it('minimap token: anlegen mit „Sehen“, wieder erteilen und widerrufen', async () => {
    const app = await started()
    const about = (way: GrantWay) => ({ holder: expect.stringMatching(/^client:/), environment: run.folder, way })
    const create = () => app.cli(['token', 'create', '--folder', '.', '--name', 'Skript', '--level', 'see'])
    expect(await linesOf(app, create)).toEqual([
      { kind: 'token-created', name: 'Skript', ...about('cli-create') },
      { kind: 'granted', ...about('cli-create'), level: 'see', term: 'app' }
    ])
    expect(await linesOf(app, () => app.cli(['token', 'grant', '--name', 'Skript']))).toEqual([
      { kind: 'granted', ...about('cli-grant'), level: 'see', term: 'app' }
    ])
    expect(await linesOf(app, () => app.cli(['token', 'revoke', '--name', 'Skript']))).toEqual([
      { kind: 'ended', ...about('token-revoked'), level: 'see', term: 'app' },
      { kind: 'token-revoked', ...about('cli-revoke') }
    ])
  })

  it('das Fenster der Client-Tokens: anlegen und widerrufen, samt der vorab erteilten Stufe', async () => {
    const app = await started()
    let client: Awaited<ReturnType<App['tokenOfWindow']>> | undefined
    const about = { environment: run.folder, way: 'window-token' }
    expect(await linesOf(app, async () => (client = await app.tokenOfWindow()))).toEqual([
      { kind: 'token-created', holder: client!.key, name: 'Codex', ...about }
    ])
    const { holder, key } = client!
    await app.call(agentAccess.setPreGrant, { holder, level: 'see' })
    expect(await linesOf(app, () => app.call(clientTokens.revoke, { clientId: holder.clientId }))).toEqual([
      { kind: 'ended', holder: key, environment: run.folder, level: 'see', term: 'stored', way: 'token-revoked' },
      { kind: 'token-revoked', holder: key, ...about }
    ])
  })

  it('ein Token, das sich nicht speichern ließ, steht nicht als gültig da', async () => {
    const app = await started()
    app.tokenFile.failWrites = true
    expect(await linesOf(app, () => app.call(clientTokens.create, { name: 'Neu' }))).toMatchObject([
      { kind: 'token-created', name: 'Neu' },
      { kind: 'token-revoked', way: 'window-token' }
    ])
  })

  it('beenden, einzeln und alle: die laufende und die gespeicherte Stufe', async () => {
    const app = await started()
    const { holder, key } = await app.asking()
    const ended = { kind: 'ended', holder: key, environment: run.folder, level: 'see', way: 'window-list' }
    for (const end of [() => app.call(agentAccess.revoke, { holder }), () => app.call(agentAccess.revokeAll)]) {
      await app.cli(['token', 'grant', '--name', 'Codex'])
      await app.call(agentAccess.setPreGrant, { holder, level: 'see' })
      expect(await linesOf(app, end)).toEqual([
        { ...ended, term: 'app' },
        { ...ended, term: 'stored' }
      ])
    }
  })

  it('die Frist läuft ab', async () => {
    const app = await started()
    const { holder, key } = await app.asking()
    await app.call(agentAccess.grant, card(holder))
    const later = Date.now() + 15 * 60_000 + 1
    vi.spyOn(Date, 'now').mockReturnValue(later)
    onTestFinished(() => void vi.restoreAllMocks())
    expect(await linesOf(app, () => app.call(agentAccess.list))).toEqual([
      { kind: 'ended', holder: key, environment: run.folder, level: 'see', term: '15m', way: 'expired' }
    ])
  })

  it('der Kern endet: die laufende Stufe, nicht die gespeicherte; der nächste Start trägt nichts nach', async () => {
    const app = await started()
    const { holder, key } = await app.asking()
    await app.call(agentAccess.grant, card(holder))
    await app.call(agentAccess.setPreGrant, { holder, level: 'see' })
    expect(await linesOf(app, app.stop)).toEqual([
      { kind: 'ended', holder: key, environment: run.folder, level: 'see', term: '15m', way: 'core-ended' }
    ])
    expect(await linesOf(app, () => started(app.file, app.tokenFile))).toEqual([])
  })
})

describe('von Hand geändert, über echten Dateien', () => {
  it('nach dem Drehen bleibt eine ehrliche Erteilung unauffällig, eine eingetragene fällt einmal auf', async () => {
    // Je Datei etwa ein Eintrag: Der erste steht beim nächsten Start längst in einer gedrehten Datei.
    const journal = () => fileGrantJournal(join(run.folder, 'agent-api'), 300)
    const read = () => {
      const content = journal().read()
      return 'entries' in content ? content.entries : []
    }
    const first = await startedOver(journal())
    const { holder, key } = await first.tokenOfWindow()
    await first.call(agentAccess.setPreGrant, { holder, level: 'see' })
    for (let at = 0; at < 3; at++) await first.cli(['token', 'grant', '--name', 'Codex'])
    first.stop()
    await settle()
    const files = readdirSync(join(run.folder, 'agent-api')).filter((name) => name.startsWith('grants-'))
    expect(files.length).toBeGreaterThan(2)

    const honest = read()
    const second = await startedOver(journal())
    second.stop()
    expect(read()).toEqual(honest)

    const path = join(run.folder, 'folder-settings.json')
    const stored = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>
    expect(stored[run.folder]).toEqual({ 'core.agentApiAccess': { [key]: 'see' } })
    const byHand = { ...stored, [run.folder]: { 'core.agentApiAccess': { [key]: 'control', 'client:fremd': 'see' } } }
    writeFileSync(path, JSON.stringify(byHand))
    for (let at = 0; at < 2; at++) (await startedOver(journal())).stop()
    expect(read().slice(honest.length)).toMatchObject([
      { kind: 'raised', holder: key, level: 'control', before: 'see', way: 'outside' },
      { kind: 'granted', holder: 'client:fremd', level: 'see', way: 'outside' }
    ])
  })
})

describe('ohne Zeile keine Stufe (Leitsatz)', () => {
  it('Karte, Einstellung, minimap token und ein neues Token antworten mit einem Grund, und nichts gilt', async () => {
    const app = await started()
    const { holder, token } = await app.asking()
    app.file.failWrites = true
    expect(await app.call(agentAccess.grant, card(holder))).toEqual({ reason: 'not-recorded' })
    await expect(app.call(agentAccess.setPreGrant, { holder, level: 'see' })).rejects.toThrow('Nicht erteilt')
    for (const command of [['grant'], ['create', '--folder', run.folder]])
      expect(await app.cli(['token', ...command, '--name', 'Codex'])).toMatchObject({ reason: 'not-recorded' })
    expect(await app.call(clientTokens.create, { name: 'Neu' })).toEqual({ reason: 'write-failed' })
    expect(app.tokenFile.written()).not.toContain('Neu')
    expect(await app.call(agentAccess.list)).toMatchObject({ grants: [], requests: [{ holder, level: 'see' }] })
    // Die Anfrage ist noch offen; sobald sich das Journal schreiben lässt, geht es weiter.
    expect(await app.cli(['ecs', 'inspect'], token)).toMatchObject({ reason: 'access-pending' })
    app.file.failWrites = false
    expect(await app.call(agentAccess.grant, card(holder))).toEqual({ ok: true })
  })

  it('die Karte: „Ansicht“ gilt länger als die laufende Frist und darum nicht; „Sehen“ läuft weiter bis dahin', async () => {
    const app = await started()
    const { holder, key, token } = await app.asking()
    await app.call(agentAccess.grant, card(holder))
    expect(await app.cli(['ecs', 'edit', '--expected', 'null', '--gap', '32'], token)).toMatchObject({
      reason: 'access-pending'
    })
    app.file.failWrites = true
    expect(await app.call(agentAccess.grant, card(holder, 'view'))).toEqual({ reason: 'not-recorded' })
    expect(await app.call(agentAccess.list)).toMatchObject({
      grants: [{ holder, level: 'see', until: expect.any(Number) }],
      requests: [{ holder, level: 'control' }]
    })
    app.file.failWrites = false
    expect(await linesOf(app, () => app.call(agentAccess.grant, card(holder, 'view')))).toEqual([
      {
        ...{ kind: 'lowered', holder: key, environment: run.folder, way: 'window-card' },
        ...{ level: 'view', before: 'see', term: 'app' }
      }
    ])
    expect(await app.call(agentAccess.list)).toMatchObject({ grants: [{ level: 'view', until: 'app' }], requests: [] })
  })

  it('minimap token grant verlängert ohne Zeile nicht; was schon bis zum Ende des Kerns gilt, bestätigt es', async () => {
    const app = await started()
    const { holder } = await app.asking()
    await app.call(agentAccess.grant, card(holder))
    const grant = () => app.cli(['token', 'grant', '--name', 'Codex'])
    app.file.failWrites = true
    expect(await grant()).toMatchObject({ ok: false, reason: 'not-recorded' })
    expect(await app.call(agentAccess.list)).toMatchObject({ grants: [{ level: 'see', until: expect.any(Number) }] })
    app.file.failWrites = false
    expect(await grant()).toMatchObject({ ok: true })
    app.file.failWrites = true
    expect(await grant()).toMatchObject({ ok: true, result: { level: 'see' } })
    expect(await app.call(agentAccess.list)).toMatchObject({ grants: [{ level: 'see', until: 'app' }] })
  })

  it('die Einstellungen: Gespeichert gilt länger als jede Frist, auch eine niedrigere Stufe; gespeichert gesenkt wirkt', async () => {
    const app = await started()
    const { holder } = await app.asking()
    await app.call(agentAccess.grant, card(holder))
    const set = (level: string) => app.call(agentAccess.setPreGrant, { holder, level })
    app.file.failWrites = true
    for (const level of ['view', 'see', 'control']) await expect(set(level)).rejects.toThrow('Nicht erteilt')
    expect(await app.call(agentAccess.list)).toMatchObject({ grants: [{ level: 'see', preGranted: false }] })
    app.file.failWrites = false
    await set('control')
    await app.call(agentAccess.revoke, { holder })
    await set('control')
    app.file.failWrites = true
    await set('see')
    expect(await app.call(agentAccess.list)).toMatchObject({ grants: [{ level: 'see', preGranted: true }] })
    await set('off')
    expect(await app.call(agentAccess.list)).toMatchObject({ grants: [] })
  })

  it('die Karte: „Ansicht“, die schon vorab erteilt ist, nimmt nur und gilt darum sofort; mehr oder länger nicht', async () => {
    const app = await started()
    const { holder, key, token } = await app.asking()
    await app.call(agentAccess.setPreGrant, { holder, level: 'view' })
    await app.call(agentAccess.grant, card(holder))
    expect(await app.cli(['ecs', 'edit', '--expected', 'null', '--gap', '32'], token)).toMatchObject({
      reason: 'access-pending'
    })
    app.file.failWrites = true
    for (const more of [card(holder, 'control'), card(holder, 'see', '1h')])
      expect(await app.call(agentAccess.grant, more)).toEqual({ reason: 'not-recorded' })
    expect(await app.call(agentAccess.grant, card(holder, 'view'))).toEqual({ ok: true })
    expect(await app.call(agentAccess.list)).toMatchObject({ grants: [{ level: 'view', until: 'app' }], requests: [] })
    app.file.failWrites = false
    expect(await linesOf(app, app.stop)).toMatchObject([
      { kind: 'lowered', holder: key, level: 'view', before: 'see', term: 'app' },
      { kind: 'ended', holder: key, level: 'view', way: 'core-ended' }
    ])
  })

  it.each(['view', 'control'])(
    'nach „Beenden“ gibt settings.set „Steuern“ nicht zurück (agenten-zugriff/44); „%s“ vorab erteilt braucht seine eigene Zeile',
    async (level) => {
      const app = await started()
      const { holder, key } = await app.tokenOfWindow()
      const set = () => app.call(agentAccess.setPreGrant, { holder, level })
      await app.call(agentAccess.setPreGrant, { holder, level: 'see' })
      await app.call(agentAccess.revoke, { holder })
      app.setAccess({ [run.folder]: { [key]: 'control' } })
      expect(await app.call(agentAccess.list)).toMatchObject({ grants: [] })
      app.file.failWrites = true
      await expect(set()).rejects.toThrow('Nicht erteilt')
      expect(await app.call(agentAccess.list)).toMatchObject({ grants: [] })
      app.file.failWrites = false
      expect(await linesOf(app, set)).toEqual([
        { kind: 'granted', holder: key, environment: run.folder, level, term: 'stored', way: 'settings' }
      ])
      expect(await app.call(agentAccess.list)).toMatchObject({ grants: [{ level, preGranted: true }] })
      app.stop()
      expect(await linesOf(app, () => started(app.file, app.tokenFile))).toEqual([])
    }
  )

  it('beenden geht trotzdem', async () => {
    const app = await started()
    const { holder, key } = await app.asking()
    await app.call(agentAccess.grant, card(holder))
    app.file.failWrites = true
    await app.call(agentAccess.revoke, { holder })
    expect(await app.call(agentAccess.list)).toEqual({ grants: [], requests: [] })
    app.file.failWrites = false
    expect(await linesOf(app, () => app.tokenOfWindow())).toMatchObject([
      { kind: 'ended', holder: key, way: 'window-list' },
      { kind: 'token-created' }
    ])
  })
})

describe('was nie darin steht und wer es nie liest', () => {
  it('kein Token, kein Hash und kein Kürzel, weder im Journal noch im Protokoll', async () => {
    const app = await started()
    const { token, holder } = await app.asking()
    await app.call(agentAccess.grant, card(holder))
    app.file.failWrites = true
    await app.cli(['token', 'grant', '--name', 'Codex'])
    app.stop()
    const said = [JSON.stringify(app.file.entries), readFileSync(join(run.folder, 'logs', 'main.log'), 'utf8')]
    expect(said[0]).toContain('token-created')
    expect(said[1]).toContain('agent-api.grant-journal')
    const secret = token.slice('mmc_'.length)
    for (const text of said)
      for (const part of [secret, secret.slice(0, 4), sha256OfText(token)]) expect(text).not.toContain(part)
    // Das Protokoll nennt auch keinen Halter und keine Stufe.
    expect(said[1]).not.toContain(holder.clientId)
  })

  it('ein Client bekommt es mit keiner Stufe, und seine Frage öffnet keine Anfrage', async () => {
    const app = await started()
    const { token, holder } = await app.tokenOfWindow()
    for (const level of ['off', 'view', 'see', 'control']) {
      await app.call(agentAccess.setPreGrant, { holder, level })
      expect(await app.cli(['access', 'journal'], token), level).toMatchObject({ ok: false, reason: 'human-only' })
    }
    expect(await app.call(agentAccess.list)).toMatchObject({ requests: [] })
  })
})

it('ohne Fenster (minimap autopilot) wird das Journal nicht einmal geöffnet', async () => {
  execFileSync('git', ['init', '-q', run.folder])
  const grantJournalFile = vi.fn(() => memoryGrantJournalFile())
  const request = {
    root: absolutePath(run.folder),
    config: readAutopilotConfig({}),
    changed: vi.fn(),
    ready: vi.fn(),
    failed: vi.fn()
  }
  const autopilot = composeHeadless(
    { ...parts(), grantJournalFile, gitFiles: nodeGitFiles, autopilotLocks },
    fakeShell().shell,
    request
  )
  try {
    await vi.waitFor(() => expect(request.ready).toHaveBeenCalledOnce(), { timeout: 5000 })
    expect(grantJournalFile).not.toHaveBeenCalled()
  } finally {
    autopilot.dispose()
  }
})
