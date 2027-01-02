/** Ersatz für den Bildschirm am Terminal (`src/main/ports/terminal-screen.ts`): Tasten hinein, Zeilen heraus. */
import type { ScreenKey, ScreenSize, ScreenView, TerminalScreen } from '@src/main/ports/terminal-screen'

export function fakeTerminalScreen(size: ScreenSize = { rows: 40, columns: 100 }) {
  let view: ScreenView | undefined
  const screen: TerminalScreen = {
    open(shown) {
      view = shown
      return { changed() {}, dispose: () => void (view = undefined) }
    }
  }
  const lines = () => [...(view?.render(size) ?? [])]
  return {
    screen,
    isOpen: () => view !== undefined,
    text: () =>
      lines()
        .map(({ text }) => text)
        .join('\n'),
    /** Die gewählte Zeile. */
    selected: () => lines().find(({ tone }) => tone === 'selected')?.text,
    press(...keys: (ScreenKey | string)[]) {
      for (const key of keys)
        view?.key(typeof key === 'string' && key.length === 1 ? { char: key } : (key as ScreenKey))
    },
    end: () => view?.end()
  }
}
