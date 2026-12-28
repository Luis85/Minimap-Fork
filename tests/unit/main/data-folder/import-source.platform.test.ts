// Minimaps Datenordner in der Quelle eines Imports (workflow-board/84): Sperre und Lesen zusammen, gegen echte Ordner.
import { credentialFilesDefault } from '@src/shared/credential-files'
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { nodeMarkdownSource } from '@src/main/adapters/node-files/markdown-source'
import { realPlaces } from '@src/main/adapters/node-files/real-places'
import { pathPlatform } from '@src/main/adapters/platform'
import { createDataFolder } from '@src/main/data-folder'
import { RECIPIENT } from '@src/main/ports/data-folder'

let base: string
beforeAll(async () => {
  base = await realpath(await mkdtemp(join(tmpdir(), 'minimap-import-source-')))
})
afterAll(() => rm(base, { recursive: true, force: true }))

it.each(['NFC', 'NFD'])('ein Import liest ihn nicht, auch mit Umlaut im Namen (%s)', async (form) => {
  const source = join(base, form)
  const folder = join(source, 'tief', 'Büro'.normalize(form))
  await mkdir(folder, { recursive: true })
  await writeFile(join(source, 'a.md'), 'A')
  await writeFile(join(folder, 'geheim.md'), 'G')
  const rule = createDataFolder({
    ...{ places: realPlaces, platform: pathPlatform, personalFiles: [], credentialFiles: credentialFilesDefault },
    ...{ folder, sandboxes: join(folder, 'Sandboxes') }
  })
  const closed = await rule.closedUnder(source, RECIPIENT)
  const limits = { maxFiles: 10, maxFileBytes: 100, maxTotalBytes: 1000 }
  expect(await nodeMarkdownSource.readMarkdown(source, limits, closed)).toEqual({
    files: [{ path: 'a.md', text: 'A' }],
    skipped: []
  })
})
