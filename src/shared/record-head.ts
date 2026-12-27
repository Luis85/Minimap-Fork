/** Die Textfelder eines PR-Kopfs vor der Umwandlung von YAML in JavaScript lesen (E307, E335). */
import { isCollection, isMap, isPair, isScalar, isSeq, type Document } from 'yaml'
import { isNumericKeyName, readYamlHead } from './yaml-head.ts'

const TEXT_FIELDS = [
  'id',
  'title',
  'branch',
  'base',
  'worktree',
  'arbeitsstand',
  'created_at',
  'updated_at',
  'owner',
  'assignees[]',
  'collaborators[]',
  'claim.since',
  'claim.pending_assignees[]',
  'blocked_by[].ref',
  'blocked_by[].reason',
  'blocked_by[].since',
  'github.assignees[]',
  'github.labels[]',
  'github.url',
  'github.author',
  'github.state',
  'github.head_sha',
  'github.head_repository',
  'github.merged_at',
  'github.created_at',
  'github.updated_at',
  'github.closed_at',
  'github.synced_at',
  'github.merged_by',
  'github.node_id',
  'github.reviews[].by',
  'github.reviews[].at',
  'github.reviews[].state',
  'local_merged_at',
  'azure_devops.repository',
  'azure_devops.head_sha',
  'azure_devops.merged_at'
]
const FIRST_FIELDS = [
  'head',
  'url',
  'labels[]',
  'claim.owner',
  'claim.worktree',
  'author',
  'state',
  'head_sha',
  'head_repository',
  'merged_at',
  'closed_at',
  'synced_at',
  'merged_by',
  'node_id',
  'reviews[].by',
  'reviews[].at',
  'reviews[].state'
]

/** Nur ausdrücklich benannte Listen auflösen. Ein skalares Feld bleibt auch mit falscher Form skalar definiert. */
function valuesAt(root: unknown, path: string): readonly unknown[] {
  return path.split('.').reduce<readonly unknown[]>(
    (nodes, part) => {
      const list = part.endsWith('[]')
      const name = list ? part.slice(0, -2) : part
      return nodes.flatMap((node) => {
        if (!isMap(node)) return []
        const value = node.get(name, true)
        return list ? (isSeq(value) ? value.items : []) : [value]
      })
    },
    [root]
  )
}

/** E307 und E335 erhalten bei impliziten Zahlen die genaue Schreibweise des Textfelds. */
export function readTextNumber(node: unknown): boolean {
  if (!isScalar(node) || typeof node.value !== 'number') return true
  if (node.tag || !node.source) return false
  node.value = node.source
  return true
}

/**
 * Übernimmt den Quelltext in bekannten Textfeldern. Explizit als Zahlen markierte Werte bleiben für die Diagnose unverändert.
 * Zurück kommt das erste Textfeld mit einer solchen Zahl. `only` dient den einzeln gelesenen Identitätsfeldern.
 */
export function readRecordTextFields({ contents }: Document, only?: readonly string[]): string | undefined {
  const first = isMap(contents) && contents.get('schema_version') === 1
  const fields = only ?? (first ? [...TEXT_FIELDS, ...FIRST_FIELDS] : TEXT_FIELDS)
  let invalid: string | undefined
  for (const field of fields) {
    for (const node of valuesAt(contents, field)) if (!readTextNumber(node)) invalid ??= field.replaceAll('[]', '')
  }
  return invalid
}

/** Ob ein zusammengesetzter YAML-Schlüssel Zahlen enthält, die beim Umwandeln in einen Objektschlüssel verloren gingen. */
function hasNumber(root: unknown): boolean {
  const nodes = [root]
  for (const node of nodes) {
    if (isScalar(node) && (typeof node.value === 'number' || isNumericKeyName(node.value))) return true
    if (isCollection(node)) for (const child of node.items) nodes.push(child)
    if (isPair(node)) nodes.push(node.key, node.value)
  }
  return false
}

/**
 * Das Feld mit dem ersten zusammengesetzten Zahlenschlüssel, den das Neuschreiben verändern würde.
 * `$` bezeichnet die Wurzel des Kopfs, wenn es kein übergeordnetes Feld gibt.
 */
export function recordNumberKey({ contents }: Document): string | undefined {
  const entries: { node: unknown; field: string }[] = [{ node: contents, field: '' }]
  for (const { node, field } of entries) {
    if (isSeq(node)) for (const item of node.items) entries.push({ node: item, field })
    if (!isMap(node)) continue
    for (const { key, value } of node.items) {
      if (isCollection(key) && hasNumber(key)) return field || '$'
      const name = isScalar(key) ? String(key.value) : ''
      entries.push({ node: value, field: field && name ? `${field}.${name}` : field || name })
    }
  }
  return undefined
}

/** Der Kopf einer Akte mit ihrer Textfeldregel und dem ersten unzulässigen Zahlenfeld. */
export function readRecordHead(yaml: string, maxLength: number) {
  let invalidNumber: string | undefined
  const head = readYamlHead(yaml, {
    ignore: 'errors',
    maxLength,
    orderedNumbers: true,
    prepare: (document) => {
      invalidNumber = readRecordTextFields(document)
    }
  })
  return head && { ...head, invalidNumber, invalidKey: recordNumberKey(head.document) }
}
