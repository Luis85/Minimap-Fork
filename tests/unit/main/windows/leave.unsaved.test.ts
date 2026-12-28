/** Die stille Frage nach Ungespeichertem, bevor ein Kern aus `minimap serve` endet (agenten-zugriff/33, E263). */
import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { app as appContract } from '@src/shared/contract/app'
import { createConnectionScopes } from '@src/main/page/connection-scope'
import { createLeave, UNSAVED_WITHIN_MS } from '@src/main/windows/leave'
import { asContents, createFakeWebContents } from '../../fake-window'

const app = new EventEmitter()
const scopes = createConnectionScopes(vi.fn())
scopes.track({ on: (event, listener) => (app.on(event, listener), { dispose: () => void app.off(event, listener) }) })

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

function setup() {
  const leave = createLeave()
  /** Eine Seite; `unsaved` antwortet wie die Oberfläche gleich, ohne Angabe bleibt sie stumm. */
  function page(unsaved?: boolean) {
    const contents = createFakeWebContents()
    const connection = asContents(contents)
    app.emit('web-contents-created', {}, connection)
    contents.send.mockImplementation((channel: string, requestId: unknown) => {
      expect(channel).toBe(appContract.unsavedQuestion.channel)
      if (unsaved !== undefined) leave.answerUnsaved(Number(requestId), unsaved, connection)
    })
    return { contents, connection }
  }
  const ask = (...pages: ReturnType<typeof page>[]) =>
    leave.hasUnsaved(
      pages.map(({ connection }) => connection),
      scopes.scopeOf
    )
  return { leave, page, ask }
}

it('ohne Seiten und ohne Ungespeichertes: nein', async () => {
  const { page, ask } = setup()
  expect(await ask()).toBe(false)
  expect(await ask(page(false), page(false))).toBe(false)
})

it('eine Seite mit Ungespeichertem genügt, auch neben einer stummen', async () => {
  const { page, ask } = setup()
  expect(await ask(page(false), page(true))).toBe(true)
  const beside = ask(page(), page(true))
  await vi.advanceTimersByTimeAsync(UNSAVED_WITHIN_MS)
  expect(await beside).toBe(true)
})

it('antwortet eine Seite nicht, bleibt es offen, statt als „nichts“ zu gelten', async () => {
  const { page, ask } = setup()
  const asked = ask(page(false), page())
  await vi.advanceTimersByTimeAsync(UNSAVED_WITHIN_MS)
  expect(await asked).toBe('unknown')
})

it.each([{ destroyed: true }, { crashed: true }, { destroyed: true, loading: true }, { crashed: true, loading: true }])(
  'eine Seite ohne Oberfläche hat nichts zu verlieren: %o',
  async (state) => {
    const { page, ask } = setup()
    const broken = page()
    Object.assign(broken.contents, state)
    expect(await ask(broken)).toBe(false)
    expect(broken.contents.send).not.toHaveBeenCalled()
  }
)

it('eine offene Seite, deren Hauptrahmen lädt, kann nicht antworten: Es bleibt offen (KERN33-2)', async () => {
  const { page, ask } = setup()
  const loading = page()
  loading.contents.loading = true
  expect(await ask(page(false), loading)).toBe('unknown')
  expect(await ask(page(true), loading)).toBe(true)
  expect(loading.contents.send).not.toHaveBeenCalled()
})

it('lädt nur ein Unterrahmen, wird die Seite gefragt (KERN33-2)', async () => {
  const { page, ask } = setup()
  const beside = page(true)
  beside.contents.frameLoading = true
  expect(await ask(beside)).toBe(true)
})

it('nur die gefragte Seite antwortet', async () => {
  const { leave, page, ask } = setup()
  const silent = page()
  const asked = ask(silent)
  const requestId = Number(silent.contents.send.mock.lastCall?.[1])
  leave.answerUnsaved(requestId, false, page().connection)
  await vi.advanceTimersByTimeAsync(UNSAVED_WITHIN_MS)
  expect(await asked).toBe('unknown')
})
