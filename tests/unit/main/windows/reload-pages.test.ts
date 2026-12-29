/**
 * Neuladen nach der Frage nach Ungespeichertem (erweiterungen/96, E272): erst fragen, dann handeln, dann neu laden,
 * mit der echten Rückfrage (`leave.ts`) und den echten Bereichen der Seiten. Abbrechen und Scheitern lassen alles, wie
 * es war; Fenster anderer Umgebungen bleiben.
 */
import { EventEmitter } from 'node:events'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { app as appContract } from '@src/shared/contract/app'
import { draftReference } from '@src/shared/markdown-draft'
import { messages } from '@src/shared/i18n/current'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { QUESTION_TIMEOUT_MS } from '@src/main/page/window-question'
import { createLeave, createPageReload } from '@src/main/windows'
import * as v from 'valibot'
import { fakeSystemHost } from '../../fake-system-host'
import { asContents, createFakeWebContents, type FakeWebContents } from '../../fake-window'

const nordlicht = absolutePath('/projekte/nordlicht')
const westlicht = absolutePath('/projekte/westlicht')
const draft = v.parse(draftReference, { path: 'notiz.md', revision: 'a'.repeat(64) })

const app = new EventEmitter()
const scopes = createConnectionScopes(vi.fn())
scopes.track({ on: (event, listener) => (app.on(event, listener), { dispose: () => void app.off(event, listener) }) })

let shown: { contents: FakeWebContents; path?: AbsolutePath }[]
let host: ReturnType<typeof fakeSystemHost>
let leave: ReturnType<typeof createLeave>
let reload: ReturnType<typeof createPageReload>
const discard = vi.fn()

function open(path?: AbsolutePath): FakeWebContents {
  const contents = createFakeWebContents()
  app.emit('web-contents-created', {}, asContents(contents))
  // Wie Electron: Die neue Seite meldet sich mit `did-navigate`.
  contents.reload.mockImplementation(() => void contents.emit('did-navigate'))
  shown.push({ contents, ...(path && { path }) })
  return contents
}

/** Die offene Frage des Fensters; sie kommt erst, wenn das Fenster an der Reihe ist. */
async function question(contents: FakeWebContents): Promise<number> {
  await vi.waitFor(() =>
    expect(contents.send).toHaveBeenLastCalledWith(appContract.leaveRequested.channel, expect.any(Number))
  )
  return contents.send.mock.lastCall![1] as number
}
const answer = async (contents: FakeWebContents, allowed: boolean, drafts?: [typeof draft]) =>
  leave.answerLeave(await question(contents), allowed, asContents(contents), drafts)

beforeEach(() => {
  shown = []
  discard.mockReset()
  host = fakeSystemHost()
  leave = createLeave(discard)
  const pages = () =>
    shown.flatMap(({ contents, path }) =>
      path ? [{ page: asContents(contents), environment: { path, name: 'x' } }] : []
    )
  reload = createPageReload({
    leave,
    dialog: host.dialog,
    scopeOf: scopes.scopeOf,
    registry: {
      environmentPages: pages,
      pages: () => shown.map(({ contents }) => asContents(contents)),
      environmentOf: ({ id }) => pages().find(({ page }) => page.id === id)?.environment ?? null,
      reloadPage: (pageId) => shown.find(({ contents }) => contents.id === pageId)?.contents.reload()
    }
  })
})

describe('Neuladen nach der Frage nach Ungespeichertem (erweiterungen/96)', () => {
  it('fragt, handelt nach der Zustimmung und lädt danach neu', async () => {
    const window = open(nordlicht)
    const order: string[] = []
    window.reload.mockImplementation(() => void order.push('neu geladen'))
    const done = reload.ofEnvironment(nordlicht, () => (order.push('entzogen'), { saved: true }))
    const id = await question(window)
    expect(order).toEqual([])
    leave.answerLeave(id, true, asContents(window))
    expect(await done).toEqual({ saved: true })
    expect(order).toEqual(['entzogen', 'neu geladen'])
  })

  it('„Abbrechen“: nichts geschieht, nichts lädt neu, der Entwurf bleibt', async () => {
    const window = open(nordlicht)
    const commit = vi.fn(() => ({ saved: true }))
    const done = reload.ofEnvironment(nordlicht, commit)
    await answer(window, false)
    expect(await done).toEqual({ reason: 'canceled' })
    expect(commit).not.toHaveBeenCalled()
    expect(window.reload).not.toHaveBeenCalled()
    expect(discard).not.toHaveBeenCalled()
  })

  it('scheitert das Handeln, lädt nichts neu, und verworfene Entwürfe bleiben', async () => {
    const window = open(nordlicht)
    const done = reload.ofEnvironment(nordlicht, () => ({ reason: 'failed' }))
    await answer(window, true, [draft])
    expect(await done).toEqual({ reason: 'failed' })
    expect(window.reload).not.toHaveBeenCalled()
    // Auch nicht später, wenn der Nutzer selbst neu lädt.
    window.emit('did-navigate')
    expect(discard).not.toHaveBeenCalled()
  })

  it('„Verwerfen“: Der Entwurf geht mit der alten Seite, nicht vorher', async () => {
    const window = open(nordlicht)
    window.reload.mockImplementation(() => undefined)
    const done = reload.ofEnvironment(nordlicht, () => ({ saved: true }))
    await answer(window, true, [draft])
    await done
    expect(discard).not.toHaveBeenCalled()
    window.emit('did-navigate')
    expect(discard).toHaveBeenCalledExactlyOnceWith(nordlicht, draft)
  })

  it('erreicht jedes Fenster derselben Umgebung und kein anderes', async () => {
    const [one, two, other] = [open(nordlicht), open(nordlicht), open(westlicht)]
    const done = reload.ofEnvironment(nordlicht, () => ({ saved: true }))
    await answer(one, true)
    await answer(two, true)
    await done
    expect(one.reload).toHaveBeenCalledOnce()
    expect(two.reload).toHaveBeenCalledOnce()
    expect(other.reload).not.toHaveBeenCalled()
    expect(other.send).not.toHaveBeenCalled()
  })

  it('bricht ein Fenster ab, lädt keins neu', async () => {
    const [one, two] = [open(nordlicht), open(nordlicht)]
    const commit = vi.fn(() => ({ saved: true }))
    const done = reload.ofEnvironment(nordlicht, commit)
    await answer(one, true, [draft])
    await answer(two, false)
    expect(await done).toEqual({ reason: 'canceled' })
    expect(commit).not.toHaveBeenCalled()
    expect(one.reload).not.toHaveBeenCalled()
    one.emit('did-navigate')
    expect(discard).not.toHaveBeenCalled()
  })

  it('widerruft ein Fenster seine Zustimmung, während das nächste gefragt wird, geschieht nichts', async () => {
    const [one, two] = [open(nordlicht), open(nordlicht)]
    const commit = vi.fn(() => ({ saved: true }))
    const done = reload.ofEnvironment(nordlicht, commit)
    const first = await question(one)
    leave.answerLeave(first, true, asContents(one))
    const second = await question(two)
    leave.answerLeave(first, false, asContents(one))
    leave.answerLeave(second, true, asContents(two))
    expect(await done).toEqual({ reason: 'canceled' })
    expect(commit).not.toHaveBeenCalled()
  })

  it('nur dieses Fenster: `one` fragt und lädt neu', async () => {
    const [window, other] = [open(nordlicht), open(nordlicht)]
    const done = reload.one(asContents(window))
    await answer(window, true)
    expect(await done).toEqual({ reloaded: true })
    expect(window.reload).toHaveBeenCalledOnce()
    expect(other.reload).not.toHaveBeenCalled()
  })

  it('antwortet die Seite nicht, fragt das System nach dem Neuladen, nicht nach dem Schließen', async () => {
    vi.useFakeTimers()
    try {
      const window = open(nordlicht)
      host.dialog.message.mockResolvedValueOnce(0)
      const done = reload.one(asContents(window))
      await vi.advanceTimersByTimeAsync(QUESTION_TIMEOUT_MS)
      expect(await done).toEqual({ reloaded: true })
      const text = messages().dialogs.reloadUnanswered
      expect(host.dialog.message.mock.lastCall?.[1]).toMatchObject({
        detail: text.detail,
        buttons: [text.leave, text.stay]
      })
    } finally {
      vi.useRealTimers()
    }
  })
})

it('`leaving` gilt für den Ordner, bis jede seiner alten Seiten weg ist, auch durch Schließen (M2-62)', async () => {
  const [first, second, elsewhere] = [open(nordlicht), open(nordlicht), open(westlicht)]
  for (const window of [first, second]) window.reload.mockImplementation(() => undefined)
  const during: boolean[] = []
  const done = reload.ofEnvironment(nordlicht, () => (during.push(reload.leaving(nordlicht)), { saved: true as const }))
  await answer(first, true)
  await answer(second, true)
  await done
  expect(during).toEqual([false])
  expect([reload.leaving(nordlicht), reload.leaving(westlicht)]).toEqual([true, false])
  first.emit('did-navigate')
  expect(reload.leaving(nordlicht)).toBe(true)
  second.emit('destroyed')
  expect(reload.leaving(nordlicht)).toBe(false)
  expect(elsewhere.reload).not.toHaveBeenCalled()
})

it('nach einem Abbruch und einem gescheiterten Entzug gilt `leaving` nicht (M2-62)', async () => {
  const window = open(nordlicht)
  const canceled = reload.ofEnvironment(nordlicht, () => ({ saved: true as const }))
  await answer(window, false)
  await canceled
  const failed = reload.ofEnvironment(nordlicht, () => ({ reason: 'failed' as const }))
  await answer(window, true)
  await failed
  expect(reload.leaving(nordlicht)).toBe(false)
})

describe('Jedes Fenster (erweiterungen/97)', () => {
  it('fragt alle, auch die Startseite, handelt einmal und lädt dann alle neu', async () => {
    const windows = [open(nordlicht), open(westlicht), open()]
    for (const window of windows) window.reload.mockImplementation(() => undefined)
    const commit = vi.fn(() => ({ saved: true as const }))
    const done = reload.everyWindow(commit)
    for (const window of windows) {
      expect(commit).not.toHaveBeenCalled()
      await answer(window, true)
    }
    expect(await done).toEqual({ saved: true })
    expect(commit).toHaveBeenCalledOnce()
    for (const window of windows) expect(window.reload).toHaveBeenCalledOnce()
    // Ohne Ordner gilt `leaving`, bis die letzte alte Seite weg ist, auch die der Startseite.
    const [one, two, start] = windows as [FakeWebContents, FakeWebContents, FakeWebContents]
    one.emit('did-navigate')
    two.emit('did-navigate')
    expect([reload.leaving(nordlicht), reload.leaving(westlicht), reload.leaving()]).toEqual([false, false, true])
    start.emit('did-navigate')
    expect(reload.leaving()).toBe(false)
  })

  it('„Abbrechen“ in einem Fenster: nichts geschieht, keins lädt neu', async () => {
    const [one, two] = [open(nordlicht), open(westlicht)]
    const commit = vi.fn(() => ({ saved: true as const }))
    const done = reload.everyWindow(commit)
    await answer(one, true)
    await answer(two, false)
    expect(await done).toEqual({ reason: 'canceled' })
    expect(commit).not.toHaveBeenCalled()
    for (const window of [one, two]) expect(window.reload).not.toHaveBeenCalled()
    expect(reload.leaving()).toBe(false)
  })

  it('ein Fenster, das während der Frage öffnet, wird noch gefragt und lädt mit neu', async () => {
    const first = open(nordlicht)
    const commit = vi.fn(() => ({ saved: true as const }))
    const done = reload.everyWindow(commit)
    const id = await question(first)
    const late = open(westlicht)
    leave.answerLeave(id, true, asContents(first))
    const lateId = await question(late)
    expect(commit).not.toHaveBeenCalled()
    leave.answerLeave(lateId, true, asContents(late))
    await done
    expect(late.reload).toHaveBeenCalledOnce()
  })

  it('sagt dem Fenster vor der Frage, dass es neu lädt: Zeichnungen auf Seiten gehen sonst still', async () => {
    const window = open(nordlicht)
    const done = reload.everyWindow(() => ({ saved: true as const }))
    const id = await question(window)
    expect(window.send.mock.calls).toEqual([
      [appContract.leaveForReload.channel, id],
      [appContract.leaveRequested.channel, id]
    ])
    leave.answerLeave(id, true, asContents(window))
    await done
  })
})

it('sperrt bis zum Seitenwechsel nur die neu ladende Startseite für neue Eingaben', async () => {
  const start = open()
  const other = open(nordlicht)
  const page = asContents(start)
  start.reload.mockImplementation(() => undefined)
  const done = reload.one(page)
  expect(scopes.scopeOf(page).leaving).toBe(false)
  await answer(start, true)
  expect(await done).toEqual({ reloaded: true })
  expect(scopes.scopeOf(page).leaving).toBe(true)
  expect(scopes.scopeOf(asContents(other)).leaving).toBe(false)
  start.emit('did-navigate')
  expect(scopes.scopeOf(page).leaving).toBe(false)
})

it('unterlässt das Neuladen, wenn nach der ersten Zustimmung ein neuer Dialog öffnet', async () => {
  const first = open()
  const next = open(nordlicht)
  const commit = vi.fn(() => ({ saved: true }))
  const done = reload.everyWindow(commit)
  await answer(first, true)
  const id = await question(next)
  const page = asContents(first)
  leave.protect(page, scopes.scopeOf(page))
  leave.answerLeave(id, true, asContents(next))
  expect(await done).toEqual({ reason: 'canceled' })
  expect(commit).not.toHaveBeenCalled()
  expect(first.reload).not.toHaveBeenCalled()
  expect(leave.registration(page)).toBeDefined()
  first.emit('destroyed')
})
