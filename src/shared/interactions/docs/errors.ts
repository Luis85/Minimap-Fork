/**
 * Die Fehlerfälle je Kurztyp für get_docs (`quick/<typ>`, agent-driven-interactions/14, Q92): welche fachliche
 * Prüfung ein Aufruf oder eine Antwort an welchem Pfad bricht. Die Tickets 54–58 tragen ihren Typ hier ein; ein Typ
 * ohne Eintrag nennt keine eigenen Fehlerfälle über die Schemaprüfung hinaus. Die Fälle prüft je Typ ein Test gegen
 * die echte Prüfung, damit die Doku nichts anderes sagt als der Server.
 */
import type { QuickTypeName } from '../quick'
import type { InputRule } from '../reasons'

/** Ein dokumentierter Fehlerfall: Pfad (mit `<i>` für eine Stelle), Regel und wann er eintritt. */
interface QuickError {
  path: string
  rule: InputRule
  when: string
}

export const QUICK_ERRORS: Partial<Readonly<Record<QuickTypeName, readonly QuickError[]>>> = {
  // Ticket 54: API-Vergleich; Inhalt beim Anlegen, Antwort im Ereignis.
  api: [
    { path: '/content/changes/<i>/id', rule: 'unique_ids', when: 'two changes share an id' },
    { path: '/content/changes', rule: 'too_few', when: 'no change' },
    { path: '/content/changes', rule: 'too_many', when: 'more than 50 changes' },
    { path: '/content/changes/<i>/clients', rule: 'too_many', when: 'more than 50 consumers for one change' },
    { path: '/content/endpoint', rule: 'not_empty', when: 'endpoint without visible text' },
    { path: '/payload/policy', rule: 'required', when: 'answer without a chosen policy' },
    { path: '/payload/changeIds', rule: 'too_few', when: 'answer misses a shown change' },
    { path: '/payload/changeIds/<i>', rule: 'unique_ids', when: 'answer names a change twice' },
    { path: '/payload/changeIds/<i>', rule: 'known_option', when: 'answer names an unknown change' }
  ],
  // Ticket 56: Ausfallsimulation; Wartewerte nur synthetisch, retries und pauseMs nur bei retry.
  failure: [
    { path: '/content/service', rule: 'not_empty', when: 'service without visible text' },
    { path: '/content/attemptMs', rule: 'out_of_range', when: 'attemptMs outside 1 to 60000' },
    { path: '/content/recoveryMs', rule: 'out_of_range', when: 'recoveryMs outside 0 to 600000' },
    { path: '/content/recoveryMs', rule: 'whole_number', when: 'recoveryMs with a fraction' },
    { path: '/content/retries', rule: 'unknown_field', when: 'retries or pauseMs in the content: the user picks them' },
    { path: '/payload/strategy', rule: 'required', when: 'answer without a strategy' },
    { path: '/payload/strategy', rule: 'allowed_value', when: 'strategy other than retry, abort or cache' },
    { path: '/payload/pauseMs', rule: 'required', when: 'retry without pauseMs' },
    { path: '/payload/retries', rule: 'out_of_range', when: 'retries outside 1 to 10' },
    { path: '/payload/pauseMs', rule: 'invalid_value', when: 'pauseMs off the 10 ms grid (0 to 10000)' },
    { path: '/payload/retries', rule: 'unknown_field', when: 'abort or cache with retries or pauseMs' }
  ]
}
