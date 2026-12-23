/**
 * Eine Datei `<id>.md` unter `.minimap/azure-devops/backlog/` (azure-devops/03): ein Work Item als Abbild, mit Herkunft
 * und Prüfsumme im Frontmatter. Der Text hängt nur vom Work Item und der Verbindung ab, nicht von Sprache oder Zeit:
 * Zwei Rechner schreiben dieselbe Datei. Was sich nicht zuordnen lässt, fasst der Abruf nie an.
 */
import { parse, stringify } from 'yaml'
import * as v from 'valibot'
import { organizationUrl, type AzureConnection } from '../../shared/azure-devops/connection'
import { splitHead } from '../../shared/frontmatter'
import type { Sha256OfText } from '../../shared/text-shape'
import type { WorkItem, WorkItemText } from '../ports/azure-devops'
import { personName, safeHeading, safeValue } from './outside-text'

/** Die Fassung der Datei; eine neuere gehört einem neueren Minimap und bleibt stehen. */
const SCHEMA_VERSION = 1

/** Zeilenenden zählen nicht als Änderung: Git schreibt sie beim Auschecken um. */
const unixText = (text: string): string => text.replace(/^\uFEFF/, '').replaceAll('\r\n', '\n')

export const sameText = (one: string, other: string): boolean => unixText(one) === unixText(other)

const present = (key: string, value: string | number | undefined) =>
  value === undefined || value === '' ? {} : { [key]: value }

const optionalValue = (key: string, text: string | undefined) => present(key, text && safeValue(text))

/** Der Text der Datei; `category` ist die Kategorie des Zustands, `markdown` macht aus einem Feld Markdown. */
export function backlogText(
  item: WorkItem,
  category: string | undefined,
  connection: AzureConnection,
  tools: { sha256: Sha256OfText; markdown: (field: WorkItemText) => string }
): string {
  const { organization, project } = connection
  const head = stringify(
    {
      source: 'azure-devops',
      organization,
      project,
      id: item.id,
      title: safeValue(item.title),
      type: safeValue(item.type),
      state: safeValue(item.state),
      ...optionalValue('category', category),
      ...present('parent', item.parent),
      ...present('assigned', item.assigned && personName(item.assigned)),
      ...optionalValue('iteration', item.iteration),
      ...optionalValue('area', item.area),
      url: `${organizationUrl(organization)}/${encodeURIComponent(project)}/_workitems/edit/${item.id}`,
      revision: item.revision,
      schema_version: SCHEMA_VERSION
    },
    { lineWidth: 0 }
  )
  const section = (title: string, field: WorkItemText | undefined): string => {
    const text = field && tools.markdown(field)
    return text ? `\n## ${title}\n\n${text}\n` : ''
  }
  const body =
    `\n# ${safeHeading(item.title) || item.id}\n\n> Aus Azure DevOps übernommen\n` +
    section('Beschreibung', item.description) +
    section('Abnahmekriterien', item.criteria)
  const sum = tools.sha256(`---\n${head}---\n${body}`)
  return `---\n${head}checksum: ${sum}\n---\n${body}`
}

/** Nummern sind beim Dienst 32 Bit breit; eine größere in einer Datei ließe jede Abfrage nach ihr scheitern. */
const MAX_ID = 2 ** 31 - 1

const headSchema = v.object({
  source: v.literal('azure-devops'),
  organization: v.string(),
  project: v.string(),
  id: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_ID)),
  title: v.fallback(v.optional(v.string()), undefined),
  schema_version: v.literal(SCHEMA_VERSION)
})

/** Eine Datei, die ein Abruf angelegt hat: woher sie stammt und ob sie seither jemand geändert hat. */
export interface BacklogFile {
  id: number
  /** Wie er in der Datei steht; er kann von Hand geändert sein. */
  title: string | undefined
  connection: AzureConnection
  edited: boolean
}

function headOf(yaml: string): v.InferOutput<typeof headSchema> | undefined {
  try {
    const head = v.safeParse(headSchema, parse(yaml, { logLevel: 'error' }))
    return head.success ? head.output : undefined
  } catch {
    return undefined
  }
}

/** Die Zeile steht im Frontmatter, also vor jeder gleichen Zeile im Text. */
const CHECKSUM = /^checksum: ([0-9a-f]{64})\n/m
const CONFLICT = /^(?:<{7}|={7}|>{7})(?: |$)/m

/** `undefined`: nicht zuzuordnen, etwa eine fremde Datei, ein Merge-Konflikt oder eine neuere Fassung. */
export function readBacklogFile(raw: string, sha256: Sha256OfText): BacklogFile | undefined {
  const text = unixText(raw)
  const head = headOf(splitHead(text)?.yaml ?? '')
  if (!head) return undefined
  const edited = CHECKSUM.exec(text)?.[1] !== sha256(text.replace(CHECKSUM, ''))
  // Code in einem Work Item darf so aussehen; ein Konflikt ändert dagegen immer die Prüfsumme.
  if (edited && CONFLICT.test(text)) return undefined
  const { id, title, organization, project } = head
  return { id, title, connection: { organization, project }, edited }
}
