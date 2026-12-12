import { beforeEach, expect, it, vi } from 'vitest'
import { inboxTray } from '@src/main/adapters/electron/inbox-tray'
import { messages } from '@src/shared/i18n/current'

type Item = { label?: string; click?: () => void }
const fake = vi.hoisted(() => ({
  bitmap: vi.fn<(pixels: Buffer, size: object) => void>(),
  resize: vi.fn(),
  menu: vi.fn<(items: Item[]) => void>(),
  setToolTip: vi.fn(),
  setContextMenu: vi.fn(),
  destroy: vi.fn(),
  confirm: vi.fn(),
  failure: vi.fn()
}))
vi.mock('electron', () => ({
  nativeImage: {
    createFromBitmap: (pixels: Buffer, size: object) => {
      fake.bitmap(pixels, size)
      return { resize: fake.resize }
    }
  },
  Menu: { buildFromTemplate: fake.menu },
  dialog: { showMessageBox: fake.confirm, showErrorBox: fake.failure },
  Tray: class {
    setToolTip = fake.setToolTip
    setContextMenu = fake.setContextMenu
    destroy = fake.destroy
  }
}))

beforeEach(() => {
  vi.clearAllMocks()
})
const actions = () => ({ open: vi.fn(), quit: vi.fn(), emergency: vi.fn(async () => false) })
const state = { roots: 1, running: 2, paused: 0 }

it('erzeugt ein transparentes Briefsymbol und aktualisiert das Menü nur bei geänderten Zählern', () => {
  const task = actions()
  const tray = inboxTray(task)
  if (!tray) throw new Error('Tray fehlt')
  const [pixels, size] = fake.bitmap.mock.calls[0]!
  expect(size).toEqual({ width: 32, height: 32 })
  expect(pixels.byteLength).toBe(4096)
  const pixel = (x: number, y: number) => pixels.readUInt32LE((y * 32 + x) * 4)
  expect(pixel(0, 0)).toBe(0)
  expect(pixel(1, 10)).toBe(pixel(15, 17))
  expect(pixel(15, 9)).not.toBe(pixel(15, 17))
  expect(fake.resize).toHaveBeenCalledWith({ width: 16, height: 16 })
  tray.update(state)
  tray.update({ ...state })
  expect(fake.menu).toHaveBeenCalledTimes(1)
  tray.update({ ...state, paused: 1 })
  expect(fake.setToolTip).toHaveBeenCalledTimes(2)
  const items = fake.menu.mock.calls[0]![0]
  const t = messages().inboxBackground
  items.find((item) => item.label === t.open)?.click?.()
  items.find((item) => item.label === t.quit)?.click?.()
  expect(task.open).toHaveBeenCalledOnce()
  expect(task.quit).toHaveBeenCalledOnce()
  tray.dispose()
  expect(fake.destroy).toHaveBeenCalledOnce()
})

it('stoppt nur nach Bestätigung und zeigt einen fehlgeschlagenen Stopp an', async () => {
  const task = actions()
  const tray = inboxTray(task)
  tray?.update(state)
  const stop = fake.menu.mock.calls[0]![0].find((item) => item.label === messages().inboxBackground.stop)?.click
  fake.confirm.mockResolvedValueOnce({ response: 0 }).mockResolvedValueOnce({ response: 1 })
  stop?.()
  await Promise.resolve()
  expect(task.emergency).not.toHaveBeenCalled()
  stop?.()
  await vi.waitFor(() => expect(fake.failure).toHaveBeenCalledOnce())
  expect(task.emergency).toHaveBeenCalledOnce()
  tray?.dispose()
})

it('verzichtet bei fehlender Systemablage auf Hintergrundbetrieb', () => {
  fake.resize.mockImplementationOnce(() => {
    throw new Error('Keine Systemablage')
  })
  expect(inboxTray(actions())).toBeUndefined()
})
