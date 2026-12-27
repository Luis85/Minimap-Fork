/** Die Textfelder eines PR-Kopfs vor der Umwandlung von YAML in JavaScript lesen (E307). */
import { isMap, isScalar, isSeq, type Document } from 'yaml'
import { readYamlHead } from './yaml-head.ts'

const TEXT_FIELDS = [
  'id',
  'title',
  'branch',
  'base',
  'worktree',
  'arbeitsstand',
  'created_at',
  'owner',
  'assignees',
  'collaborators',
  'claim.pending_assignees',
  'blocked_by.ref',
  'github.assignees',
  'github.labels',
  'github.url',
  'github.author',
  'github.state',
  'github.head_sha',
  'github.head_repository',
  'github.merged_at',
  'local_merged_at',
  'azure_devops.repository',
  'azure_devops.head_sha',
  'azure_devops.merged_at'
]
const FIRST_FIELDS = [
  'head',
  'url',
  'labels',
  'claim.owner',
  'claim.worktree',
  'author',
  'state',
  'head_sha',
  'head_repository'
]

const itemsOf = (value: unknown): readonly unknown[] => (isSeq(value) ? value.items : [value])

/** Die Werte am angegebenen Pfad, auch die Felder einzelner Blocker und die einzelnen Zuweisungen. */
function valuesAt(root: unknown, path: string): readonly unknown[] {
  return path
    .split('.')
    .reduce<readonly unknown[]>(
      (nodes, name) => nodes.flatMap((node) => (isMap(node) ? itemsOf(node.get(name, true)) : [])),
      [root]
    )
}

/** Nur eine unmarkierte Folge von Ziffern sagt hier genau denselben Text wie eine Zeichenkette. */
function readDigits(node: unknown): boolean {
  if (!isScalar(node) || typeof node.value !== 'number') return true
  if (node.tag || !/^[0-9]+$/.test(node.source ?? '')) return false
  node.value = node.source
  return true
}

/**
 * Übernimmt den Quelltext in bekannten Textfeldern. Andere Zahlen bleiben für die Diagnose unverändert;
 * zurück kommt das erste Textfeld mit einer solchen Zahl. `only` dient den einzeln gelesenen Identitätsfeldern.
 */
export function readRecordTextFields({ contents }: Document, only?: readonly string[]): string | undefined {
  const first = isMap(contents) && contents.get('schema_version') === 1
  const fields = only ?? (first ? [...TEXT_FIELDS, ...FIRST_FIELDS] : TEXT_FIELDS)
  let invalid: string | undefined
  for (const field of fields) {
    for (const node of valuesAt(contents, field)) if (!readDigits(node)) invalid ??= field
  }
  return invalid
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
  return head && { ...head, invalidNumber }
}
