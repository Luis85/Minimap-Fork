/**
 * Kennungen des Katalogs der Prompttexte (cli-aufrufe/15, ADR 0046): je Text, was beim Überschreiben gesperrt ist.
 * Die Wortlaute stehen je Sprache in `de/` und `en/`; `../catalogue.ts` setzt beides zusammen.
 *
 * - `placeholders`: `{{name}}`, die Minimap beim Zusammensetzen füllt; Pflicht im überschriebenen Text und in beiden
 *   Sprachen gleich.
 * - `templateVariables`: Variablen einer Sitzungsvorlage, die der Text nur weiterträgt (gefüllt erst mit der Vorlage);
 *   erlaubt, aber keine Pflicht. Naht zu cli-aufrufe/34: Das Verzeichnis der Variablen ersetzt später diese Liste.
 * - `locked`: Teile, die Minimap parst oder die das Modell als Schema braucht; wörtlich in jeder Sprache gleich.
 * - `fixed`: der ganze Text ist gesperrt (der Schutzblock, Q14).
 * - `limit`: Grenze in Zeichen (UTF-16), sonst `PROMPT_TEXT_LIMIT`.
 */
interface LockedPart {
  kind: 'schema' | 'marker' | 'block'
  text: string
}

export interface PromptTextSpec {
  placeholders: readonly string[]
  templateVariables?: readonly string[]
  locked?: readonly LockedPart[]
  fixed?: boolean
  limit?: number
}

export const PROMPT_TEXT_LIMIT = 20_000

const schema = (text: string): LockedPart => ({ kind: 'schema', text })
const marker = (text: string): LockedPart => ({ kind: 'marker', text })

export const PROMPT_TEXT_SPECS = {
  /** Schutz vor eingebetteten Anweisungen, als Baustein `{{block.untrusted}}` (Q14: gesperrt). */
  'block.untrusted': { placeholders: [], fixed: true },
  /** Entscheidung des Agenten-Turns (`composeTurnPrompt`); das Schema geht als `--json-schema` mit (cli-aufrufe/17). */
  'turn.decision': {
    placeholders: [],
    locked: ['reply', 'no_reply', 'delegate', 'request_human'].map(schema)
  },
  // Inbox (cli-aufrufe/18, `shared/prompts/inbox.ts`): Rahmen und Abschnittsnamen; Rolle, Vorlage, Auftrag und Verlauf
  // sind Inhalte des Nutzers, die der Code dahinter setzt.
  /** Werkzeugsatz des verwalteten Turns; die Namen der Werkzeuge braucht das Modell wörtlich. */
  'inbox.frame': { placeholders: [], locked: [schema('read_thread'), schema('send_message')] },
  /** Satz zur parallelen Delegation (`continuation`); die Felder liest das Schema der Entscheidung. */
  'inbox.delegation': { placeholders: [], locked: [schema('delegate'), schema('targets')] },
  'inbox.section.role': { placeholders: [] },
  'inbox.section.recipients': { placeholders: [] },
  'inbox.section.assignment': { placeholders: ['from'] },
  'inbox.section.references': { placeholders: [] },
  'inbox.section.history': { placeholders: [] },
  'inbox.section.thread': { placeholders: ['thread', 'message', 'actor'] },
  'inbox.section.requirements': { placeholders: [] },
  'inbox.section.parent': { placeholders: ['id'] },
  'inbox.section.recent-history': { placeholders: [] },
  /** Auftrag der unabhängigen Prüfung; die Urteilswörter liest `latestReviewVerdict`. */
  'review.independent': {
    placeholders: [],
    locked: [
      ...['revision', 'observations', 'unchecked', 'recommendation'].map(schema),
      marker('Review: abnehmen — …'),
      marker('Review: zurückgeben — …')
    ]
  },
  /** Satz der Umsetzungsvorlagen; `Zusatzänderung` und `Vorschlag` liest `shared/workflow/extra-changes.ts`. */
  'delivery.explain-changes': {
    placeholders: [],
    locked: [marker('`- Zusatzänderung: '), marker('`- Vorschlag: ')]
  },
  /** Vorlage der Nacharbeit; `Korrektur` liest `shared/workflow/recheck.ts`. */
  'delivery.rework': {
    placeholders: ['column'],
    templateVariables: ['datei', 'file'],
    locked: [marker('- Korrektur: <ID>@<')]
  },
  /** Zusammenfassung der Antworten eines Rats (Mail). */
  'mail.summary': { placeholders: [] }
} as const satisfies Record<string, PromptTextSpec>

export type PromptTextId = keyof typeof PROMPT_TEXT_SPECS

export const PROMPT_TEXT_IDS = Object.keys(PROMPT_TEXT_SPECS) as PromptTextId[]
