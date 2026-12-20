/**
 * Der Standard-Skill `minimap-tickets` (setup-onboarding/07, Plan workflows-als-skills S14 (b),
 * ADR 0035): erklärt Agenten ohne Minimap Tickets unter dem Ticket-Ordner, Status, Prüfspalte und
 * Abnahme. Der Text steht unter `content/<sprache>/minimap-tickets.md` und verlinkt die
 * Agenten-Datei und `docs/agents/`, statt sie zu kopieren; die Links gehen vom Ordner des Skills
 * (`.claude/skills/<name>/`, `.agents/skills/<name>/`) drei Stufen hinauf. Rein: gleiche Eingabe,
 * gleiche Bytes.
 */
import type { Language } from '../i18n'
import { assembleSkill, splitFrontmatter, type SkillFile } from '../workflows/skill/document'
import { readFrontmatter } from '../workflows/skill/frontmatter'
import { content, fillPlaceholders } from './templates'

/** Name und Ordner des Skills in beiden Zielen. */
export const TICKETS_SKILL_NAME = 'minimap-tickets'

/**
 * Der Marker `minimap-workflow` des Skills (S4), damit Zustände und Entfernen aus workflows/31
 * unverändert gelten. Die Bibliothek vergibt `workflow-<uuid>`; nur eine von Hand gesetzte ID
 * gleich dieser träfe denselben Ordner.
 */
export const TICKETS_SKILL_ID = 'minimap:tickets'

/** Die Fassung des Inhalts als `minimap-version`; steigt, sobald sich der Text ändert. */
export const TICKETS_SKILL_VERSION = '1'

interface TicketsSkillValues {
  /** Name des Ordners. */
  project: string
  /** Der Ticket-Ordner, relativ zum Ordner. */
  tickets: string
  /** Die Datei mit den Regeln des Projekts. */
  agentFile: 'AGENTS.md' | 'CLAUDE.md'
}

/** Die Dateien des Skills in der gewählten Sprache; beide Ziele bekommen dieselben Bytes. */
export function ticketsSkill(language: Language, values: TicketsSkillValues): SkillFile[] {
  const text = fillPlaceholders(content(language, TICKETS_SKILL_NAME), values).replace(
    /\{\{agentFile\}\}/g,
    values.agentFile
  )
  const split = splitFrontmatter(text)
  const description = readFrontmatter(text)?.entries.get('description')
  // Eingebauter Inhalt: Fehlt die Beschreibung, ist die Datei kaputt, kein Fall zur Laufzeit.
  if (!split || typeof description !== 'string') throw new Error(`tickets skill invalid: ${language}`)
  return assembleSkill({
    name: TICKETS_SKILL_NAME,
    description,
    metadata: { 'minimap-workflow': TICKETS_SKILL_ID, 'minimap-version': TICKETS_SKILL_VERSION },
    disableModelInvocation: false,
    body: split.rest.replace(/^\n+/, ''),
    references: []
  })
}
