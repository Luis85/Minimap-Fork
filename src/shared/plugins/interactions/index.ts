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
import { interactions } from '../../contract/interactions'
import { interactionAccess as accessDe } from '../../i18n/de/interaction-access'
import { interactionAccess as accessEn } from '../../i18n/en/interaction-access'
import { interactions as de } from '../../i18n/de/interactions'
import { interactions as en } from '../../i18n/en/interactions'
import { definePlugin } from '../define'

export const interactionsPlugin = definePlugin({
  id: 'interactions',
  title: (m) => m.interactions.heading,
  contract: { interactions, interactionAccess },
  messages: {
    de: { interactions: de, interactionAccess: accessDe },
    en: { interactions: en, interactionAccess: accessEn }
  },
  // Die globale Vorgabe der Aktivierung (Q75); eine Umgebung kann sie überschreiben (Ticket 10, Q92).
  settings: { interactionsDefault: v.optional(v.boolean(), false) },
  settingLabels: (m) => ({ interactionsDefault: m.interactionAccess.globalDefault }),
  menuCommands: {},
  // Die native View der Gäste will wissen, ob die Seite verdeckt ist.
  pages: { decisions: { hidden: true } }
})
