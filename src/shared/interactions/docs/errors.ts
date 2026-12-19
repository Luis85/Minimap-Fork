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
  // Ticket 55: Datenmodell und Migrationsvorschlag; Inhalt beim Anlegen, Antwort im Ereignis.
  database: [
    { path: '/content/tables', rule: 'too_few', when: 'fewer than two tables' },
    { path: '/content/tables', rule: 'too_many', when: 'more than 50 tables' },
    { path: '/content/tables/<i>/id', rule: 'unique_ids', when: 'two tables share an id' },
    { path: '/content/tables/<i>/label', rule: 'not_empty', when: 'table name without visible text' },
    { path: '/content/rows', rule: 'required', when: 'no row count' },
    { path: '/content/rows', rule: 'out_of_range', when: 'negative row count' },
    { path: '/payload/tableId', rule: 'known_option', when: 'answer names another table than the first' },
    { path: '/payload/column', rule: 'pattern', when: 'column name outside ^[a-z][a-z0-9_]{0,62}$' },
    { path: '/payload/column', rule: 'unique_ids', when: 'column name already taken (id)' },
    { path: '/payload/type', rule: 'allowed_value', when: 'type other than TEXT or INTEGER' },
    {
      path: '/payload/fill',
      rule: 'invalid_value',
      when: 'fill does not match type and required ("" for TEXT, 0 for INTEGER, null if optional)'
    }
  ],
  // Ticket 57: Rechtevorschläge pro Rolle; Inhalt beim Anlegen, Antwort im Ereignis.
  access: [
    { path: '/content/roles', rule: 'too_few', when: 'no role' },
    { path: '/content/resources', rule: 'too_few', when: 'no resource' },
    { path: '/content/roles', rule: 'too_many', when: 'more than 50 roles' },
    { path: '/content/resources', rule: 'too_many', when: 'more than 50 resources' },
    {
      path: '/content',
      rule: 'too_many',
      when: 'roles × resources too large: the full answer must fit into one event (64,000 characters)'
    },
    { path: '/content/roles/<i>/id', rule: 'unique_ids', when: 'two roles share an id' },
    { path: '/content/resources/<i>/id', rule: 'unique_ids', when: 'two resources share an id' },
    { path: '/content/roles/<i>/label', rule: 'not_empty', when: 'role name without visible text' },
    {
      path: '/content/grants',
      rule: 'unknown_field',
      when: 'content carries permissions; it only names roles and resources'
    },
    { path: '/payload/grants', rule: 'too_few', when: 'answer misses a cell' },
    { path: '/payload/grants/<i>', rule: 'unique_ids', when: 'answer names a cell twice' },
    { path: '/payload/grants/<i>/roleId', rule: 'known_option', when: 'answer names an unknown role' },
    { path: '/payload/grants/<i>/resourceId', rule: 'known_option', when: 'answer names an unknown resource' },
    { path: '/payload/grants/<i>/access', rule: 'allowed_value', when: 'level other than none, read or write' },
    { path: '/payload/reason', rule: 'required', when: 'a level above none without a reason' }
  ]
}
