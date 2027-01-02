import { beforeEach, expect, it, vi } from 'vitest'
import { clipboard } from '@src/shared/contract/clipboard'
import { errorLine } from '@src/main/diagnostics/logger'
import type { Logger } from '@src/main/ports/logger'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import { fakeSystemHost } from '../../../fake-system-host'
import { routeClipboard } from '@src/main/ipc/routes/clipboard'
import { routeHarness } from '@tests/support/route-harness'
import { fakePage } from '@tests/fakes/connection'

const focused = { contents: undefined as unknown }
const host = fakeSystemHost()
const writeText = host.clipboard.writeText

/** Das Protokoll, das der Zusammenbau sonst reicht. */
const log = { error: vi.fn<Logger['error']>(), info: vi.fn() }

/** Meldet die Zwischenablage am echten Router an. */
function routes() {
  return routeHarness<Page>((router) =>
    routeClipboard(router, host.clipboard, { focusedPage: () => (focused.contents ?? null) as Page | null }, log)
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  focused.contents = undefined
})

it('schreibt nur aus dem Fenster mit Fokus in die Zwischenablage und meldet das Ergebnis (Nachlauf 01)', async () => {
  const active = fakePage(1)
  const other = fakePage(2)
  focused.contents = active
  const route = routes()
  expect(await route.call(clipboard.writeText, 'aus dem Hintergrund', other)).toEqual({ ok: false })
  expect(writeText).not.toHaveBeenCalled()
  expect(await route.call(clipboard.writeText, 'aus dem Fenster vorn', active)).toEqual({ ok: true })
  expect(writeText).toHaveBeenCalledExactlyOnceWith('aus dem Fenster vorn')
})

it.each(['Wurf', 'Ablehnung'])('gibt bei %s der Zwischenablage weder Titel, Text noch Token aus', async (kind) => {
  const sender = fakePage(1)
  focused.contents = sender
  const title = 'PrivaterTitel734'
  const body = 'PrivaterText829'
  const token = 'PrivaterKopierToken502'
  const text = `${title}\n${body} ${token}`
  writeText.mockImplementationOnce((content) => {
    const failure = new Error(`Kopieren fehlgeschlagen: ${content}`)
    failure.stack = `Error: ${failure.message}\n    at writeText (${title}/${body}/${token}:42:7)`
    if (kind === 'Wurf') throw failure
    return Promise.reject(failure)
  })

  const route = routes()
  await expect(route.call(clipboard.writeText, text, sender)).resolves.toStrictEqual({ ok: false })
  expect(route.log).not.toHaveBeenCalled()
  expect(route.messageFailed).not.toHaveBeenCalled()
  expect(sender.send).not.toHaveBeenCalled()
  expect(log.info).not.toHaveBeenCalled()
  expect(writeText).toHaveBeenCalledExactlyOnceWith(text)
  expect(log.error).toHaveBeenCalledExactlyOnceWith('In die Zwischenablage schreiben', expect.any(Error))
  const [operation, error] = log.error.mock.calls[0]!
  expect(error).toMatchObject({ name: 'Error', message: '' })
  const line = errorLine(operation, error, new Date(0))
  expect(JSON.parse(line)).toMatchObject({ operation: 'In die Zwischenablage schreiben', level: 'error', message: '' })
  expect(line).not.toContain(title)
  expect(line).not.toContain(body)
  expect(line).not.toContain(token)
})

it('kopiert nur PNG-Daten aus dem aktiven Fenster und meldet Schreibfehler', async () => {
  const active = fakePage(1)
  const other = fakePage(2)
  focused.contents = active
  const route = routeHarness<Page>((router) =>
    routeClipboard(router, host.clipboard, { focusedPage: () => active }, log)
  )
  const image = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
  expect(await route.call(clipboard.writeImage, image, other)).toEqual({ ok: false })
  expect(host.clipboard.writeImage).not.toHaveBeenCalled()
  expect(await route.call(clipboard.writeImage, image, active)).toEqual({ ok: true })
  expect(host.clipboard.writeImage).toHaveBeenCalledExactlyOnceWith(image)
  host.clipboard.writeImage.mockRejectedValueOnce(new Error())
  expect(await route.call(clipboard.writeImage, image, active)).toEqual({ ok: false })
})
