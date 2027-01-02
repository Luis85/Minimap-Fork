import type { MenuItemConstructorOptions } from 'electron'
import { vi } from 'vitest'
import { messagesFor, type Language } from '@src/shared/i18n'
import type { MenuActions, MenuState } from '@src/main/ports/menu-host'
import type { WindowConnection as Page } from '@src/main/ports/connection'
import { fakePage } from '@tests/fakes/connection'

/** Die Seite des Fensters, in dem geklickt wurde; ohne Fenster keine. */
export const clickedPage = fakePage(7)

/** Die Seite zum Fenster des Klicks, wie `pageOfWindow` in `windows.ts`. */
export const pageOf = (window: unknown): Page | null => (window ? clickedPage : null)

export const actions = {
  toWindow: vi.fn(),
  run: vi.fn(),
  setLanguage: vi.fn()
} satisfies MenuActions

/** Ohne Fenster beim Klick: keine Seite, kein Häkchen. */
export const noPage = { page: null, checked: false }

export const state = (language: Language, rest: Partial<MenuState> = {}): MenuState => ({
  messages: messagesFor(language),
  language,
  recording: false,
  inEnvironment: true,
  packaged: false,
  autoSave: false,
  sidebarCollapsed: false,
  ...rest
})

export function items(template: MenuItemConstructorOptions[]): MenuItemConstructorOptions[] {
  return template.flatMap((item) => [item, ...items(Array.isArray(item.submenu) ? item.submenu : [])])
}
