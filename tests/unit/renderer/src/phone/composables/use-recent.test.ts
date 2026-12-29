/** Das zuletzt Gelesene der Handyseite: je Art und Kennung getrennt, mit Obergrenze, und mit dem Zugang vergessen (374). */
import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { provideRecent, useRecent } from '@src/renderer/src/phone/composables/use-recent'

/** Öffnet und schließt Ansichten unter einer Seite. */
function page() {
  let recent!: ReturnType<typeof provideRecent>
  const opened = new Map<string, ReturnType<typeof useRecent<object>>>()
  const View = defineComponent({
    props: { of: { type: Array<string>, required: true } },
    setup(props) {
      opened.set(props.of.join('/'), useRecent<object>(...(props.of as [string])))
      return () => undefined
    }
  })
  const app = mount(
    defineComponent({
      props: { views: { type: Array<string[]>, default: () => [] } },
      setup(props) {
        recent = provideRecent()
        return () => props.views.map((of) => h(View, { of, key: of.join('/') }))
      }
    })
  )
  return {
    recent,
    async show(...of: string[]) {
      await app.setProps({ views: [] })
      await app.setProps({ views: [of] })
      return opened.get(of.join('/'))!
    }
  }
}

it('zeigt beim Wiederkommen das Letzte und gilt erst mit der neuen Antwort als frisch', async () => {
  const { show } = page()
  const first = await show('page', 'a')
  expect([first.value.value, first.fresh.value]).toEqual([undefined, false])
  first.take({ stand: 1 })
  const again = await show('page', 'a')
  expect([again.value.value, again.fresh.value]).toEqual([{ stand: 1 }, false])
  again.take({ stand: 2 })
  expect([again.value.value, again.fresh.value]).toEqual([{ stand: 2 }, true])
})

it('trennt nach Art und Kennung und behält nichts, was nur jetzt gilt', async () => {
  const { show } = page()
  ;(await show('page', 'a')).take({ stand: 1 })
  expect((await show('inbox', 'a')).value.value).toBeUndefined()
  ;(await show('page', 'a')).take({ stand: 2 }, false)
  expect((await show('page', 'a')).value.value).toBeUndefined()
})

it('behält nur das zuletzt Angesehene', async () => {
  const { show } = page()
  for (let at = 0; at < 13; at++) (await show('page', String(at))).take({ at })
  expect((await show('page', '0')).value.value).toBeUndefined()
  expect((await show('page', '12')).value.value).toEqual({ at: 12 })
})

it('vergisst alles mit dem Zugang, auch eine Antwort, die danach noch kommt', async () => {
  const { recent, show } = page()
  const late = await show('page', 'a')
  late.take({ stand: 1 })
  recent.forget()
  late.take({ stand: 2 })
  expect((await show('page', 'a')).value.value).toBeUndefined()
})

it('zeigt nicht noch einmal, was es nicht mehr gibt', async () => {
  const { show } = page()
  const first = await show('page', 'a')
  first.take({ stand: 1 })
  first.forget()
  expect((await show('page', 'a')).value.value).toBeUndefined()
})
