/** Eine Umgebung ohne Fenster öffnen (agenten-zugriff/47): `openWithoutWindow` und `openEnvironments` auf echten Ordnern. */
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createEnvironmentOpener } from '@src/main/environment'

const environmentPages = vi.fn((): { environment: { path: string } }[] => [])
const openedWithoutWindow = vi.fn()
const beforeOpen = vi.fn(async (_path: string): Promise<void> => {})
const show = vi.fn()
const remember = vi.fn()
const dialog = { message: vi.fn(), chooseFolder: vi.fn() }

let root: string
let openWithoutWindow: ReturnType<typeof createEnvironmentOpener>['openWithoutWindow']
let openEnvironments: ReturnType<typeof createEnvironmentOpener>['openEnvironments']

/** Ein Ordner unter `root`, schon aufgelöst. */
function folder(name: string): string {
  const path = join(root, name)
  mkdirSync(path)
  return path
}

beforeEach(() => {
  root = realpathSync.native(mkdtempSync(join(tmpdir(), 'minimap-ohne-fenster-')))
  vi.clearAllMocks()
  const opener = createEnvironmentOpener({
    recents: { list: () => ({ value: [] }), remember },
    dialog,
    registry: { environmentPages },
    windows: { show, showRecent: vi.fn() },
    mayCloseShells: async () => true,
    beforeOpen,
    openedWithoutWindow
  } as unknown as Parameters<typeof createEnvironmentOpener>[0])
  ;({ openWithoutWindow, openEnvironments } = opener)
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

describe('ohne Fenster (agenten-zugriff/47)', () => {
  it('öffnet den Ordner unter seinem echten Pfad: kein Fenster, kein Hinweis, nicht unter den zuletzt geöffneten', async () => {
    const real = folder('ohne-fenster')
    const link = join(root, 'verweis-ohne-fenster')
    symlinkSync(real, link, 'junction')
    expect(await openWithoutWindow(link)).toEqual({ ok: true })
    expect(openEnvironments()).toContain(real)
    expect(openedWithoutWindow).toHaveBeenCalledOnce()
    // Das Aufräumen von Sandbox-Projekten lässt den Ordner danach stehen (sandbox-projekt/06).
    expect(beforeOpen).toHaveBeenCalledWith(real)
    expect(remember).not.toHaveBeenCalled()
    expect(show).not.toHaveBeenCalled()
    expect(dialog.message).not.toHaveBeenCalled()
  })

  it('nennt jede offene Umgebung einmal, auch wenn ein Fenster sie zeigt', async () => {
    const real = folder('beides')
    await openWithoutWindow(real)
    environmentPages.mockReturnValueOnce([{ environment: { path: real } }])
    expect(openEnvironments().filter((path) => path === real)).toEqual([real])
  })

  it('kein Ordner, eine Datei, oder nicht mehr gewollt: nichts ist offen', async () => {
    const before = openEnvironments()
    const file = join(root, 'datei')
    writeFileSync(file, '')
    const refused = { reason: 'folder-not-found' }
    expect(await openWithoutWindow(join(root, 'fehlt'))).toEqual(refused)
    expect(await openWithoutWindow(file)).toEqual(refused)
    expect(await openWithoutWindow(folder('widerrufen'), () => false)).toEqual(refused)
    expect(openEnvironments()).toEqual(before)
    expect(openedWithoutWindow).not.toHaveBeenCalled()
    expect(dialog.message).not.toHaveBeenCalled()
  })

  it('zwei Aufrufe zugleich prüfen den Ordner einmal; war er weg, geht er später noch auf', async () => {
    const late = join(root, 'spaeter')
    expect(await openWithoutWindow(late)).toHaveProperty('reason')
    folder('spaeter')
    expect(await Promise.all([openWithoutWindow(late), openWithoutWindow(late)])).toEqual([{ ok: true }, { ok: true }])
    expect(beforeOpen).toHaveBeenCalledOnce()
  })
})
