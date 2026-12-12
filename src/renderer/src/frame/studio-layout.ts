/**
 * Die Aufteilung im Studio (design-studio/16, N6): Unter 1440 px ist die linke
 * Seitenleiste eingeklappt, damit Seite, Rückmeldungen (Ticket 15) und die
 * rechte Leiste nebeneinander passen; bei 1280 px etwa 600, 300 und 380 px.
 * Das Einklappen ist nur geliehen: Die Einstellung `sidebarCollapsed` bleibt,
 * was der Nutzer außerhalb des Studios gewählt hat.
 */

/** Ab dieser Fensterbreite bleibt die linke Seitenleiste im Studio, wie sie eingestellt ist. */
export const STUDIO_WIDE_WINDOW = 1440

/** Die Breite der rechten Leiste im Studio, solange der Nutzer keine gemerkt hat. */
export const STUDIO_RIGHT_WIDTH = 380

/** Klappt das Studio die linke Seitenleiste gerade für sich ein? */
export function studioFoldsLeft(inStudio: boolean, windowWidth: number): boolean {
  return inStudio && windowWidth < STUDIO_WIDE_WINDOW
}

/**
 * Ob die linke Seitenleiste eingeklappt ist: im Studio unter 1440 px eingeklappt,
 * bis der Nutzer sie dort aufklappt (`toggled`, nur für diesen Aufenthalt); sonst die Einstellung.
 */
export function leftCollapsed(persisted: boolean, folds: boolean, toggled: boolean | undefined): boolean {
  return folds ? (toggled ?? true) : persisted
}
