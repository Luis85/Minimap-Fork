/** Was eine Taste in der Suche tut (suche/02, Q6), ohne Oberfläche. */
import { appMenuCommands } from '../../../shared/app-menu-commands'
import { matchesKeys } from '../../../shared/command-keys'
import { uiCommands } from '../../../shared/commands'
import type { HostInfo } from '../../../shared/host'

/** Der Teil eines Tastendrucks, den die Suche braucht. */
export interface AppSearchKeyPress {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  altKey: boolean
  shiftKey: boolean
  isComposing: boolean
  repeat: boolean
  /** Der Druck kam im Suchfeld an. */
  inField: boolean
}

type AppSearchAction =
  | 'close'
  | 'next'
  | 'previous'
  | 'open'
  | 'open-beside'
  | 'next-tab'
  | 'previous-tab'
  | 'sessions-tab'
  | 'files-tab'

/**
 * Esc und das Kürzel der Suche schließen, Strg+Tab und Strg+Umschalt+Tab wechseln
 * den Reiter (auch unter macOS mit Strg), überall im Dialog; die Kürzel, die die
 * Suche mit „Sessions“ und „Dateien“ öffnen (Mod+F, Mod+P), wechseln in diesen
 * Reiter. Pfeile und Enter nur im Feld; Mod+Enter öffnet daneben. Tab allein
 * bleibt beim Browser.
 */
export function appSearchKey(
  event: AppSearchKeyPress,
  host: HostInfo['id']
): { action: AppSearchAction | undefined; swallowed: boolean } {
  if (event.isComposing) return { action: undefined, swallowed: false }
  const action = dialogKey(event, host) ?? (event.inField ? fieldKey(event, host) : undefined)
  return action ?? { action: undefined, swallowed: false }
}

type Taken = { action: AppSearchAction | undefined; swallowed: true }
const take = (action: AppSearchAction | undefined): Taken => ({ action, swallowed: true })

/** Tasten, die überall im Dialog gelten. */
function dialogKey(event: AppSearchKeyPress, host: HostInfo['id']): Taken | undefined {
  if (event.key === 'Escape' || matchesKeys(event, uiCommands['app-search'].keys, host)) return take('close')
  if (matchesKeys(event, uiCommands['sessions-search'].keys, host)) return take('sessions-tab')
  if (matchesKeys(event, appMenuCommands['file-search'].keys, host)) return take('files-tab')
  if (event.key !== 'Tab' || !event.ctrlKey || event.altKey || event.metaKey) return undefined
  return take(event.shiftKey ? 'previous-tab' : 'next-tab')
}

/** Pfeile und Enter im Feld. */
function fieldKey(event: AppSearchKeyPress, host: HostInfo['id']): Taken | undefined {
  if (event.key === 'ArrowDown') return take('next')
  if (event.key === 'ArrowUp') return take('previous')
  if (event.key !== 'Enter') return undefined
  if (event.repeat) return take(undefined)
  return take((host === 'darwin' ? event.metaKey : event.ctrlKey) ? 'open-beside' : 'open')
}

/**
 * `/` irgendwo im Reiter „Work“ öffnet die Suche mit „Sessions“ (suche/07, Q27),
 * auch auf „Neue Session“ eines leeren Baums; nicht beim Tippen in einem Feld.
 * Umschalt zählt nicht mit: Auf deutscher Tastatur ist `/` Umschalt+7.
 */
export function slashOpensSearch(
  press: Pick<AppSearchKeyPress, 'key' | 'altKey' | 'ctrlKey' | 'metaKey' | 'isComposing'>,
  typing: boolean
): boolean {
  return press.key === '/' && !press.altKey && !press.ctrlKey && !press.metaKey && !press.isComposing && !typing
}

/** Der Treffer `step` Plätze weiter; an den Enden bleibt er stehen (Klickdummy). Ohne Treffer 0. */
export function steppedIndex(count: number, current: number, step: number): number {
  return count ? Math.min(count - 1, Math.max(0, current + step)) : 0
}

/** Die Kennung des markierten Treffers für `aria-activedescendant`; ohne Treffer keine. */
export function activeHitId(count: number, highlighted: number): string | undefined {
  return count ? `app-search-hit-${highlighted}` : undefined
}
