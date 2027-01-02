import { vi } from 'vitest'
import type { Updater } from '@src/main/ports/updater'
import type { UpdateRelease } from '@src/shared/updates/types'

export const release: UpdateRelease = {
  version: '0.2.0',
  url: 'https://github.com/MichaelKayos/Minimap/releases/tag/v0.2.0',
  date: '2026-12-28',
  notes: 'Neu',
  mode: 'download'
}

export function fakeUpdater() {
  return {
    check: vi.fn<Updater['check']>().mockResolvedValue({ value: release }),
    download: vi.fn<Updater['download']>().mockResolvedValue({ value: true }),
    windowsProcesses: vi.fn<Updater['windowsProcesses']>().mockResolvedValue([]),
    install: vi.fn<Updater['install']>().mockResolvedValue({ value: true })
  }
}
