import { flushPromises } from '@vue/test-utils'
import { it, vi } from 'vitest'
import { useViewOpenStore } from '@src/renderer/src/stores/view-open'
import { openFiles } from './leaving-files.testutil'
vi.mock('@src/renderer/src/preview/renderer', async () => (await import('./file-preview-worker.testutil')).rendererMock)
const path = 'c.txt'
it.each(Array.from({ length: 150 }, (_, i) => i))('%s', async (i) => {
  const world = await openFiles({ [path]: 'c' }, { workspace: true })
  await world.type('ALT')
  world.disk.hold(path)
  const { done } = await world.leave('Tab', path)
  await world.answer('save')
  const w = world.disk.waiting(path)
  world.disk.change('d.txt', 'd')
  let step = 'open'
  const work = (async () => {
    await useViewOpenStore().open({ kind: 'file', path: 'd.txt' })
    step = 'flush'
    await flushPromises()
    step = 'type ' + world.wrapper.findAll('textarea').length
    await world.wrapper.findAll('textarea').at(-1)!.setValue('D')
    world.disk.release(path)
    step += 'done'
    await done
    step = ''
  })()
  await Promise.race([work, new Promise((r) => setTimeout(r, 1500))])
  if (step) console.log('HANG', i, step, 'w', w, 'q', world.question(), 'saves', world.api.preview.save.mock.calls.length, world.tabs.tabs.list.length)
})
