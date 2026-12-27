/** Der gefaltete Diff einer sehr langen neuen Datei (geteilte-domaene/11): Der Rest steht als Zahl da und klappt auf Klick auf. */
import { expect, it } from 'vitest'
import DiffBody from '@src/renderer/src/components/ui/DiffBody.vue'
import { lineDiff } from '@src/shared/util/line-diff'
import { mountWithApp } from '@tests/unit/mount'

it('nennt die geänderten Zeilen darunter und zeigt sie auf Klick als hinzugefügt', async () => {
  const view = lineDiff('', Array.from({ length: 1_010 }, (_, at) => `z${at + 1}`).join('\n'))
  const words = { binary: '', empty: '', truncated: '' }
  const props = { label: 'Änderung', view, truncated: false, failure: undefined, words, fold: true }
  const { wrapper } = mountWithApp(DiffBody, { props })
  expect(wrapper.findAll('tr.added')).toHaveLength(1_000)
  const rest = wrapper.get('tr.gap button')
  expect(rest.text()).toBe('10 geänderte Zeilen')
  await rest.trigger('click')
  expect(wrapper.findAll('tr.added')).toHaveLength(1_010)
  expect(wrapper.findAll('tr.added').at(-1)?.text()).toBe('1010＋hinzugefügtz1010')
  wrapper.unmount()
})
