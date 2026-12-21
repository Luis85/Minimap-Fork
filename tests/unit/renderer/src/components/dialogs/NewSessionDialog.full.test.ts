import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { mountDialog, startButton, ticketPreset, type Mounted } from './new-session-dialog-fakes'

// Bestätigung von `full` im Dialog „Neue Session“ bei jedem Start (cli-aufrufe/41, Q16).
const confirmation = (wrapper: Mounted) => wrapper.find('.full-confirmation')
const button = (wrapper: Mounted, text: string) =>
  confirmation(wrapper)
    .findAll('button')
    .find((item) => item.text() === text)!

async function withBypass() {
  const mounted = await mountDialog()
  await mounted.wrapper.findAll('#new-session-options select')[2]!.setValue('bypassPermissions')
  return mounted
}

describe('NewSessionDialog: Start mit „Alles erlauben“', () => {
  it('fragt an Ort und Stelle nach und startet erst mit „Bestätigen“', async () => {
    const { wrapper } = await withBypass()
    await startButton(wrapper).trigger('click')
    expect(wrapper.emitted('start')).toBeUndefined()
    const group = confirmation(wrapper)
    expect(group.attributes('aria-label')).toBe('Alles erlauben')
    expect(group.get('.state').text()).toBe('Bestätigung offen')
    expect(wrapper.find('button.start').exists()).toBe(false)
    expect(document.activeElement).toBe(button(wrapper, 'Bestätigen').element)
    await button(wrapper, 'Bestätigen').trigger('click')
    expect(wrapper.emitted('start')).toHaveLength(1)
    expect(wrapper.emitted('start')![0]![0]).toMatchObject({ permissionMode: 'bypassPermissions' })
    wrapper.unmount()
  })

  it('„Abbrechen“ startet nichts und bringt „Starten“ zurück; der nächste Start fragt wieder', async () => {
    const { wrapper } = await withBypass()
    await startButton(wrapper).trigger('click')
    await button(wrapper, 'Abbrechen').trigger('click')
    expect(wrapper.emitted('start')).toBeUndefined()
    expect(wrapper.emitted('cancel')).toBeUndefined()
    expect(confirmation(wrapper).exists()).toBe(false)
    await startButton(wrapper).trigger('click')
    expect(confirmation(wrapper).exists()).toBe(true)
    expect(wrapper.emitted('start')).toBeUndefined()
    wrapper.unmount()
  })

  it('Strg+Enter startet nicht an der Bestätigung vorbei', async () => {
    const { wrapper } = await withBypass()
    const dialog = wrapper.get('dialog')
    await dialog.trigger('keydown', { key: 'Enter', ctrlKey: true })
    expect(confirmation(wrapper).exists()).toBe(true)
    await dialog.trigger('keydown', { key: 'Enter', ctrlKey: true })
    expect(wrapper.emitted('start')).toBeUndefined()
    wrapper.unmount()
  })

  it('eine andere Berechtigung verwirft die offene Bestätigung', async () => {
    const { wrapper } = await withBypass()
    await startButton(wrapper).trigger('click')
    await wrapper.findAll('#new-session-options select')[2]!.setValue('plan')
    expect(confirmation(wrapper).exists()).toBe(false)
    await startButton(wrapper).trigger('click')
    expect(wrapper.emitted('start')![0]![0]).toMatchObject({ permissionMode: 'plan' })
    wrapper.unmount()
  })

  it('fragt auch mit eingeklappten Optionen eines Tickets', async () => {
    const { wrapper } = await mountDialog(ticketPreset, {
      newSession: {
        form: () => Promise.resolve({ choices: { folder: '', permissionMode: 'bypassPermissions' } })
      } as never
    })
    expect(wrapper.get('#new-session-options').isVisible()).toBe(false)
    await startButton(wrapper).trigger('click')
    expect(wrapper.emitted('start')).toBeUndefined()
    expect(confirmation(wrapper).exists()).toBe(true)
    wrapper.unmount()
  })

  it('Gemini mit „Automatisch“ fragt ebenso, unter dem Namen dieser Wahl', async () => {
    const { wrapper } = await mountDialog()
    await wrapper.get('select.session-provider').setValue('gemini')
    await flushPromises()
    await wrapper.findAll('#new-session-options select')[2]!.setValue('auto')
    await startButton(wrapper).trigger('click')
    expect(wrapper.emitted('start')).toBeUndefined()
    expect(confirmation(wrapper).attributes('aria-label')).toBe('Automatisch')
    await button(wrapper, 'Bestätigen').trigger('click')
    expect(wrapper.emitted('start')![0]![0]).toMatchObject({ providerId: 'gemini', mode: 'auto' })
    wrapper.unmount()
  })
})
