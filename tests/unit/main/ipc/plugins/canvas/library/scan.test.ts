import { describe, expect, it } from 'vitest'
import { findBoards } from '@src/main/ipc/plugins/canvas/library/scan'
import { absolutePath, entryPath } from '@src/shared/brands'
import { memoryFiles } from '@tests/fakes/memory-files'

const root = absolutePath('/projekt')

describe('Boards eines Bereichs finden', () => {
  it('findet Canvas-Dateien an ihrem Ort und unter .minimap', async () => {
    const files = memoryFiles({
      'docs/plan.canvas': '{}',
      'docs/plan.md': '# Plan',
      '.minimap/whiteboards/retro.canvas': '{}',
      '.minimap/whiteboards/index.json': '{}',
      'Gross.CANVAS': '{}'
    })

    expect(await findBoards(files, root)).toEqual({
      paths: ['.minimap/whiteboards/retro.canvas', 'Gross.CANVAS', 'docs/plan.canvas'],
      truncated: false
    })
  })

  it('lässt node_modules und verborgene Ordner außer .minimap aus', async () => {
    const files = memoryFiles({
      'node_modules/paket/a.canvas': '{}',
      '.git/b.canvas': '{}',
      '.obsidian/c.canvas': '{}',
      'board.canvas': '{}'
    })

    expect((await findBoards(files, root)).paths).toEqual(['board.canvas'])
  })

  it('liefert ohne Wurzel keine Boards', async () => {
    expect(await findBoards(memoryFiles({}), root)).toEqual({ paths: [], truncated: false })
  })

  it.each(['.skizzen', '.privat/boards', 'node_modules/x', 'docs/.entwurf'])(
    'durchsucht den Speicherort „%s“, aber nicht, was daneben verborgen liegt',
    async (location) => {
      const files = memoryFiles({
        [`${location}/neu.canvas`]: '{}',
        [`${location}/tiefer/alt.canvas`]: '{}',
        '.privat/daneben.canvas': '{}',
        '.git/b.canvas': '{}',
        'node_modules/paket/a.canvas': '{}',
        'plan.canvas': '{}'
      })
      expect((await findBoards(files, root, entryPath(location))).paths).toEqual(
        [`${location}/neu.canvas`, `${location}/tiefer/alt.canvas`, 'plan.canvas'].sort()
      )
    }
  )

  it('nennt jedes Board einmal, auch wenn der Speicherort anders geschrieben ist', async () => {
    const files = memoryFiles({ 'Docs/Skizzen/a.canvas': '{}', '.minimap/whiteboards/b.canvas': '{}' })
    for (const location of ['docs/skizzen', 'Docs', '.Minimap/Whiteboards'])
      expect((await findBoards(files, root, entryPath(location))).paths).toEqual([
        '.minimap/whiteboards/b.canvas',
        'Docs/Skizzen/a.canvas'
      ])
  })
})
