/** Beenden im Kern ohne Fenster (agenten-zugriff/32, 33): ohne Rückfrage, und wer ein fremdes Beenden übernimmt. */
import * as v from 'valibot'
import { describe, expect, it, vi } from 'vitest'
import type { Leave } from '@src/main/windows'
import { memoryAgentDoor } from '@tests/fakes/agent-door'
import { doorStopRequest } from '@src/shared/agent-api/door-frames'
import { fakeAppTray } from '@tests/fakes/app-tray'
import { fakePage } from '@tests/fakes/connection'
import { app as appContract } from '@src/shared/contract/app'
import { feedback } from '@src/shared/contract/feedback'
import { fields, valueOf } from '../agent-api/feedback.testutil'
import { serve } from './serve-core.testutil'
import { host, parts, settle, started, useComposeFolder } from './compose-fakes'
import { setup } from './quit-flow.testutil'

const step = (log: string[]) => [{ name: 'Schritt', run: () => void log.push('Schritt') }]

it('ist nichts offen, laufen die Schritte ohne Rückfrage', () => {
  const { flow, options, quitted, log } = setup(step, undefined, () => true)
  flow.end()
  expect(quitted()).toBe(true)
  expect(log).toContain('Schritt')
  expect(options.ask).not.toHaveBeenCalled()
})

it('ist etwas offen, laufen die Schritte trotzdem, und niemand fragt', () => {
  const { flow, options, quitted, log } = setup(step)
  Object.assign(options, { takes: () => true })
  flow.end()
  expect(quitted()).toBe(true)
  expect(log).toContain('Schritt')
  expect(options.ask).not.toHaveBeenCalled()
  expect(options.sessionEnds).not.toHaveBeenCalled()
})

it('überholt eine offene Rückfrage; ihre Antwort gilt nicht mehr, und die Schritte laufen einmal', async () => {
  let answer: (allowed: boolean) => void = () => {}
  const { flow, options, requestQuit, quitted, log } = setup(step, () => new Promise((resolve) => (answer = resolve)))
  requestQuit()
  expect(options.ask).toHaveBeenCalledOnce()
  flow.end()
  expect(options.sessionEnds).toHaveBeenCalledOnce()
  expect(quitted()).toBe(true)
  answer(true)
  await Promise.resolve()
  flow.end()
  expect(log.filter((line) => line === 'Schritt')).toHaveLength(1)
})

it('übernimmt ein anderer das Beenden, hält der Ablauf es an, fragt nicht und bleibt bereit', () => {
  const { flow, options, requestQuit, passes, quitted } = setup(step, undefined, () => true)
  const takes = vi.fn(() => true)
  Object.assign(options, { takes })
  requestQuit()
  requestQuit()
  expect(takes).toHaveBeenCalledTimes(2)
  expect(takes).toHaveBeenLastCalledWith(true)
  expect(options.cancelled).toHaveBeenCalledTimes(2)
  expect(quitted()).toBe(false)
  options.quiet.mockReturnValue(false)
  expect(passes('query-session-end')).toBe(false)
  expect(takes).toHaveBeenLastCalledWith(false)
  expect(options.ask).not.toHaveBeenCalled()
  // Das eigene Beenden ist schon beschlossen, wenn Electron es meldet.
  flow.end()
  expect(quitted()).toBe(true)
})

it('„Beenden“ in der App, etwa im Tray, fragt wie immer; danach übernimmt der Kern wieder', async () => {
  const { flow, options, requestQuit } = setup(step, async () => false)
  const takes = vi.fn(() => true)
  Object.assign(options, { takes })
  flow.request()
  expect(takes).not.toHaveBeenCalled()
  await vi.waitFor(() => expect(options.cancelled).toHaveBeenCalledOnce())
  expect(options.ask).toHaveBeenCalledOnce()
  requestQuit()
  expect(takes).toHaveBeenCalledOnce()
  expect(options.ask).toHaveBeenCalledOnce()
})

it('bricht Electron das eigene Ende ab, erfährt es der Kern einmal und kann es noch einmal versuchen (KERN33-5)', () => {
  vi.useFakeTimers()
  try {
    const { flow, options, quitted, abort } = setup(step)
    const cancelled = vi.fn()
    abort(true)
    flow.end(cancelled)
    vi.advanceTimersByTime(options.allowedLimitMs)
    expect(cancelled).toHaveBeenCalledOnce()
    expect(quitted()).toBe(false)
    abort(false)
    flow.end(cancelled)
    expect(quitted()).toBe(true)
    expect(cancelled).toHaveBeenCalledOnce()
  } finally {
    vi.useRealTimers()
  }
})

it('auch, wenn schon ein anderes Beenden beschlossen war, als der Kern enden wollte', () => {
  vi.useFakeTimers()
  try {
    const { flow, options, requestQuit, abort } = setup(step, undefined, () => true)
    const cancelled = vi.fn()
    abort(true)
    requestQuit()
    flow.end(cancelled)
    vi.advanceTimersByTime(options.allowedLimitMs)
    expect(cancelled).toHaveBeenCalledOnce()
  } finally {
    vi.useRealTimers()
  }
})

it('sagt, solange die Rückfrage offen ist', async () => {
  let answer: (allowed: boolean) => void = () => {}
  const { flow } = setup(step, () => new Promise((resolve) => (answer = resolve)))
  expect(flow.isAsking()).toBe(false)
  flow.request()
  expect(flow.isAsking()).toBe(true)
  answer(false)
  await vi.waitFor(() => expect(flow.isAsking()).toBe(false))
})

describe('Entwurf auf einer verborgenen Startseite im Kern ohne Fenster', () => {
  useComposeFolder()

  function tray(page: ReturnType<typeof fakePage>): Parameters<typeof serve>[0] {
    const given = parts()
    return {
      appTray: fakeAppTray().port,
      windows(windowParts) {
        const windows = given.windows(windowParts)
        const registry = { ...windows.registry, startPage: () => page, environmentOf: () => null }
        return { ...windows, registry }
      }
    }
  }

  /** Die Tür ist offen, die Verbindung bleibt bis zur Zustellung der Antwort bestehen. */
  async function hidden(withTray = false) {
    const door = memoryAgentDoor()
    const open = vi.spyOn(door.host, 'open')
    const page = fakePage(7)
    const core = serve({ ...(withTray && tray(page)), agentDoorHost: () => door.host })
    await settle()
    if (withTray) core.emit('second-instance', 'app')
    started.pages.push(page)
    const { leave: protection, scopeOf } = host.windowParts[0]!
    const leave = protection as Leave
    const scope = scopeOf(page)
    const answer = open.mock.calls[0]![0]
    const stop = (gone: AbortController) => answer(doorStopRequest(), gone.signal)
    return { core, page, leave, scope, stop }
  }

  it('hält minimap stop bei einer Anmeldung nach der Prüfung und vor der Zustellung an', async () => {
    const { core, page, leave, scope, stop } = await hidden()
    const gone = new AbortController()
    try {
      expect(await stop(gone)).toMatchObject({ ok: true, result: { stopping: true } })
      started.visible = true
      leave.protect(page, scope)
      started.visible = false
      gone.abort()
      expect(core.spy.quit).not.toHaveBeenCalled()
    } finally {
      core.app.dispose()
    }
  })

  it('hält minimap stop bei einer Neuanmeldung während der stillen Prüfung an', async () => {
    const { core, page, leave, scope, stop } = await hidden()
    const gone = new AbortController()
    leave.protect(page, scope)
    page.send.mockImplementation((channel, id) => {
      if (channel !== appContract.unsavedQuestion.channel) return
      leave.protect(page, scope)
      leave.answerUnsaved(Number(id), false, page)
    })
    try {
      expect(await stop(gone)).toMatchObject({ ok: false, reason: 'not-checked' })
      gone.abort()
      expect(core.spy.quit).not.toHaveBeenCalled()
    } finally {
      gone.abort()
      core.app.dispose()
    }
  })

  it('gibt eine geänderte Eingabe nach neuer stiller Prüfung wieder frei', async () => {
    const { core, page, leave, scope, stop } = await hidden()
    const registration = leave.protect(page, scope)
    page.send.mockImplementation((channel, id) => {
      if (channel === appContract.unsavedQuestion.channel) leave.answerUnsaved(Number(id), false, page)
    })
    const first = new AbortController()
    const second = new AbortController()
    try {
      expect(await stop(first)).toMatchObject({ ok: true })
      leave.changed(scope, registration)
      first.abort()
      expect(core.spy.quit).not.toHaveBeenCalled()
      expect(await stop(second)).toMatchObject({ ok: true })
      second.abort()
      expect(core.spy.quit).toHaveBeenCalledOnce()
      await settle()
    } finally {
      first.abort()
      second.abort()
      core.app.dispose()
    }
  })

  it('hält minimap stop nach einem zu langen Feedbacktitel bis zur nächsten stillen Prüfung an', async () => {
    const { core, page, stop } = await hidden(true)
    const first = new AbortController()
    const second = new AbortController()
    try {
      started.visible = true
      const opened = v.parse(feedback.open.output, await core.invoke(feedback.open.channel, page))
      const { registration, drafts } = valueOf(opened)
      expect(drafts).toEqual([])
      expect(host.windowParts[0]!.hidesOnClose()).toBe(true)
      started.visible = false
      page.send.mockImplementation((channel, requestId) => {
        if (channel === appContract.unsavedQuestion.channel)
          core.send(appContract.answerUnsaved.channel, page, { requestId, unsaved: false })
      })
      expect(await stop(first)).toMatchObject({ ok: true, result: { stopping: true } })
      expect(page.send).toHaveBeenCalledWith(appContract.unsavedQuestion.channel, expect.any(Number))

      // Vor Zustellung der Antwort kommt die Seite noch einmal nach vorn. Nur die Anmeldung darf hinaus.
      started.visible = true
      const edit = { fields: { ...fields, title: 'x'.repeat(257), description: '', steps: '' } }
      expect(v.is(feedback.save.input, { registration, sequence: 1, edit })).toBe(false)
      core.send(feedback.changed.channel, page, { registration })
      started.visible = false
      first.abort()
      expect(core.spy.quit).not.toHaveBeenCalled()

      // Nach dem Verwerfen gibt die Seite den zweiten Stopp wieder frei.
      page.send.mockClear()
      expect(await stop(second)).toMatchObject({ ok: true })
      expect(page.send).toHaveBeenCalledWith(appContract.unsavedQuestion.channel, expect.any(Number))
      second.abort()
      expect(core.spy.quit).toHaveBeenCalledOnce()
      await settle()
    } finally {
      first.abort()
      second.abort()
      core.app.dispose()
    }
  })

  it('fragt beim Stoppen auch die geschützte Startseite im Tray nach Ungespeichertem', async () => {
    const core = serve()
    await settle()
    const page = fakePage(7)
    const { leave, scopeOf } = host.windowParts[0]!
    const protection = leave as Leave
    started.pages.push(page)
    page.send.mockImplementation((channel, requestId) => {
      if (channel === appContract.unsavedQuestion.channel) protection.answerUnsaved(Number(requestId), true, page)
    })
    protection.protect(page, scopeOf(page))
    core.events.length = 0
    core.on.signal('stop')
    await settle()
    expect(core.events).toEqual([{ event: 'busy', reason: 'unsaved-changes' }])
    expect(core.spy.quit).not.toHaveBeenCalled()
    core.app.dispose()
  })

  it('vertraut am Mac nicht der stillen Prüfung vor dem Öffnen des Dialogs im Tray', async () => {
    const given = parts('darwin')
    const core = serve(given)
    await settle()
    const page = fakePage(7)
    const { leave, scopeOf } = host.windowParts[0]!
    started.pages.push(page)
    ;(leave as Leave).protect(page, scopeOf(page))
    const event = { preventDefault: vi.fn() }
    core.emit('before-quit', event)
    expect(event.preventDefault).toHaveBeenCalledOnce()
    await vi.waitFor(() => expect(given.system.dialog.message).toHaveBeenCalledOnce())
    expect(core.spy.quit).not.toHaveBeenCalled()
    core.app.dispose()
  })
})
