/**
 * Git als feste Kern-Erweiterung (architecture/130, Plan E3, ADR 0033): ihre Bereiche `git`, `gitActions` und
 * `gitBar` des Vertrags (in `./contract.ts`) mit den alten Kanälen (`git.*`, `git-actions.*`, `git-bar.*`) und ihr Katalog, die Texte
 * der Git-Leiste, die Ereignisse `git.*` (architecture/131, `./events.ts`) und die Operationen `git.*` der
 * Agenten-API (git/08, `./operations.ts`). Haupt- und Renderer-Teil stehen in `src/main/ipc/plugins/git/` und `src/renderer/src/plugins/git/`.
 * Sie ist fest (`switch: 'fixed'`): ohne Schalter in der Liste der Erweiterungen, ein gespeichertes „aus“ wirkt nicht.
 * Was Git darf, regeln ADR 0016, 0017 und 0022 bis 0026; daran ändert der Umzug nichts.
 */
import { catalogType, definePlugin } from '../define'
import { gitEvents } from './events'
import type { gitMessages } from './messages'

export const gitPlugin = definePlugin({
  id: 'git',
  title: (m) => m.gitBar.label,
  switch: 'fixed',
  catalog: catalogType<typeof gitMessages>(),
  // Die Operationen dazu stehen in `./operations.ts` und kommen erst in `./contract.ts` dazu.
  reasonWords: (m) => m.gitReasons,
  settings: {},
  menuCommands: {},
  pages: {},
  // Aus den Wächtern von Checkout und Worktrees (architecture/131).
  events: gitEvents
})
