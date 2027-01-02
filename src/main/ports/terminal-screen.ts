/**
 * Port „Bildschirm am Terminal“ (remote-control/482): Eine Ansicht nimmt das ganze Terminal ein und bekommt einzelne
 * Tasten statt Zeilen. Danach steht wieder da, was vorher da stand. Umgesetzt in `src/main/adapters/terminal-screen.ts`.
 */
import type { Disposable } from './disposable'

type NamedKey =
  | 'up'
  | 'down'
  | 'page-up'
  | 'page-down'
  | 'home'
  | 'end'
  | 'enter'
  | 'back'
  | /** Strg+C; als Signal kommt es hier nicht. */ 'interrupt'

export type ScreenKey = NamedKey | { char: string }

/** Eine Zeile ohne Steuerzeichen. `tone` hebt nur hervor; was er sagt, steht auch im Text. */
export interface ScreenLine {
  text: string
  tone?: 'title' | 'selected' | 'quiet' | 'warn' | 'error' | undefined
}

export interface ScreenSize {
  rows: number
  columns: number
}

export interface ScreenView {
  /** Höchstens `rows` Zeilen; was darüber hinausgeht, fällt weg. */
  render(size: ScreenSize): readonly ScreenLine[]
  key(key: ScreenKey): void
  /** Die Eingabe ist zu Ende, hier drückt niemand mehr eine Taste. */
  end(): void
}

export interface OpenScreen extends Disposable {
  /** Der Inhalt hat sich geändert; gezeichnet wird gebündelt. */
  changed(): void
}

export interface TerminalScreen {
  /** Zeigt die Ansicht bis zum Abmelden; es ist immer höchstens eine offen. */
  open(view: ScreenView): OpenScreen
}
