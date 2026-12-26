/**
 * Neben einer beschädigten Akte entsteht für denselben Branch keine zweite (native-pull-requests/29, E298). Den Branch
 * liest Minimap dafür wie das Skript der Skills (E295) auch aus einem Kopf mit Fehlern, und nur für diese eine Frage: Er
 * kommt in keinen Eintrag der Liste, sonst fiele dieser mit einem fremden Pull Request zusammen (`unread.ts`).
 */
import type { AbsolutePath } from '../../shared/brands'
import { isSafeRefName } from '../../shared/git/ref-name'
import { recordHead, recordParts } from '../../shared/pull-request-record'
import type { PrDamage } from '../../shared/pull-requests'
import { isRecord } from '../../shared/util/as-object'
import { damagedHeadValues } from '../../shared/yaml-head'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Catalog, DamagedFile } from './files'

/** So viel vom Anfang der Datei zählt; der Kopf steht vorn. */
const MAX_BYTES = 1024 * 1024

/** Die Werte des Branchs; in Fassung 1 heißt das Feld `head`, bei zwei Fassungen im Konflikt zählen beide. */
function branchValues(text: string): unknown[] {
  const parts = recordParts(text)
  const head = parts && recordHead(parts.yaml)
  if (head && !head.fault) {
    const fields = isRecord(head.data) ? head.data : {}
    return [fields['schema_version'] === 1 ? fields['head'] : fields['branch']]
  }
  const valuesOf = damagedHeadValues(text)
  const versions = valuesOf('schema_version')
  const first = versions.includes(1)
  const keys = [...(first ? ['head'] : []), ...(first && versions.length === 1 ? [] : ['branch'])]
  return [...new Set(keys.flatMap(valuesOf))]
}

/** Der Branch, den der Text einer beschädigten Akte noch eindeutig nennt; im Zweifel `undefined`. */
export function branchIn(text: string): string | undefined {
  const [branch, ...others] = branchValues(text)
  if (typeof branch !== 'string' || others.length) return undefined
  return isSafeRefName(branch) && !branch.includes('\uFFFD') ? branch : undefined
}

/** Ob die Kopie zählt: nicht, wenn für ihre Akte eine heile gilt, etwa die in der Arbeitskopie des Branchs. */
function counts({ records, conflicts }: Catalog, { item }: DamagedFile): boolean {
  const valid = records.get(item.id)?.item
  return !valid || Boolean(valid.damage) || conflicts.has(item.id)
}

/** Erst der geöffnete Ordner, dann nach dem Pfad: So nennt der Hinweis immer dieselbe Datei. */
const rank = (opened: AbsolutePath, { root, path }: DamagedFile): string =>
  [root === opened ? 0 : 1, root, path].join('\n')

/** Die beschädigte Akte, die für diesen Branch eine neue verhindert, mit Datei und Grund. */
export async function damagedFor(
  files: Pick<EnvironmentFiles, 'readBytes'>,
  catalog: Catalog,
  branch: string
): Promise<PrDamage | undefined> {
  const { opened } = catalog
  const damaged = catalog.damaged.filter((one) => counts(catalog, one))
  damaged.sort((a, b) => (rank(opened, a) < rank(opened, b) ? -1 : 1))
  for (const { item, root, path } of damaged) {
    // Als Bytes: Auch eine Datei, die kein UTF-8 oder zu groß ist, kann ihren Branch noch nennen.
    const read = await files.readBytes(root, path, MAX_BYTES, { mode: 'start' })
    if ('reason' in read || !item.damage || branchIn(new TextDecoder().decode(read.data)) !== branch) continue
    return { ...item.damage, ...(root !== opened && { folder: root }) }
  }
  return undefined
}
