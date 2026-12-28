// Die gemeinsame Liste mit anderem Inhalt als dem Backlog (remote-control/317).
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import ListBar from '@src/renderer/src/phone/components/ui/ListBar.vue'
import TreeList from '@src/renderer/src/phone/components/ui/TreeList.vue'
import { toggled, treeRows, type TreeFolds, type TreeItem } from '@src/renderer/src/phone/tree-list'

enableAutoUnmount(afterEach)

interface Fruit extends TreeItem {
  name: string
}
const deep = Array.from({ length: 6 }, (_, at): Fruit => ({
  id: String(at),
  name: `Ebene ${at + 1}`,
  ...(at > 0 && { under: String(at - 1) })
}))

function list(items: Fruit[]) {
  const folds = ref<TreeFolds>({ shut: [] })
  const nameOf = (item: TreeItem) => (item as Fruit).name
  const page = mount(
    defineComponent(
      () => () =>
        h(
          TreeList,
          {
            rows: treeRows(items, 'activity', folds.value),
            nameOf,
            onFold: (id: string) => (folds.value = toggled(folds.value, id))
          },
          {
            row: ({ item, shut, below }: { item: TreeItem; shut: boolean; below: TreeItem[] }) =>
              nameOf(item) + (shut ? ` (${below.length})` : ''),
            menu: ({ item }: { item: TreeItem }) => h('button', { class: 'menu' }, `Mehr zu ${nameOf(item)}`)
          }
        )
    )
  )
  return { page, texts: () => page.findAll('li > div').map((row) => row.text()) }
}

it('klappt zu und auf und zeigt, was es übergeben bekommt', async () => {
  const { page, texts } = list([
    { id: 'obst', name: 'Obst' },
    { id: 'apfel', name: 'Apfel', under: 'obst' },
    { id: 'brot', name: 'Brot' }
  ])
  expect(texts()).toEqual(['Obst', 'Apfel', 'Brot'])
  expect(page.findAll('.menu')).toHaveLength(3)
  const [fold, ...others] = page.findAll('[data-slot=fold]')
  expect(others).toEqual([])
  expect([fold!.attributes('aria-label'), fold!.attributes('aria-expanded')]).toEqual(['Unter Obst', 'true'])
  await fold!.trigger('click')
  expect(texts()).toEqual(['Obst (1)', 'Brot'])
  expect(fold!.attributes('aria-expanded')).toBe('false')
  await fold!.trigger('click')
  expect(texts()).toHaveLength(3)
})

it('rückt ab der fünften Ebene nicht weiter ein und nennt die Ebene', () => {
  const rows = list(deep).page.findAll('li')
  const inset = rows.map((row) => Number.parseInt(row.element.style.paddingLeft))
  expect(inset.slice(1, 4).every((left, at) => left > inset[at]!)).toBe(true)
  expect(new Set(inset.slice(3)).size).toBe(1)
  expect(rows.map((row) => row.attributes('aria-level'))).toEqual(['1', '2', '3', '4', '5', '6'])
})

it('nimmt ohne einen Baum keinen Platz für den Pfeil', () => {
  const { page } = list([{ id: 'a', name: 'A' }])
  expect(page.find('[data-slot=fold]').exists()).toBe(false)
  expect(page.get('li').element.children).toHaveLength(2)
})

it('nennt im Knopf die Sortierung mit ganzem Namen und den Schalter nur, wenn etwas wartet, beide mit Zeichen', async () => {
  const sorts = [
    { value: 'reif', name: 'Nach Reife' },
    { value: 'name', name: 'Nach Namen' }
  ]
  const page = mount(ListBar, { props: { sorts, waiting: 2, sort: 'reif', on: false } })
  expect(page.get('select').element.parentElement?.textContent).toMatch(/^Nach Reife/)
  expect(page.find('[role=group] > span > svg').exists()).toBe(true)
  expect(page.find('button svg').exists()).toBe(true)
  expect(page.findAll('option').map((option) => option.text())).toEqual(['Nach Reife', 'Nach Namen'])
  await page.get('select').setValue('name')
  expect(page.emitted('update:sort')).toEqual([['name']])
  await page.get('button').trigger('click')
  expect(page.emitted('update:on')).toEqual([[true]])
  await page.setProps({ waiting: 0 })
  expect(page.find('button').exists()).toBe(false)
})
