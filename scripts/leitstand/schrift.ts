/**
 * Die Schrift des Leitstands, eingebettet: Hanken Grotesk (OFL-1.1, Lizenz daneben), damit Artefakt, Datei und PDF auf
 * jedem Rechner gleich aussehen. Die Dateien stammen unverändert aus `@fontsource-variable/hanken-grotesk` 5.3.1; das Paket
 * selbst braucht niemand.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/** Dateien und Zeichen, wie das Paket sie teilt: Der Browser liest die zweite nur, wenn ein Zeichen daraus vorkommt. */
const PARTS = [
  {
    file: 'hanken-grotesk-latin-ext-wght-normal.woff2',
    range:
      'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'
  },
  {
    file: 'hanken-grotesk-latin-wght-normal.woff2',
    range:
      'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
  }
]

/** `folder` ist der Ordner dieses Moduls; gebündelt kennt der Befehl ihn nicht selbst. */
export const fontFaces = (folder: string): string =>
  PARTS.map(({ file, range }) => {
    const data = readFileSync(join(folder, 'schrift', file)).toString('base64')
    return `@font-face{font-family:"Hanken Grotesk";font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${data}) format("woff2");unicode-range:${range}}`
  }).join('\n')
