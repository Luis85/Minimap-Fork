/** Die Quellen der Suche vom Handy (remote-control/246): was davon ein Projekt nicht verlässt. */
import { expect, it, vi } from 'vitest'
import { mentionPlaces } from '@src/main/ipc/routes/mention-places'
import { absolutePath } from '@src/shared/brands'

const root = absolutePath('/root')
type Parts = Parameters<typeof mentionPlaces>[0]

function places(kind: Parts['files']['kind']) {
  return mentionPlaces({ files: { kind } } as Parts, { list: () => [] })
}

it('kennt nur Dateien innerhalb des Projekts und fragt nach anderen Pfaden gar nicht', async () => {
  const kind = vi.fn<Parts['files']['kind']>(async (_root, entry) => (entry === 'src' ? 'folder' : 'file'))
  const { isFile } = places(kind)
  expect(await isFile(root, 'src/a.ts')).toBe(true)
  expect(await isFile(root, 'src')).toBe(false)
  kind.mockClear()
  for (const path of ['../a.ts', '/etc/passwd', 'src/../../a.ts', './src/a.ts', 'C:\\a.ts', ''])
    expect(await isFile(root, path), path).toBe(false)
  expect(kind).not.toHaveBeenCalled()
})
