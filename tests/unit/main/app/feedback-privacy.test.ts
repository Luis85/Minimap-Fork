/** Rückmeldungen im laufenden Hauptprozess (release/08): Nur das bestätigende Fenster darf senden. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as v from 'valibot'
import { expect, it, onTestFinished, vi } from 'vitest'
import { compose } from '@src/main/app/compose'
import { APP_FILES } from '@src/main/ports/app-data'
import type { FeedbackGitHub } from '@src/main/ports/feedback-github'
import { feedbackSave } from '@src/shared/agent-api/operations/give-feedback'
import { coreStatus } from '@src/shared/agent-api/operations/see-how-the-core-is'
import { agentAccess } from '@src/shared/contract/agent-access'
import { clientTokens } from '@src/shared/contract/client-tokens'
import { feedback } from '@src/shared/contract/feedback'
import { mcpEndpoint } from '@src/shared/contract/mcp-endpoint'
import { refOf } from '@src/shared/feedback'
import { fakePage } from '@tests/fakes/connection'
import { memoryJournal } from '@tests/fakes/event-journal'
import { fakeMcpHttpHost, memoryTokenFile } from '@tests/fakes/mcp-endpoint'
import { author, fields, issue, valueOf } from '../agent-api/feedback.testutil'
import { fakeShell, parts, run, settle, started, useComposeFolder } from './compose-fakes'

useComposeFolder()

const draft = { ...fields, title: 'Privattitel08', description: 'Privattext08', steps: 'Privatschritte08' }

async function start() {
  const page = fakePage(1)
  const other = fakePage(2)
  started.pages = [page, other]
  const { shell, invoke } = fakeShell()
  const given = parts()
  const events = memoryJournal()
  const http = fakeMcpHttpHost()
  const tokenFile = memoryTokenFile()
  const github = {
    account: vi.fn<FeedbackGitHub['account']>().mockResolvedValue({ value: author }),
    create: vi.fn<FeedbackGitHub['create']>(async (_post, record) =>
      record(Date.parse('2026-12-29T10:00:00Z')) ? { value: issue } : { reason: 'unavailable' as const }
    ),
    find: vi.fn<FeedbackGitHub['find']>()
  }
  const app = compose(
    {
      ...given,
      github: { ...given.github, feedback: github },
      eventJournal: () => events,
      mcpEndpoint: () => ({ http, tokenFile })
    },
    shell
  )
  onTestFinished(() => app.dispose())
  await settle()
  const call = async (entry: { channel: string }, input?: unknown, sender = page) =>
    invoke(entry.channel, sender, input)
  return { call, page, other, events, github, http, tokenFile, app }
}

async function setup() {
  const running = await start()
  const { call, http, tokenFile } = running
  expect(await call(mcpEndpoint.renewToken)).toEqual({ ok: true })
  const state = v.parse(mcpEndpoint.start.output, await call(mcpEndpoint.start))
  if (state.state !== 'running') throw new Error(state.state)
  const admitted = http.handlers()?.admit({
    method: 'POST',
    path: '/mcp/minimap',
    host: `127.0.0.1:${state.port}`,
    origin: undefined,
    authorization: `Bearer ${tokenFile.content}`
  })
  if (!admitted || 'reason' in admitted) throw new Error(admitted?.reason ?? 'Kein MCP-Host')
  const made = v.parse(clientTokens.create.output, await call(clientTokens.create, { name: 'Codex' }))
  if ('reason' in made) throw new Error(made.reason)
  const holder = { kind: 'client', clientId: made.entry.clientId }
  await call(agentAccess.setPreGrant, { holder, level: 'control' })
  const client = { session: 's', server: admitted.server, name: 'codex', version: '1' }
  const ask = (operation: string, input: unknown) =>
    admitted.handler.call({
      client,
      clientToken: made.token,
      folder: run.folder,
      tool: 'call-operation',
      arguments: { operation, input }
    })
  expect(await ask(coreStatus.id, {})).toMatchObject({ isError: false, structured: { result: { access: 'control' } } })
  return { ...running, ask }
}

type App = Awaited<ReturnType<typeof setup>>

async function preview({ call }: App) {
  const { registration } = valueOf(v.parse(feedback.open.output, await call(feedback.open)))
  const edit = { registration, sequence: 1, edit: { fields: draft } }
  const row = valueOf(v.parse(feedback.save.output, await call(feedback.save, edit)))
  const ref = refOf(row)
  const { token, post } = valueOf(v.parse(feedback.preview.output, await call(feedback.preview, ref)))
  expect(post.title).toBe(draft.title)
  expect(post.body).toContain(draft.description)
  expect(post.body).toContain(draft.steps)
  return { edit, ref, submit: { ...ref, token }, post }
}

async function checkPrivacy({ call, events, page, other, app }: App, token: string, failures: unknown[]) {
  const monitor = await call(mcpEndpoint.monitor)
  // Erst nach der gebündelten Meldung sind auch die Sendungen an beide Seiten vollständig.
  await vi.waitFor(() => {
    for (const window of [page, other])
      expect(window.send).toHaveBeenCalledWith(mcpEndpoint.monitorChanged.channel, monitor)
  })
  app.dispose()
  await settle()
  const log = readFileSync(join(run.folder, 'logs', 'main.log'), 'utf8')
  expect(log).toContain('mcp-endpoint.running')
  expect(events.events).toContainEqual(expect.objectContaining({ name: 'mcp-endpoint.token-renewed' }))
  const { calls } = v.parse(mcpEndpoint.monitor.output, monitor).servers.minimap
  expect(calls).toContainEqual(expect.objectContaining({ tool: 'core_status', outcome: 'ok' }))
  const places = {
    log,
    monitor,
    events: events.events,
    page: page.send.mock.calls,
    other: other.send.mock.calls,
    failures
  }
  for (const [place, value] of Object.entries(places)) {
    const text = JSON.stringify(value, (_key, item: unknown) =>
      item instanceof Error ? { ...item, message: item.message, stack: item.stack } : item
    )
    for (const secret of [draft.title, draft.description, draft.steps, issue.url, token])
      expect(text, place).not.toContain(secret)
  }
  return calls
}

it('hält Entwurf, Link und Zustimmung aus Protokoll, Überwachung, Ereignissen und Fehlern heraus', async () => {
  const app = await setup()
  const { call, other, github } = app
  const { submit, post } = await preview(app)
  valueOf(v.parse(feedback.open.output, await call(feedback.open, undefined, other)))
  const refused = await call(feedback.publish, submit, other)
  expect(refused).toEqual({ reason: 'expired' })
  expect(github.create).not.toHaveBeenCalled()

  const published = await call(feedback.publish, submit)
  expect(published).toMatchObject({ ok: true, value: { draft: { status: { kind: 'published', issue } } } })
  expect(github.create).toHaveBeenCalledOnce()
  expect(github.create.mock.calls[0]?.[0]).toEqual(post)
  const profile = readFileSync(join(run.folder, APP_FILES.feedbackDrafts), 'utf8')
  expect(profile).toContain(issue.url)
  expect(profile).not.toContain(submit.token)

  // Ein echter Routerfehler mit allen vertraulichen Angaben in der verworfenen Eingabe.
  const invalid = { ...submit, token: submit.token + '!', ...draft, url: issue.url }
  const error = await call(feedback.publish, invalid).catch((reason: unknown) => reason)
  expect(error).toBeInstanceOf(Error)
  expect(error).toMatchObject({ message: expect.stringContaining(feedback.publish.channel), stack: expect.any(String) })
  await checkPrivacy(app, submit.token, [refused, error])
})

it('gibt auch bei einer Ausnahme des GitHub-Zugangs nur den Fehlergrund weiter', async () => {
  const app = await setup()
  const { submit, post } = await preview(app)
  app.github.create.mockRejectedValueOnce(new Error([post.title, post.body, issue.url, submit.token].join(' ')))
  const failed = await app.call(feedback.publish, submit)
  expect(app.github.create).toHaveBeenCalledOnce()
  expect(failed).toEqual({ reason: 'unavailable' })
  await checkPrivacy(app, submit.token, [failed])
})

it('hält den Versuch bei verlorener GitHub-Antwort unklar und seine Inhalte aus der Diagnose heraus', async () => {
  const app = await setup()
  const { call, github } = app
  const { edit, submit, post } = await preview(app)
  const attemptedAt = Date.parse('2026-12-29T10:00:00Z')
  const recorded = vi.fn()
  github.create.mockImplementationOnce(async (_post, record) => {
    recorded(record(attemptedAt))
    throw new Error([post.title, post.body, issue.url, submit.token].join(' '))
  })

  const failed = await call(feedback.publish, submit)
  expect(recorded).toHaveBeenCalledExactlyOnceWith(true)
  expect(failed).toEqual({ reason: 'unclear' })
  const retry = await call(feedback.publish, submit)
  expect(retry).toEqual({ reason: 'expired' })
  expect(github.create).toHaveBeenCalledOnce()

  const saved = await call(feedback.read, { registration: edit.registration, id: submit.id })
  expect(saved).toMatchObject({
    value: { id: submit.id, fields: draft, status: { kind: 'unclear', post, attemptedAt } }
  })
  await checkPrivacy(app, submit.token, [failed, retry])
})

it('weist einen erkannten MCP-Client mit „Steuern“ auch mit der gültigen Zustimmung des Fensters ab', async () => {
  const app = await setup()
  const { edit, ref, submit } = await preview(app)
  const failures = [
    await app.ask(feedbackSave.id, edit),
    await app.ask(feedback.preview.operation, ref),
    await app.ask(feedback.publish.operation, submit)
  ]
  for (const refusal of failures) expect(refusal).toMatchObject({ isError: true, structured: { reason: 'human-only' } })
  expect(app.github.account).toHaveBeenCalledOnce()
  expect(app.github.create).not.toHaveBeenCalled()
  const calls = await checkPrivacy(app, submit.token, failures)
  for (const tool of ['feedback_save', 'feedback_preview', 'feedback_publish'])
    expect(calls).toContainEqual(expect.objectContaining({ tool, outcome: 'human-only' }))
})
