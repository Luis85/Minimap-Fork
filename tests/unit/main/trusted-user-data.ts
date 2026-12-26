/**
 * App-Daten, in denen den Erweiterungen eines Ordners `userData/extensions` schon vertraut wird (erweiterungen/97), mit
 * den Hashes, die auch der Lader rechnet: für Tests, denen es nicht um die Vertrauensfrage geht.
 */
import { readdir } from 'node:fs/promises'
import { childEntry, ROOT_ENTRY, type AbsolutePath } from '@src/shared/brands'
import { USER_DATA } from '@src/shared/extension-api/trust'
import { jsonExtensions } from '@src/main/adapters/app-data/extension-profile'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { createExtensionTrust } from '@src/main/ipc/plugins/extension-trust'
import type { AppFile } from '@src/main/ports/app-data'
import { fakeAppData, memoryAppData } from '@tests/fakes/app-data'

/** Der Inhalt von `extension-trust.json`, der jeder Erweiterung in `userFolder` vertraut, wie sie jetzt daliegt. */
export async function userTrust(userFolder: AbsolutePath): Promise<Partial<Record<AppFile, unknown>>> {
  const trust = createExtensionTrust({
    files: environmentFiles,
    data: jsonExtensions(fakeAppData(), { error: () => {} })
  })
  const hashes: Record<string, string> = {}
  for (const id of await readdir(userFolder)) {
    const entry = childEntry(ROOT_ENTRY, id)
    const content = entry && (await trust.contentOf(userFolder, entry))
    if (content) hashes[id] = content.hash
  }
  return { 'extension-trust.json': { [USER_DATA]: hashes } }
}

/** Dieselben App-Daten im Speicher. */
export const trustedUserData = async (userFolder: AbsolutePath) => memoryAppData(await userTrust(userFolder))
