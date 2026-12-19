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
  // Ticket 30: Bericht; nur der Inhalt wird geprüft, eine Antwort gibt es nicht.
  report: [
    { path: '/content/findings', rule: 'too_few', when: 'no finding' },
    { path: '/content/findings/<i>/source', rule: 'required', when: 'finding with neither source nor unverified' },
    {
      path: '/content/findings/<i>/unverified',
      rule: 'invalid_value',
      when: 'finding with both source and unverified'
    },
    { path: '/content/findings/<i>/id', rule: 'unique_ids', when: 'two findings share an id' },
    { path: '/content/checks/<i>/id', rule: 'unique_ids', when: 'two checks share an id' },
    { path: '/content/checks/<i>/test', rule: 'required', when: 'check result without a named test' },
    { path: '/content/checks/<i>/findingIds/<i>', rule: 'known_option', when: 'check names an unknown finding' },
    { path: '/payload', rule: 'invalid_value', when: 'any answer: a report has none' }
  ],
  // Ticket 58: Änderungsfolgen; Modell beim Anlegen, Antwort im Ereignis.
  impact: [
    { path: '/content/nodes/<i>/id', rule: 'unique_ids', when: 'two nodes share an id' },
    { path: '/content/nodes/<i>/uses/<i>', rule: 'known_option', when: 'uses names a node that is not in nodes' },
    { path: '/content/nodes/<i>/uses/<i>', rule: 'unique_ids', when: 'a node names the same use twice' },
    { path: '/content/nodes', rule: 'too_few', when: 'no node' },
    { path: '/content/nodes/<i>/uses', rule: 'required', when: 'node without a uses list (may be empty)' },
    { path: '/payload/rootId', rule: 'known_option', when: 'answer names an unknown changed node' },
    { path: '/payload/testIds', rule: 'too_few', when: 'answer without a test area' },
    { path: '/payload/testIds/<i>', rule: 'unique_ids', when: 'answer names a test area twice' },
    {
      path: '/payload/testIds/<i>',
      rule: 'known_option',
      when: 'answer names a node that is not reachable from rootId'
    }
  ]
}
