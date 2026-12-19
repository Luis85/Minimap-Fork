/**
 * get_docs (agent-driven-interactions/14, Q70, vertrag.md „get_docs(path, majorVersion)“): versionsgenaue
 * Dokumentation für Agenten, gezielt je Pfad statt als ein großer Text. Rein, ohne Dateisystem und ohne Modell.
 *
 * Pfade: `index` (ohne Pfad), `quickstart`, `events`, `components`, `quick/<typ>` je registriertem Kurztyp
 * (Schema des Inhalts und Rückgabe), `security`, `examples` und `examples/<stufe>` (ein ausführbares Beispiel je
 * Stufe) und `skill` (der Skill `minimap-interactions` als SKILL.md mit seinen Prüffällen).
 *
 * Ablauf „Thema ergänzen“ (46, 54–58): Text in `topics.ts` oder eigener Datei, Pfad in `DOC_TOPICS` (`paths.ts`), Eintrag in
 * `topicOf`. Ein neuer Kurztyp bekommt seinen Pfad von selbst, braucht aber eine Zeile in `COMPONENT_DOCS`; seine
 * Fehlerfälle stehen in `QUICK_ERRORS` (`errors.ts`) und erscheinen unter `quick/<typ>`.
 */
import { toJsonSchema } from '@valibot/to-json-schema'
import { CONTRACT_VERSION } from '../events'
import { QUICK_TYPE_NAMES, quickTypeOf, type QuickTypeName } from '../quick'
import { refuse, type Refusal } from '../reasons'
import { QUICK_ERRORS } from './errors'
import { LEVEL_EXAMPLES } from './examples'
import { DOC_PATHS, DOC_TOPICS, type DocTopic } from './paths'
import { SKILL_CASES, SKILL_RULES, skillText } from './skill'
import { COMPONENT_DOCS, EVENTS, QUICKSTART, SECURITY } from './topics'

/** Die Fassung der Doku; steigt, wenn sich ein Text bei gleicher Vertragsversion ändert. */
export const DOCS_VERSION = 1

const TITLES: Readonly<Record<DocTopic, string>> = {
  index: 'Minimap interactions documentation',
  quickstart: 'Quickstart',
  events: 'Events and acknowledgement',
  components: 'Components (content types)',
  security: 'Security and limits',
  examples: 'One example per level',
  skill: 'Skill minimap-interactions'
}

/** Das JSON-Schema des Inhalts eines Kurztyps; was JSON Schema nicht ausdrückt (Prüffunktionen), prüft der Server. */
function contentSchemaOf(type: QuickTypeName) {
  const quick = quickTypeOf(type)
  return (
    quick &&
    toJsonSchema(quick.content, {
      typeMode: 'input',
      errorMode: 'ignore',
      ignoreActions: ['brand', 'check', 'safe_integer', 'iso_timestamp']
    })
  )
}

function quickDoc(type: QuickTypeName) {
  const { intent, returns } = COMPONENT_DOCS[type]
  // Fehlerfälle je Typ (54–58, `errors.ts`), wenn er welche einträgt.
  const errors = QUICK_ERRORS[type]
  return { title: `content.type ${type}`, intent, returns, schema: contentSchemaOf(type), ...(errors && { errors }) }
}

function topicOf(path: string): Record<string, unknown> | undefined {
  switch (path) {
    case 'index':
      return { paths: DOC_PATHS }
    case 'quickstart':
      return { text: QUICKSTART }
    case 'events':
      return { text: EVENTS }
    case 'components':
      return {
        components: QUICK_TYPE_NAMES.map((type) => ({ type, ...COMPONENT_DOCS[type], docs: `quick/${type}` }))
      }
    case 'security':
      return { text: SECURITY }
    case 'examples':
      return { examples: LEVEL_EXAMPLES }
    case 'skill':
      return { text: skillText(), rules: SKILL_RULES, cases: SKILL_CASES }
  }
  const example = LEVEL_EXAMPLES.find((each) => path === `examples/${each.level}`)
  if (example) return { title: `Level ${example.level}: ${example.title}`, example }
  const type = QUICK_TYPE_NAMES.find((name) => path === `quick/${name}`)
  return type && quickDoc(type)
}

/** Ein Abschnitt der Doku; ohne Pfad das Verzeichnis. Eine andere Hauptversion ist `unsupported`. */
export function readDoc(
  path = 'index',
  majorVersion?: number
): { value: Record<string, unknown> } | Refusal<'unsupported'> {
  if (majorVersion !== undefined && majorVersion !== CONTRACT_VERSION) return refuse('unsupported', '/majorVersion')
  const topic = topicOf(path)
  if (!topic) return refuse('unsupported', '/path')
  const named = DOC_TOPICS.find((each) => each === path)
  const title = named && TITLES[named]
  return { value: { contract: CONTRACT_VERSION, docs: DOCS_VERSION, path, ...(title && { title }), ...topic } }
}
