import { describe, expect, it } from 'vitest'
import { boardName, findBoards } from '@src/main/ipc/plugins/canvas/library/scan'
import { absolutePath } from '@src/shared/brands'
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

  it('nennt das Board nach seinem Dateinamen ohne Endung', () => {
    expect(boardName('.minimap/whiteboards/Retro Q4.canvas')).toBe('Retro Q4')
    expect(boardName('plan.canvas')).toBe('plan')
  })
})
