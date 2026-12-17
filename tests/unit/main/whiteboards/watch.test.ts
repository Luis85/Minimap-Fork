import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { WebContents } from 'electron'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { createWindowScopes } from '@src/main/page/window-scope'
import { createWhiteboardWatch } from '@src/main/whiteboards/watch'
import { absolutePath, entryPath, type AbsolutePath } from '@src/shared/brands'

const scopes = createWindowScopes(vi.fn())
const { show } = createWhiteboardWatch({ files: environmentFiles, scopeOf: scopes.scopeOf, log: { error: vi.fn() } })

let root: AbsolutePath
let pages: WebContents[]
beforeEach(async () => {
  root = absolutePath(await realpath(await mkdtemp(join(tmpdir(), 'minimap-whiteboard-watch-'))))
  pages = []
})
afterEach(async () => {
  for (const contents of pages) scopes.endScopeOf(contents)
  await rm(root, { recursive: true, force: true })
})

function page(): { contents: WebContents; send: ReturnType<typeof vi.fn> } {
  const send = vi.fn()
  const contents = { isDestroyed: () => false, send } as unknown as WebContents
  pages.push(contents)
  return { contents, send }
}

describe('createWhiteboardWatch: das offene Board eines Fensters (whiteboard-canvas/01)', () => {
  it('meldet Stand und Änderungen mit Bereich und Pfad', async () => {
    await writeFile(join(root, 'a.canvas'), 'eins')
    const { contents, send } = page()
    show(root, 'personal', entryPath('a.canvas'), contents)
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    expect(send).toHaveBeenCalledWith('whiteboards.update', {
      scope: 'personal',
      path: 'a.canvas',
      state: { kind: 'text', text: 'eins', hash: expect.any(String) }
    })
    await writeFile(join(root, 'a.canvas'), 'zwei, länger')
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2))
    expect(send.mock.calls[1]?.[1]).toMatchObject({ state: { kind: 'text', text: 'zwei, länger' } })
  })

  it('beendet den Wächter ohne Pfad und folgt nie einer Datei ohne .canvas', async () => {
    await writeFile(join(root, 'a.canvas'), 'eins')
    await writeFile(join(root, 'a.md'), 'eins')
    const { contents, send } = page()
    show(root, 'project', entryPath('a.canvas'), contents)
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    show(root, 'project', undefined, contents)
    show(root, 'project', entryPath('a.md'), contents)
    await writeFile(join(root, 'a.canvas'), 'zwei, länger')
    await new Promise((done) => setTimeout(done, 700))
    expect(send).toHaveBeenCalledTimes(1)
  })
})
