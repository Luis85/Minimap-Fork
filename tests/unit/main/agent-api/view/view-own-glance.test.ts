/**
 * Der Blick auf das eigene Fenster für den Verweis „Bild“ im Composer (agenten-zugriff/11): `view.capture` durch das
 * Tor als `owner` (agenten-zugriff/43), als `data:`-URL; verborgen oder ohne Stand ein Grund, ohne die Aufnahme zu
 * fragen. Echt sind Tor, Register der Zugriffe, Handler und die Ansicht je Fenster.
 */
import { describe, expect, it, vi } from 'vitest'
import { pngSize } from '@src/main/adapters/electron/guest-cdp'
import type { ViewReport } from '@src/shared/agent-api/view'
import { absolutePath } from '@src/shared/brands'
import { fakePage, type FakePage } from '@tests/fakes/connection'
import { fakeViewWindows } from '@tests/fakes/views'
import { fakeWindowCapture } from '@tests/fakes/window-capture'
import { glanceOver } from '@tests/support/window-glance'

const U = absolutePath('/u')
const file: ViewReport = { subject: { kind: 'file', entry: 'src/a.ts', line: 3 }, included: true }

function setup(blocked?: 'before' | 'after') {
  const view = fakeViewWindows()
  const size = { width: 1200, height: 800, scale: 1 }
  const shots = fakeWindowCapture({ 1: size, 2: size })
  const pages = new Map<string, FakePage>()
  const open = (...at: Parameters<typeof view.open>) => {
    const page = view.open(...at)
    pages.set(page.id, page)
    return page
  }
  /** Ein Fenster in `U`, das noch keinen Stand gemeldet hat; für jede Kennung, die der Test nicht öffnete. */
  const silent = fakePage(9)
  const registry = {
    environmentOf: (page: { id: string }) => (page.id === silent.id ? { path: U, name: U } : view.environmentOf(page))
  }
  const asked: boolean[] = []
  const shownFiles = {
    watchShown: () => ({
      current: () => true,
      async next(last: boolean) {
        asked.push(last)
        const denied = blocked === (last ? 'after' : 'before')
        return { entries: [], other: denied, environment: denied ? null : U }
      }
    })
  }
  const { access, glance: glanceFrom } = glanceOver({ views: view.views, capture: shots.capture, registry, shownFiles })
  const check = vi.spyOn(access, 'check')
  const glance = (id: string) => glanceFrom(pages.get(id) ?? silent)
  return { ...view, ...shots, access, check, glance, open, asked }
}

describe('windowGlance (agenten-zugriff/11, 43)', () => {
  it('das sichtbare Fenster der Verbindung: ein PNG als data:-URL in seiner Größe', async () => {
    const { views, open, glance, shots } = setup()
    const page = open(1, U)
    views.changed(page, file)
    const shot = await glance(page.id)
    expect(shots).toEqual([1])
    if (!('value' in shot)) throw new Error('kein Blick')
    expect(shot.value.startsWith('data:image/png;base64,')).toBe(true)
    const png = new Uint8Array(Buffer.from(shot.value.slice('data:image/png;base64,'.length), 'base64'))
    expect(pngSize(png)).toEqual({ width: 1200, height: 800 })
  })

  it('gibt dem Composer weder beim offenen noch beim kurz sichtbaren Feedbackdialog ein Bild', async () => {
    for (const blocked of ['before', 'after'] as const) {
      const { views, open, glance, shots, asked } = setup(blocked)
      const page = open(1, U)
      views.changed(page, file)
      await expect(glance(page.id)).resolves.toEqual({ reason: 'capture-failed' })
      expect(asked).toEqual(blocked === 'before' ? [false] : [false, true])
      expect(shots).toEqual(blocked === 'before' ? [] : [1])
    }
  })

  it('minimiert: window-hidden ohne Aufnahme; ohne Stand des Fensters no-window', async () => {
    const { views, open, glance, shots } = setup()
    const page = open(1, U, { minimized: true })
    views.changed(page, file)
    await expect(glance(page.id)).resolves.toEqual({ reason: 'window-hidden' })
    await expect(glance('unbekannt')).resolves.toEqual({ reason: 'no-window' })
    expect(shots).toEqual([])
  })

  it('nimmt das sendende Fenster auf, nicht das zuletzt fokussierte derselben Umgebung', async () => {
    const { views, open, glance, shots } = setup()
    const sending = open(1, U)
    const focused = open(2, U, { focused: true })
    for (const page of [sending, focused]) views.changed(page, file)
    await expect(glance(sending.id)).resolves.toHaveProperty('value')
    expect(shots).toEqual([1])
  })

  it('„Seite mitsenden“ aus: trotzdem ein Bild, und niemand fragt das Register der Zugriffe', async () => {
    const { access, check, views, open, glance } = setup()
    const page = open(1, U)
    views.changed(page, { ...file, included: false })
    await expect(glance(page.id)).resolves.toHaveProperty('value')
    expect(check).not.toHaveBeenCalled()
    expect(access.overview(U)).toEqual({ grants: [], requests: [] })
  })

  it('scheitert die Aufnahme: capture-failed; von der Startseite no-environment, ohne Aufnahme', async () => {
    const { views, open, glance, shots, windows } = setup()
    const page = open(1, U)
    views.changed(page, file)
    windows[1] = { width: 1200, height: 800, scale: 1, fails: true }
    await expect(glance(page.id)).resolves.toEqual({ reason: 'capture-failed' })
    await expect(glance(open(2, undefined).id)).resolves.toEqual({ reason: 'no-environment' })
    expect(shots).toEqual([1])
  })
})
