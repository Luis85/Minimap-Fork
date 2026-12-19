import { describe, expect, it, vi } from 'vitest'
import { loadPage } from '@src/main/adapters/electron/window-load'

/** Eine Seite, deren Laden der Test scheitern lässt; `destroyed` wie nach dem Schließen des Fensters. */
function failingPage(destroyed: boolean) {
  const error = new Error("ERR_FAILED (-2) loading 'app://minimap/index.html'")
  return { error, page: { loadURL: vi.fn(() => Promise.reject(error)), isDestroyed: () => destroyed } }
}

describe('Laden der Seite eines Fensters', () => {
  it('lädt die Adresse in die Seite', async () => {
    const log = { error: vi.fn() }
    const page = { loadURL: vi.fn(() => Promise.resolve()), isDestroyed: () => false }
    loadPage(page, 'app://minimap/index.html', log)
    await vi.waitFor(() => expect(page.loadURL).toHaveBeenCalledWith('app://minimap/index.html'))
    expect(log.error).not.toHaveBeenCalled()
  })

  it('ein Scheitern bei offener Seite steht im Protokoll', async () => {
    const log = { error: vi.fn() }
    const { page, error } = failingPage(false)
    loadPage(page, 'app://minimap/index.html', log)
    await vi.waitFor(() => expect(log.error).toHaveBeenCalledWith('Fenster laden', error))
  })

  it('geht das Fenster zu, während die Seite noch lädt, ist das kein Fehler (App endet gleich nach dem Start)', async () => {
    const log = { error: vi.fn() }
    const { page } = failingPage(true)
    loadPage(page, 'app://minimap/index.html', log)
    await vi.waitFor(() => expect(page.loadURL).toHaveBeenCalled())
    await new Promise((done) => setImmediate(done))
    expect(log.error).not.toHaveBeenCalled()
  })
})
