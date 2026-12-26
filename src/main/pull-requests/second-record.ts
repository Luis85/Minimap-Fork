/**
 * Neben einer beschädigten Akte entsteht für denselben Branch keine zweite (native-pull-requests/29, E298). Den Branch
 * liest Minimap dafür wie das Skript der Skills (E295) auch aus einem Kopf mit Fehlern, und nur für diese eine Frage: Er
 * kommt in keinen Eintrag der Liste, sonst fiele dieser mit einem fremden Pull Request zusammen (`unread.ts`).
 */
import type { AbsolutePath } from '../../shared/brands'
import type { RecordIdentity } from '../../shared/damaged-record'
import type { PrDamage } from '../../shared/pull-requests'
import type { EnvironmentFiles } from '../ports/environment-files'
import { identityAt, identityIn } from './damaged-identity'
import type { Catalog, DamagedFile } from './files'

/** Der Branch, den der Text einer beschädigten Akte noch sicher nennt; im Zweifel `undefined`. */
export const branchIn = (text: string): string | undefined => identityIn(text).branch

/** Ob neben dieser Datei für den Branch keine zweite Akte entsteht: Sie nennt ihn, sicher oder zweifelhaft. */
const names = (found: RecordIdentity | undefined, branch: string): boolean =>
  found !== undefined && (found.branch === branch || found.doubtful.includes(branch))

/**
 * Ob die Kopie für diesen Branch zählt: nicht, wenn für ihre Akte eine heile mit ihm gilt, etwa die in der Arbeitskopie
 * des Branchs. Nennt die heile einen anderen, kann sie die ältere sein (native-pull-requests/33).
 */
function counts({ records }: Catalog, { item }: DamagedFile, branch: string): boolean {
  const valid = records.get(item.id)?.item
  return !valid || Boolean(valid.damage) || valid.branch !== branch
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
  const damaged = catalog.damaged.filter((one) => counts(catalog, one, branch))
  damaged.sort((a, b) => (rank(opened, a) < rank(opened, b) ? -1 : 1))
  for (const { item, root, path } of damaged) {
    if (!item.damage || !names(await identityAt(files, root, path), branch)) continue
    return { ...item.damage, ...(root !== opened && { folder: root }) }
  }
  return undefined
}
