/** Aufbewahrung der Berichte und Seiten (remote-control/256): Auswahl, Rückfrage mit Anzahl und Abbruch. */
import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import PageRetentionSetting from '@src/renderer/src/components/interactions/PageRetentionSetting.vue'
import { interactionAccess } from '@src/shared/contract/interaction-access'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'

enableAutoUnmount(afterEach)

function mountSetting(count = 0, saves = true) {
  const api = createFakeApi()
  const asked: object[] = []
  api.answer(interactionAccess.keep, (input) => {
    asked.push(input)
    if (count > (input.confirmed ?? 0)) return { reason: 'confirm' as const, count }
    return saves ? { value: input.retention } : { reason: 'unsaved' as const }
  })
  const { wrapper } = mountWithApp(PageRetentionSetting, { api, attach: true })
  const select = () => wrapper.get<HTMLSelectElement>('select[name="interactions-retention"]')
  const press = async (text: string) => {
    await wrapper
      .findAll('button')
      .find((button) => button.text() === text)!
      .trigger('click')
    await flushPromises()
  }
  const choose = async (value: string) => {
    await select().setValue(value)
    await flushPromises()
  }
  return { wrapper, select, press, choose, asked }
}

describe('Berichte und Seiten aufbewahren', () => {
  it('bietet vier Fristen, voreingestellt so lange wie die Session', () => {
    const { select } = mountSetting()
    expect(
      select()
        .findAll('option')
        .map((one) => one.text())
    ).toEqual(['30 Tage', '90 Tage', '1 Jahr', 'Solange es die Session gibt, offene auch danach'])
    expect(select().element.value).toBe('session')
  })

  it('fragt vor dem Löschen mit der Anzahl, der Fokus steht auf „Abbrechen“', async () => {
    const { wrapper, press, choose, asked } = mountSetting(3)
    await choose('30-days')
    expect(wrapper.text()).toContain('3 Seiten sind älter und werden jetzt gelöscht.')
    expect(document.activeElement?.textContent).toBe('Abbrechen')
    await press('3 Seiten löschen')
    expect(asked).toEqual([{ retention: '30-days' }, { retention: '30-days', confirmed: 3 }])
    expect(wrapper.findAll('button')).toHaveLength(0)
  })

  it('stellt mit „Abbrechen“ die alte Frist wieder ein', async () => {
    const { wrapper, select, press, choose, asked } = mountSetting(1)
    await choose('30-days')
    expect(wrapper.text()).toContain('Eine Seite ist älter und wird jetzt gelöscht.')
    await press('Abbrechen')
    expect(select().element.value).toBe('session')
    expect(asked).toHaveLength(1)
  })

  it('sagt, wenn die Wahl nicht gespeichert ist', async () => {
    const { wrapper, select, choose } = mountSetting(0, false)
    await choose('90-days')
    expect(wrapper.get('[role="status"]').text()).toBe('Nicht gespeichert')
    expect(select().element.value).toBe('session')
  })
})
