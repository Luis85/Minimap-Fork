/** Titel, Beschreibung, Tickets und Features eines Pull Requests bearbeiten. */
import { expect, it, vi } from 'vitest'
import PrDescription from '@src/renderer/src/components/pull-requests/PrDescription.vue'
import { usePullRequestsStore } from '@src/renderer/src/stores/pull-requests'
import { newRecord } from '@src/main/pull-requests/records'
import { mountWithApp } from '@tests/unit/mount'

const ticket = '.scratch/kosten/issues/01-a.md'
const pr = newRecord('csv', {
  ...{ title: 'CSV', description: 'Text', base: 'main', branch: 'feature/csv', contextId: 'a' },
  tickets: [ticket]
})
const { features: _features, ...old } = pr

async function editor(item: typeof pr) {
  const { wrapper } = mountWithApp(PrDescription, { props: { pr: item } })
  const change = vi.spyOn(usePullRequestsStore(), 'change').mockResolvedValue(true)
  await wrapper.get('button').trigger('click')
  return {
    features: wrapper.findAll('textarea').at(-1)!,
    save: async () => {
      await wrapper.get('form').trigger('submit')
      return change.mock.calls[0]?.[0]
    }
  }
}

it('zeigt die Bereiche der Tickets und legt sie nur fest, wenn jemand sie ändert (remote-control/324)', async () => {
  const { features, save } = await editor(old)
  expect((features.element as HTMLTextAreaElement).value).toBe('kosten')
  expect(await save()).toEqual({ kind: 'edit', id: 'csv', title: 'CSV', description: 'Text', tickets: [ticket] })
})

it.each([
  [' git \nkosten\ngit', ['git', 'kosten']],
  ['', []]
])('schickt geänderte Features mit unveränderter Beschreibung: %j', async (text, features) => {
  const form = await editor(pr)
  await form.features.setValue(text)
  expect(await form.save()).toMatchObject({ description: 'Text', tickets: [ticket], features })
})
