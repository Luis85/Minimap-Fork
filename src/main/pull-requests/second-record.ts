/**
 * Neben einer beschädigten Akte entsteht für denselben Branch keine zweite (native-pull-requests/29, E298). Den Branch
 * liest Minimap dafür wie das Skript der Skills (E295) auch aus einem Kopf mit Fehlern, und nur für diese eine Frage: Er
 * kommt in keinen Eintrag der Liste, sonst fiele dieser mit einem fremden Pull Request zusammen (`unread.ts`).
 * Zwei nicht auflösbare Fassungen sperren zusätzlich jeden Branch, den sie nennen (M2-90).
 */
import type { AbsolutePath } from '../../shared/brands'
import type { PrDamage } from '../../shared/pull-requests'
import type { EnvironmentFiles } from '../ports/environment-files'
import { identityIn } from './damaged-identity'
import { identityOf, type Catalog, type DamagedFile } from './files'

/** Der Branch, den der Text einer beschädigten Akte noch sicher nennt; im Zweifel `undefined`. */
export const branchIn = (text: string): string | undefined => identityIn(text).branch

/**
 * Ob die Kopie für diesen Branch zählt: nicht, wenn für ihre Akte eine heile mit ihm gilt, etwa die in der Arbeitskopie
 * des Branchs. Nennt die heile einen anderen, kann sie die ältere sein (native-pull-requests/33).
 */
function counts({ records }: Catalog, { item }: DamagedFile, branch: string): boolean {
  const valid = records.get(item.id)?.item
  return !valid || Boolean(valid.damage) || valid.branch !== branch
}

type Files = Pick<EnvironmentFiles, 'readBytes' | 'dataFolder' | 'guarded'>

/** Die Branches, die diese Datei nennt, sicher oder zweifelhaft: Neben ihr entsteht für sie keine zweite Akte. */
async function branchesOf(files: Files, catalog: Catalog, damaged: DamagedFile): Promise<string[]> {
  const found = await identityOf(files, catalog, damaged.root, damaged.path)
  const names = found ? [...(found.branch === undefined ? [] : [found.branch]), ...found.doubtful] : []
  return names.filter((branch) => counts(catalog, damaged, branch))
}

/** Alle diese Branches, damit niemand sie zur Auswahl anbietet. */
export async function lockedBranches(files: Files, catalog: Catalog): Promise<string[]> {
  const names = await Promise.all(catalog.damaged.map((one) => branchesOf(files, catalog, one)))
  return [...new Set([...names.flat(), ...catalog.copyConflicts.keys()])].sort()
}

export interface PlannedRecord {
  id: string
  branch: string | null | undefined
  readable: boolean
}

/** Nur wenn bisher keine Kopie lesbar ist, stehen die Branches noch nicht in der Auswahl des Katalogs. */
async function otherBranches(files: Files, catalog: Catalog, id: string) {
  const others = catalog.damaged.filter((one) => one.item.id === id)
  const names = await Promise.all(others.map(({ root, path }) => identityOf(files, catalog, root, path)))
  return names.flatMap((identity) => identity?.branch ?? [])
}

/**
 * Die neue Arbeitskopie liegt am persönlichen Branch. Sobald eine Kopie derselben ID ihn nennt, wäre
 * sie damit am richtigen Ort. Wie in `leading` ist sie nur bei genau einem genannten Branch maßgeblich.
 * Eine unlesbare führende Kopie sperrt die bisher lesbare ebenso.
 */
export async function checkoutConflict(
  files: Files,
  catalog: Catalog,
  branch: string,
  planned: readonly PlannedRecord[]
) {
  for (const next of planned) {
    const present = catalog.branchesById.get(next.id)
    if (!present && next.branch !== branch) continue
    const names = new Set(present ?? (await otherBranches(files, catalog, next.id)))
    if (next.branch) names.add(next.branch)
    if (names.has(branch) && (names.size > 1 || (present && !next.readable))) return true
  }
  return false
}

/** Der Kopienkonflikt, der für den Branch eine zusätzliche Akte verhindert (M2-90). */
export function copiesFor(catalog: Catalog, branch: string): PrDamage | undefined {
  return catalog.copyConflicts.get(branch)
}

/** Erst der geöffnete Ordner, dann nach dem Pfad: So nennt der Hinweis immer dieselbe Datei. */
const rank = (opened: AbsolutePath, { root, path }: DamagedFile): string =>
  [root === opened ? 0 : 1, root, path].join('\n')

/** Die beschädigte Akte, die für diesen Branch eine neue verhindert, mit Datei und Grund. */
export async function damagedFor(files: Files, catalog: Catalog, branch: string): Promise<PrDamage | undefined> {
  const { opened } = catalog
  const damaged = [...catalog.damaged].sort((a, b) => (rank(opened, a) < rank(opened, b) ? -1 : 1))
  for (const one of damaged) {
    const { item, root } = one
    if (!item.damage || !(await branchesOf(files, catalog, one)).includes(branch)) continue
    return { ...item.damage, ...(root !== opened && { folder: root }) }
  }
  return undefined
}
