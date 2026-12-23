/** Die Farbschemata der Bilder: `light` für Dokumente und Chats, `dark` mit den Farben der App (`tokens.css`). */
import type { SceneTone } from './scene'

export const DIAGRAM_THEMES = ['light', 'dark'] as const
export type DiagramTheme = (typeof DIAGRAM_THEMES)[number]

interface ThemeColors {
  page: string
  box: string
  line: string
  text: string
  muted: string
  assumption: string
  focusFill: string
  tone: Readonly<Record<SceneTone, string>>
}

export const THEME_COLORS: Readonly<Record<DiagramTheme, ThemeColors>> = {
  light: {
    page: '#ffffff',
    box: '#ffffff',
    line: '#68758a',
    text: '#1b2330',
    muted: '#566275',
    assumption: '#794000',
    focusFill: '#e9f0ff',
    tone: { focus: '#2457b8', person: '#7450b0', system: '#68758a', inner: '#2457b8' }
  },
  dark: {
    page: '#13171d',
    box: '#1a1f27',
    line: '#8b9ab3',
    text: '#ebeff5',
    muted: '#a4afbf',
    assumption: '#f0bf78',
    focusFill: '#23344e',
    tone: { focus: '#b7ceff', person: '#c6b0ec', system: '#8b9ab3', inner: '#a2bfff' }
  }
}

/** Eine Schrift, die auf jedem System da ist; das Bild lädt keine nach. */
export const DIAGRAM_FONT = "'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif"

export const escapeXml = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
