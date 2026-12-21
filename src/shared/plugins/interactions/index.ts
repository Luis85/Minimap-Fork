/**
 * Die Interaktionsseiten als Kern-Erweiterung (agent-driven-interactions, wie die Inbox in erweiterungen/08): der
 * Bereich `interactions` des Vertrags mit seinen alten Kanälen, ihr Katalog und die Seite `decisions`
 * („Entscheidungen“). Abgeschaltet bekommt kein Lauf den MCP-Server `minimap-interactions`, es gibt weder Seite
 * noch Knopf über dem Raster noch Gäste; gespeicherte Fragen bleiben unberührt in den App-Daten. Haupt- und
 * Renderer-Teil stehen in `src/main/ipc/plugins/interactions/` und `src/renderer/src/plugins/interactions/`; ihre
 * übrigen Dateien bleiben, wo sie waren.
 */
import * as v from 'valibot'
import { interactionAccess } from '../../contract/interaction-access'
import { interactionLinks } from '../../contract/interaction-links'
import { interactionPins } from '../../contract/interaction-pins'
import { interactionLibrary } from '../../contract/interaction-library'
import { interactionHandover } from '../../contract/interaction-handover'
import { interactionReport } from '../../contract/interaction-report'
import { interactionArchitecture } from '../../contract/interaction-architecture'
import { interactionExport } from '../../contract/interaction-export'
import { interactions } from '../../contract/interactions'
import { studioExchange } from '../../contract/studio-exchange'
import { styleRules } from '../../contract/style-rules'
import { interactionAccess as accessDe } from '../../i18n/de/interaction-access'
import { interactionAccess as accessEn } from '../../i18n/en/interaction-access'
import { interactions as de } from '../../i18n/de/interactions'
import { interactions as en } from '../../i18n/en/interactions'
import { interactionExport as exportDe } from '../../i18n/de/interaction-export'
import { interactionExport as exportEn } from '../../i18n/en/interaction-export'
import { studioExchange as exchangeDe } from '../../i18n/de/studio-exchange'
import { studioExchange as exchangeEn } from '../../i18n/en/studio-exchange'
import { definePlugin } from '../define'

export const interactionsPlugin = definePlugin({
  id: 'interactions',
  title: (m) => m.interactions.heading,
  contract: {
    interactions,
    interactionAccess,
    interactionLinks,
    interactionPins,
    interactionLibrary,
    interactionHandover,
    interactionReport,
    interactionArchitecture,
    interactionExport,
    studioExchange,
    styleRules
  },
  messages: {
    de: { interactions: de, interactionAccess: accessDe, studioExchange: exchangeDe, interactionExport: exportDe },
    en: { interactions: en, interactionAccess: accessEn, studioExchange: exchangeEn, interactionExport: exportEn }
  },
  // Die globale Vorgabe der Aktivierung (Q75); eine Umgebung kann sie überschreiben (Ticket 10, Q92).
  // Der Skill `minimap-interactions` (Ticket 14, Q49): ausdrücklich einzuschalten, wirkt ab dem nächsten Lauf.
  settings: {
    interactionsDefault: v.optional(v.boolean(), false),
    interactionsSkill: v.optional(v.boolean(), false)
  },
  settingLabels: (m) => ({
    interactionsDefault: m.interactionAccess.globalDefault,
    interactionsSkill: m.interactionAccess.skill
  }),
  menuCommands: {
    // Die nächste ausstehende Entscheidung (agent-driven-interactions/07, bedienung.md „Bedienung ohne Maus“) unter
    // „Gehe zu“ nach „Nächste Session, die dich braucht“. Strg+Umschalt+K: A, D, E, F, G, J, L, M, N, P, R, S, U, W
    // und Y sind vergeben. In einem Eingabefeld oder während einer Komposition nimmt der Handler sie nicht, im
    // Terminal bleibt sie beim Prozess (`terminalKeeps`).
    'next-decision': {
      title: (m) => m.interactions.nextDecision,
      keys: 'Mod+Shift+K',
      scope: 'app',
      enabled: (state) => state.inEnvironment,
      menu: 'go',
      section: 'view',
      window: true,
      before: 'go-workspace',
      overview: { area: 'go', before: 'git-bar-toggle' },
      icon: 'chat',
      // Im Terminal geht die Taste an den Prozess: Dort täte der Befehl nichts (R2, Pro-Modus).
      terminalKeeps: true
    }
  },
  // Die native View der Gäste will wissen, ob die Seite verdeckt ist.
  pages: { decisions: { hidden: true } }
})
