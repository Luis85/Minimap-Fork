/** Eine frühere Antwort gilt dem damaligen Text auf seiner damaligen Grundlage, auch nach zwei Tabwechseln. */
import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { openFiles, UNSAVED } from './leaving-files.testutil'

vi.mock('@src/renderer/src/preview/renderer', async () => (await import('./file-preview-worker.testutil')).rendererMock)

it.each(['Andere Tabs', 'Fenster'] as const)(
  'nach Cmd+S im zurückgeholten Tab ist derselbe Text wieder ungespeichert (%s)',
  async (exit) => {
    const world = await openFiles({ 'a.txt': 'a', 'b.txt': 'b', 'c.txt': 'c' })
    await world.front('a.txt')
    await world.type('EINS')
    await world.front('b.txt')
    await world.type('ZWEI')
    await world.front('c.txt')
    world.disk.hold('b.txt')
    const { done } = await world.leave(exit, 'a.txt', 'c.txt')
    expect(world.question()).toEqual(UNSAVED)
    await world.answer('save')
    expect(world.disk.text('a.txt')).toBe('EINS')
    expect(world.disk.waiting('b.txt')).toBe(1)

    await world.front('a.txt')
    await world.type('ZWISCHENSTAND')
    await world.pressSave()
    await world.type('EINS')
    world.disk.release('b.txt')
    await flushPromises()
    expect(await done).toBe(false)
    expect(world.question()).toBeUndefined()
    expect(world.shownText()).toBe('EINS')
    expect(world.disk.text('a.txt')).toBe('ZWISCHENSTAND')
    expect(world.editing.hasUnsaved([world.tabs.paneOfFile('a.txt')!])).toBe(true)
  }
)
