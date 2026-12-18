/**
 * Die Kopfzeile `X-Minimap-Folder` vor dem Dateisystem (mcp-server/04, 05, Spec Q18): fehlt sie oder ist sie leer,
 * `folder-missing`; steht darin eine Variable, die der Client nicht erweitert hat (`${PWD}` unter Windows ohne PWD),
 * `folder-unexpanded`. Alles andere ist ein Ordner, den `openEnvironmentOf` prüft.
 */
import { describe, expect, it } from 'vitest'
import { folderHeaderRefusal } from '@src/main/adapters/mcp-http/open-folder'

describe('Kopfzeile des Ordners', () => {
  it('fehlt oder leer: folder-missing', () => {
    expect(folderHeaderRefusal(undefined)).toBe('folder-missing')
    expect(folderHeaderRefusal('')).toBe('folder-missing')
  })

  it.each(['${PWD}', '${MINIMAP_FOLDER}', '${PWD:-}', '${PWD:-C:\\code}', '${_X1}'])(
    '%s wörtlich: folder-unexpanded',
    (header) => expect(folderHeaderRefusal(header)).toBe('folder-unexpanded')
  )

  it.each(['/home/lea/projekt', 'C:\\code\\projekt', '$PWD', '${pwd}', '${PWD}/sub', 'x${PWD}', '${1X}'])(
    '%s ist ein Ordner, den das Dateisystem prüft',
    (header) => expect(folderHeaderRefusal(header)).toBeUndefined()
  )
})
