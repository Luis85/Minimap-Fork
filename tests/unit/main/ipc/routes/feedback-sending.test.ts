/** Nur offene Dialoge sehen den laufenden, bereits gesicherten POST (release/08). */
import { expect, it, vi } from 'vitest'
import type { OperationHandler } from '@src/main/agent-api'
import type { AgentCall } from '@src/shared/agent-api/define-operation'
import { feedback as api } from '@src/shared/contract/feedback'
import { refOf } from '@src/shared/feedback'
import { fakePage } from '@tests/fakes/connection'
import { deferred } from '@tests/support/deferred'
import { attemptedAt } from '../../agent-api/feedback-service.testutil'
import { fields, issue, valueOf } from '../../agent-api/feedback.testutil'
import { closed, delayScope, setup } from './feedback.testutil'

async function prepared() {
  const box = setup()
  const { call, page, github, feedback } = box
  const { registration, ref } = await box.begin()
  const { token } = valueOf(await call(api.preview, ref, page))
  const reply = deferred<Awaited<ReturnType<typeof github.create>>>()
  github.create.mockImplementationOnce(async (_post, record) => {
    if (!record(attemptedAt)) return { reason: 'unavailable' }
    return reply.promise
  })
  const publish = () => call(api.publish, { ...ref, token }, page)
  const open = async (other = page) => valueOf(await call(api.open, undefined, other))
  const attempt = () => valueOf(feedback.drafts.read(ref.id))
  return { ...box, registration, ref, reply, publish, open, attempt }
}

/** Der echte Handler liest sofort, seine Antwort kann ein anderer Aufruf überholen. */
function holdReply<Op extends AgentCall>(handler: OperationHandler<Op>) {
  const captured = deferred<{ signal: AbortSignal; reply: Awaited<ReturnType<typeof handler.run>> }>()
  const wait = deferred<void>()
  const run = handler.run
  handler.run = async (request) => {
    handler.run = run
    const reply = await run(request)
    captured.resolve({ signal: request.signal, reply })
    await wait.promise
    return reply
  }
  return { captured: captured.promise, release: wait.resolve }
}

it('zeigt den laufenden POST nach erneutem Öffnen und im zweiten Fenster nur an der richtigen Fassung', async () => {
  const { call, page, registration, ref, reply, publish, open, attempt, store, feedback, github } = await prepared()
  const other = fakePage(2)
  const second = await open(other)
  const first = { registration }
  const different = valueOf(await call(api.save, { ...first, sequence: 2, edit: { fields } }, page))
  const pending = publish()
  const row = attempt()
  const target = refOf(row)
  expect(row.status.kind).toBe('unclear')
  expect(row.revision).toBeGreaterThan(ref.revision)
  expect(await call(api.close, first, page)).toBe(true)
  const fresh = await open()
  const summary = { ...target, title: fields.title, state: 'unclear', updatedAt: row.updatedAt }
  const list = valueOf(feedback.drafts.list())
  expect(list.find(({ id }) => id === row.id)).toEqual(summary)
  expect(store.read()).toEqual({ value: { drafts: expect.arrayContaining([row, different]) } })
  expect(row).not.toHaveProperty('sending')
  const visible = list.map((draft) => (draft.id === row.id ? { ...summary, sending: true } : draft))
  expect(fresh.drafts).toEqual(visible)
  for (const [view, dialog] of [
    [page, fresh],
    [other, second]
  ] as const) {
    const current = { registration: dialog.registration }
    expect(valueOf(await call(api.list, current, view))).toEqual(visible)
    expect(await call(api.read, { ...current, id: ref.id }, view)).toEqual({ value: row, sending: true })
    expect(await call(api.read, { ...current, id: different.id }, view)).toEqual({ value: different })
  }
  expect(await call(api.reconcile, target, other)).toEqual({ reason: 'feedback-busy' })
  reply.resolve({ value: issue })
  const { draft } = valueOf(await pending)
  expect(draft.status).toMatchObject({ kind: 'published', issue })
  expect(await call(api.read, { registration: second.registration, id: ref.id }, other)).toEqual({ value: draft })
  expect(valueOf(await call(api.list, { registration: fresh.registration }, page))).toEqual(
    valueOf(feedback.drafts.list())
  )
  expect(github.create).toHaveBeenCalledOnce()
  expect(github.find).not.toHaveBeenCalled()
})

it('meldet nur Kennung, Versuchsfassung und Stand an die jeweils gültige Anmeldung', async () => {
  const { page, registration, reply, publish, open, attempt, endScopeOf } = await prepared()
  const other = fakePage(2)
  const old = await open(other)
  const pending = publish()
  const ref = refOf(attempt())
  const fresh = await open(other)
  endScopeOf(page, 'reload')
  reply.resolve({ reason: 'unclear' })
  expect(await pending).toEqual({ reason: 'unclear' })
  expect(page.send.mock.calls).toEqual([['feedback.sending', { registration, ...ref, sending: true }]])
  expect(other.send.mock.calls).toEqual([
    ['feedback.sending', { registration: old.registration, ...ref, sending: true }],
    ['feedback.sending', { registration: fresh.registration, ...ref, sending: false }]
  ])
})

it.each(['unklar', 'abgelehnt', 'ohne Sicherung', 'Fehler'] as const)(
  'meldet das Ende nach dem Ergebnis %s und lässt die Fassung am Tor nachlesen',
  async (result) => {
    const { call, page, registration, reply, publish, attempt, store, github } = await prepared()
    if (result === 'Fehler') {
      github.create.mockReset().mockImplementationOnce(async (_post, record) => {
        if (!record(attemptedAt)) return { reason: 'unavailable' }
        await reply.promise
        throw new Error('Verbindung verloren')
      })
    }
    const pending = publish()
    const before = attempt()
    const ref = refOf(before)
    if (result === 'ohne Sicherung') vi.spyOn(store, 'change').mockReturnValueOnce('unavailable')
    reply.resolve(
      result === 'ohne Sicherung' ? { value: issue } : { reason: result === 'abgelehnt' ? 'forbidden' : 'unclear' }
    )
    const answer = await pending
    const here = { registration, id: ref.id }
    const current = attempt()
    if (result === 'ohne Sicherung') {
      expect(answer).toEqual({ ok: true, value: { draft: before, unsaved: { issue } } })
      expect(await call(api.read, here, page)).toEqual({ value: before, unsaved: { issue } })
    } else {
      expect(answer).toEqual({ reason: result === 'abgelehnt' ? 'forbidden' : 'unclear' })
      expect(current.status.kind).toBe(result === 'abgelehnt' ? 'draft' : 'unclear')
      expect(await call(api.read, here, page)).toEqual({ value: current })
    }
    expect(page.send.mock.calls).toEqual([
      ['feedback.sending', { registration, ...ref, sending: true }],
      ['feedback.sending', { registration, ...ref, sending: false }]
    ])
    expect(github.find).not.toHaveBeenCalled()
  }
)

it('verschickt während der Kontoprüfung und nach einem gescheiterten Versuchseintrag keinen Status', async () => {
  const { page, github, store, registration, call, publish, ref, attempt } = await prepared()
  const original = attempt()
  const account = deferred<void>()
  github.create.mockReset().mockImplementationOnce(async (_post, record) => {
    await account.promise
    return record(attemptedAt) ? { value: issue } : { reason: 'unavailable' }
  })
  const pending = publish()
  expect(await call(api.read, { registration, id: ref.id }, page)).toEqual({ value: original })
  expect(valueOf(await call(api.list, { registration }, page))[0]).not.toHaveProperty('sending')
  vi.spyOn(store, 'change').mockReturnValueOnce('unavailable')
  account.resolve()
  expect(await pending).toEqual({ reason: 'feedback-storage' })
  expect(attempt()).toEqual(original)
  expect(page.send).not.toHaveBeenCalled()
})

it('zeigt keinen laufenden Versand bei der Suche nach einem schon unklaren Versuch', async () => {
  const { page, call, registration, github, publish, reply, attempt } = await prepared()
  const pending = publish()
  reply.resolve({ reason: 'unclear' })
  expect(await pending).toEqual({ reason: 'unclear' })
  const row = attempt()
  page.send.mockClear()
  const results = deferred<{ reason: 'offline' }>()
  github.find.mockReturnValueOnce(results.promise)
  const search = call(api.reconcile, refOf(row), page)
  expect(github.find).toHaveBeenCalledOnce()
  expect(await call(api.read, { registration, id: row.id }, page)).toEqual({ value: row })
  expect(valueOf(await call(api.list, { registration }, page))[0]).not.toHaveProperty('sending')
  results.resolve({ reason: 'offline' })
  expect(await search).toEqual({ reason: 'offline' })
  expect(page.send).not.toHaveBeenCalled()
})

it('hält eine Meldung bis zur erfolgreichen Anmeldung zurück', async () => {
  const { call, handlers, publish, attempt, reply } = await prepared()
  const other = fakePage(2)
  const release = delayScope(handlers['feedback.list'])
  const opening = call(api.open, undefined, other)
  const pending = publish()
  const ref = refOf(attempt())
  expect(other.send).not.toHaveBeenCalled()
  release()
  const { registration, drafts } = valueOf(await opening)
  expect(drafts).toMatchObject([{ ...ref, sending: true }])
  reply.resolve({ value: issue })
  await pending
  expect(other.send).toHaveBeenLastCalledWith('feedback.sending', { registration, ...ref, sending: false })
})

it.each(['überholt', 'abgelehnt', 'Wiederherstellung'] as const)(
  'gibt an eine Anmeldung ohne erfolgreiche Liste keinen Stand weiter, auch bei %s',
  async (kind) => {
    const { call, handlers, publish, reply, store, endScopeOf } = await prepared()
    const other = fakePage(2)
    const release = delayScope(handlers['feedback.list'])
    const opening = call(api.open, undefined, other)
    const pending = publish()
    if (kind === 'überholt') endScopeOf(other, 'reload')
    else vi.spyOn(store, 'read').mockReturnValueOnce({ reason: kind === 'abgelehnt' ? 'unavailable' : 'corrupt' })
    release()
    if (kind === 'überholt') await expect(opening).rejects.toThrow('operation-failed')
    else
      expect(await opening).toMatchObject({
        reason: kind === 'abgelehnt' ? 'feedback-storage' : 'feedback-corrupt'
      })
    expect(other.send).not.toHaveBeenCalled()
    reply.resolve({ value: issue })
    await pending
    expect(other.send).not.toHaveBeenCalled()
  }
)

it('zeigt den Versand nach einer Wiederherstellungsanmeldung erst bei erfolgreicher Öffnung', async () => {
  const { call, publish, reply, store, attempt, open } = await prepared()
  const other = fakePage(2)
  vi.spyOn(store, 'read').mockReturnValueOnce({ reason: 'corrupt' })
  const recovery = await call(api.open, undefined, other)
  expect(recovery).toMatchObject({ reason: 'feedback-corrupt' })
  if (!('registration' in recovery)) throw new Error('Anmeldung fehlt')
  const pending = publish()
  const row = attempt()
  const dialog = { registration: recovery.registration }
  // Das Profil ist inzwischen lesbar. Die bisherige Leseberechtigung bleibt dieselbe.
  expect(await call(api.read, { ...dialog, id: row.id }, other)).toEqual({ value: row })
  expect(valueOf(await call(api.list, dialog, other))[0]).not.toHaveProperty('sending')
  expect(other.send).not.toHaveBeenCalled()
  const fresh = await open(other)
  expect(fresh.drafts).toMatchObject([{ ...refOf(row), sending: true }])
  reply.resolve({ value: issue })
  await pending
  expect(other.send).toHaveBeenCalledExactlyOnceWith('feedback.sending', {
    registration: fresh.registration,
    ...refOf(row),
    sending: false
  })
})

it.each(['open', 'list', 'read'] as const)(
  'verwirft die erfasste Antwort von feedback.%s bei erneuter Anmeldung derselben Seite',
  async (operation) => {
    const { call, begin, handlers, leave } = setup()
    const { ref } = await begin()
    const other = fakePage(2)
    const { registration } = valueOf(await call(api.open, undefined, other))
    const held = operation === 'read' ? holdReply(handlers['feedback.read']) : holdReply(handlers['feedback.list'])
    const request = {
      open: () => call(api.open, undefined, other),
      list: () => call(api.list, { registration }, other),
      read: () => call(api.read, { registration, id: ref.id }, other)
    }
    const pending = request[operation]()
    const captured = await held.captured
    expect(captured.reply).toMatchObject({ ok: true })
    expect(captured.signal.aborted).toBe(false)
    const previousRegistration = leave.registration(other)

    const fresh = valueOf(await call(api.open, undefined, other))
    expect(fresh.registration).not.toBe(previousRegistration)
    expect(captured.signal.aborted).toBe(true)
    held.release()

    expect(await pending).toEqual(closed)
    expect(leave.registration(other)).toBe(fresh.registration)
    expect(await call(api.read, { registration: fresh.registration, id: ref.id }, other)).toMatchObject({
      value: ref
    })
    expect(other.send).not.toHaveBeenCalled()
  }
)

it.each(['vor', 'während'] as const)(
  'meldet nach einem Beginn %s der Öffnung nur das Ende des Versands',
  async (when) => {
    const { call, publish, reply, attempt, handlers } = await prepared()
    const other = fakePage(2)
    const started = when === 'vor' ? publish() : undefined
    const handler = handlers['feedback.list']
    const allowList = started ? undefined : delayScope(handler)
    const held = holdReply(handler)
    const opening = call(api.open, undefined, other)
    const pending = started ?? publish()
    const ref = refOf(attempt())
    expect(other.send).not.toHaveBeenCalled()

    allowList?.()
    await held.captured
    reply.resolve({ value: issue })
    expect(valueOf(await pending).draft.status.kind).toBe('published')
    expect(other.send).not.toHaveBeenCalled()

    held.release()
    const { registration, drafts } = valueOf(await opening)
    expect(drafts).toMatchObject([{ ...ref, state: 'unclear' }])
    expect(drafts[0]).not.toHaveProperty('sending')
    expect(other.send).toHaveBeenCalledExactlyOnceWith('feedback.sending', { registration, ...ref, sending: false })
    expect(valueOf(await call(api.read, { registration, id: ref.id }, other)).status.kind).toBe('published')
  }
)

it('beendet zwei gleichzeitig laufende Versuche unabhängig voneinander in umgekehrter Reihenfolge', async () => {
  const { call, page, registration, github, publish, reply, open, attempt, feedback } = await prepared()
  const other = fakePage(2)
  const second = await open(other)
  const input = { registration: second.registration, sequence: 1, edit: { fields } }
  const ref = refOf(valueOf(await call(api.save, input, other)))
  const { token } = valueOf(await call(api.preview, ref, other))
  const first = publish()
  const a = refOf(attempt())
  const answer = deferred<{ reason: 'unclear' }>()
  github.create.mockImplementationOnce(async (_post, record) => {
    if (!record(attemptedAt)) return { reason: 'unavailable' }
    return answer.promise
  })
  const next = call(api.publish, { ...ref, token }, other)
  const b = refOf(valueOf(feedback.drafts.read(ref.id)))
  const active = async () =>
    valueOf(await call(api.list, { registration }, page))
      .filter((row) => row.sending)
      .map(refOf)
  expect(new Set(await active())).toEqual(new Set([a, b]))
  answer.resolve({ reason: 'unclear' })
  expect(await next).toEqual({ reason: 'unclear' })
  expect(await active()).toEqual([a])
  reply.resolve({ value: issue })
  expect(valueOf(await first).draft.status.kind).toBe('published')
  expect(await active()).toEqual([])
  expect(page.send.mock.calls).toEqual([
    ['feedback.sending', { registration, ...a, sending: true }],
    ['feedback.sending', { registration, ...b, sending: true }],
    ['feedback.sending', { registration, ...b, sending: false }],
    ['feedback.sending', { registration, ...a, sending: false }]
  ])
})

it('lässt einen Ausfall bei der Empfängerprüfung nicht in den Versand durchschlagen', async () => {
  const { publish, open, reply, attempt } = await prepared()
  const broken = fakePage(2)
  const other = fakePage(3)
  await open(broken)
  const { registration } = await open(other)
  vi.spyOn(broken, 'isCrashed').mockImplementationOnce(() => {
    throw new Error('Das Fenster ist nicht mehr erreichbar')
  })
  const pending = publish()
  const ref = refOf(attempt())
  reply.resolve({ value: issue })
  expect(valueOf(await pending).draft.status).toMatchObject({ kind: 'published', issue })
  expect(other.send.mock.calls).toEqual([
    ['feedback.sending', { registration, ...ref, sending: true }],
    ['feedback.sending', { registration, ...ref, sending: false }]
  ])
})

it('beendet bei einem fehlerhaften Empfänger trotzdem den POST und liefert an die übrigen Dialoge', async () => {
  const { page, publish, open, reply, attempt, github } = await prepared()
  const other = fakePage(2)
  const { registration } = await open(other)
  page.send.mockImplementation(() => {
    throw new Error('Das Fenster ist nicht mehr erreichbar')
  })
  const pending = publish()
  const ref = refOf(attempt())
  reply.resolve({ value: issue })
  expect(valueOf(await pending).draft.status).toMatchObject({ kind: 'published', issue })
  expect(page.send).toHaveBeenCalledTimes(2)
  expect(other.send.mock.calls).toEqual([
    ['feedback.sending', { registration, ...ref, sending: true }],
    ['feedback.sending', { registration, ...ref, sending: false }]
  ])
  expect(github.create).toHaveBeenCalledOnce()
})
