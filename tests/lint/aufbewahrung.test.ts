/**
 * Regeltest (remote-control/256): Wie lange Berichte und Seiten bleiben, wählt nur der Mensch am Rechner. Der Name der
 * Einstellung und ihr Kanal stehen an keiner Stelle, die ein Agent oder ein gekoppeltes Gerät erreicht; eine neue Stelle
 * macht ihn rot. Dass ein Handy sie zeigt, läuft über die Fähigkeit `agent-pages`, nur lesend.
 */
import { expect, it } from 'vitest'
import { sources } from './quellen'

const PLACES = [
  'src/main/ipc/plugins/interactions/index.ts',
  'src/main/ipc/routes/interaction-access.ts',
  'src/shared/plugins/interactions/index.ts'
]

it('setzen die Aufbewahrung nur das Fenster und der Haupt-Teil der Erweiterung', () => {
  const found = sources
    .filter(({ file }) => !file.startsWith('src/renderer/'))
    .filter(({ text }) => /interactionsRetention|retention\.choose\(/.test(text))
    .map(({ file }) => file)
  expect(found.sort()).toEqual(PLACES)
})
