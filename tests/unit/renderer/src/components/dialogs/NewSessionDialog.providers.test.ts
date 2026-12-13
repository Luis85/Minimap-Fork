import { flushPromises } from '@vue/test-utils'
import { parse } from 'valibot'
import { expect, it } from 'vitest'
import { conversation, native } from '@src/shared/contract/native'
import { accountId } from '@src/shared/sessions/native-values'
import { type NativeCapabilities } from '@src/shared/sessions/native-provider'
import { mountDialog, startButton } from './new-session-dialog-fakes'

const ready = { state: 'ready', subscription: true, accountId: parse(accountId, 'user') } as const
function catalogue(model: string): { value: NativeCapabilities } {
  return {
    value: {
      version: '1',
      features: { stream: 'confirmed' },
      profiles: ['read-only'],
      models: [{ id: model, efforts: [], defaultEffort: null }]
    }
  }
}
async function setup() {
  const mounted = await mountDialog()
  const { api } = mounted
  api.answer(native.connection, () => ready)
  api.answer(native.capabilities, (id) => catalogue(id + '-model'))
  api.answer(native.folders, () => ({ value: [{ key: 'root', path: '/root', busy: false }] }))
  return mounted
}

it('prüft Claude Code nach externer Anmeldung erneut und bietet keine Minimap-Anmeldung an', async () => {
  const { wrapper, api } = await setup()
  api.answer(native.connection, (id) =>
    id === 'claude' ? { state: 'sign-in-required', subscription: false, reason: 'signed-out' } : ready
  )
  await wrapper.get('.session-kind').setValue('native')
  await flushPromises()
  const provider = wrapper.get<HTMLSelectElement>('.native-provider')
  expect(provider.element.value).toBe('codex')
  await provider.setValue('claude')
  await flushPromises()
  expect(wrapper.get('.agent-options [role=status]').text()).toContain('Melde dich in Claude Code')
  expect(wrapper.get('.claude-hint').text()).toContain('Abrechnung')
  expect(wrapper.find('.sign-in').exists()).toBe(false)
  expect(startButton(wrapper).attributes('disabled')).toBeDefined()
  api.answer(native.connection, () => ready)
  await wrapper.get('.agent-options .access button').trigger('click')
  await flushPromises()
  expect(api.native.connection).toHaveBeenLastCalledWith('claude')
  expect(api.native.signIn).not.toHaveBeenCalled()
  expect(wrapper.find('.sign-out').exists()).toBe(false)
  expect(wrapper.get('.agent-options').text()).toContain('claude-model')
  expect(startButton(wrapper).attributes('disabled')).toBeUndefined()
  wrapper.unmount()
})

it('verwirft einen verspäteten Codex-Katalog nach der Wahl von Claude Code', async () => {
  const { wrapper, api } = await setup()
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  api.answer(native.capabilities, async (id) => {
    if (id === 'codex') await gate
    return catalogue(id + '-model')
  })
  await wrapper.get('.session-kind').setValue('native')
  await flushPromises()
  expect(api.native.capabilities).toHaveBeenCalledWith('codex')
  await wrapper.get('.native-provider').setValue('claude')
  await flushPromises()
  release()
  await flushPromises()
  expect(wrapper.get('.agent-options').text()).toContain('claude-model')
  expect(wrapper.get('.agent-options').text()).not.toContain('codex-model')
  wrapper.unmount()
})

it('wählt bei jedem Anbieterwechsel wieder dessen erste Modellvorgabe', async () => {
  const { wrapper, api } = await setup()
  api.answer(native.capabilities, (id) => {
    const data = catalogue(id === 'claude' ? 'default' : 'codex-model')
    data.value.models.push({ id: 'sonnet', efforts: [], defaultEffort: null })
    return data
  })
  await wrapper.get('.session-kind').setValue('native')
  await flushPromises()
  const choose = wrapper.get('.native-provider')
  const model = () => wrapper.get<HTMLSelectElement>('.agent-options .field select')
  await model().setValue('sonnet')
  await choose.setValue('claude')
  await flushPromises()
  expect(model().element.value).toBe('default')
  await model().setValue('sonnet')
  await choose.setValue('codex')
  await flushPromises()
  expect(model().element.value).toBe('codex-model')
  wrapper.unmount()
})

it('öffnet bei unverändertem Ordner nach Anbieterwechsel eine neue Session mit dem richtigen Modell', async () => {
  const { wrapper, api } = await setup()
  const codex = 'b26ed63f-8ae6-4daa-9320-9e234eacb754'
  const claude = '0b2bcfa8-161a-4896-ae95-df56a14b722f'
  api.answer(native.open, (input) => {
    const providerId = typeof input === 'string' ? input : input.providerId
    const sessionId = providerId === 'claude' ? claude : codex
    return {
      value: parse(conversation, {
        snapshot: {
          sessionId,
          providerId,
          phase: 'free',
          accountId: 'user',
          threadId: sessionId,
          sequence: 0,
          lastRun: null
        },
        history: []
      })
    }
  })
  api.answer(native.start, () => ({ reason: 'rate-limited' }))
  await wrapper.get('.session-kind').setValue('native')
  await flushPromises()
  await wrapper.get('textarea').setValue('Prüfen')
  await startButton(wrapper).trigger('click')
  await flushPromises()
  expect(api.native.start).toHaveBeenCalledWith(expect.objectContaining({ sessionId: codex }))
  await wrapper.get('.native-provider').setValue('claude')
  await flushPromises()
  await startButton(wrapper).trigger('click')
  await flushPromises()
  expect(api.native.open).toHaveBeenLastCalledWith({ providerId: 'claude', folder: 'root' })
  expect(api.native.start).toHaveBeenLastCalledWith(
    expect.objectContaining({
      sessionId: claude,
      prompt: 'Prüfen',
      options: { model: 'claude-model', effort: null, profile: 'read-only' }
    })
  )
  expect(wrapper.get('.agent-options [role=alert]').text()).toContain('Nutzungslimit')
  wrapper.unmount()
})

it.each([
  ['missing', 'not-installed', 'Installiere die Claude Code CLI'],
  ['incompatible', 'unsupported', 'Agenten-Session'],
  ['unavailable', 'offline', 'im Terminal']
] as const)('erklärt den Zustand %s für Claude Code', async (state, reason, hint) => {
  const { wrapper, api } = await setup()
  api.answer(native.connection, () => ({ state, reason, subscription: false }))
  await wrapper.get('.session-kind').setValue('native')
  await wrapper.get('.native-provider').setValue('claude')
  await flushPromises()
  expect(wrapper.get('.agent-options [role=status]').text()).toContain(hint)
  expect(startButton(wrapper).attributes('disabled')).toBeDefined()
  wrapper.unmount()
})
