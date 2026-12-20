/**
 * Das Laden der Oberfläche eines Fensters (testarchitektur/81): Schließt das Fenster, bevor `loadURL` fertig ist,
 * lehnt Chromium das Laden ab (`ERR_FAILED`, `ERR_ABORTED`). Das ist kein Fehler; ein Scheitern bei offenem Fenster
 * bleibt einer.
 */
import { EventEmitter } from 'node:events'
import { describe, expect, it, vi } from 'vitest'
import { watchLoad } from '@src/main/adapters/electron/window-load'

/** Wie `BrowserWindow`, soweit `watchLoad` es braucht. */
class FakeWindow extends EventEmitter {
  destroyed = false
  isDestroyed = () => this.destroyed
}

function setup() {
  const window = new FakeWindow()
  const log = { error: vi.fn(), info: vi.fn() }
  let reject!: (error: unknown) => void
  const loaded = new Promise<void>((_, fail) => (reject = fail))
  watchLoad(loaded, window, log)
  return { window, log, reject }
}

const failed = new Error("ERR_FAILED (-2) loading 'app://minimap/index.html'")
const settle = () => new Promise((done) => setTimeout(done, 0))

describe('Laden der Oberfläche eines Fensters (testarchitektur/81)', () => {
  it('scheitert das Laden bei offenem Fenster, steht es als Fehler im Protokoll', async () => {
    const { log, reject } = setup()
    reject(failed)
    await settle()
    expect(log.error).toHaveBeenCalledExactlyOnceWith('Fenster laden', failed)
    expect(log.info).not.toHaveBeenCalled()
  })

  it('schließt das Fenster während des Ladens, ist das abgebrochene Laden nur eine Zeile `info`', async () => {
    const { window, log, reject } = setup()
    window.emit('close')
    reject(failed)
    await settle()
    expect(log.error).not.toHaveBeenCalled()
    expect(log.info).toHaveBeenCalledExactlyOnceWith('Fenster laden abgebrochen', { reason: 'Fenster geschlossen' })
  })

  it('ist das Fenster schon fort, wenn die Ablehnung kommt, gilt dasselbe', async () => {
    const { window, log, reject } = setup()
    window.destroyed = true
    reject(failed)
    await settle()
    expect(log.error).not.toHaveBeenCalled()
    expect(log.info).toHaveBeenCalledOnce()
  })

  it('ein gelungenes Laden schreibt nichts', async () => {
    const window = new FakeWindow()
    const log = { error: vi.fn(), info: vi.fn() }
    watchLoad(Promise.resolve(), window, log)
    await settle()
    expect(log.error).not.toHaveBeenCalled()
    expect(log.info).not.toHaveBeenCalled()
  })
})
