/* Ein eigener Prozess je Test. Im Produkt kommt der einzige Schreiber aus dem Zusammenbau. */
import { createNativeSessions } from '@src/main/sessions/native-sessions'
import { createSessionOwnership } from '@src/main/providers'

type Parts = Parameters<typeof createNativeSessions>
export function testNativeSessions(
  store: Parts[0],
  primary: Parts[1],
  folders: Parts[2],
  files?: Parts[3],
  allows?: Parts[4],
  ownership = createSessionOwnership(),
  others?: Parts[6],
  extras?: Parts[7]
) {
  return createNativeSessions(store, primary, folders, files, allows, ownership, others, extras)
}
