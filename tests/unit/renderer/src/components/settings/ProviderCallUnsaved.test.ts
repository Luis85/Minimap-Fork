/**
 * Gescheitertes Zurücksetzen steht als Wort an seiner Stelle, und die Vorschau zeigt immer das gewählte Profil
 * (cli-aufrufe/50): je Zeile, je Profil, alle Profile, je Anbieter und beim Programm, ob der Hauptprozess `unsaved`
 * meldet oder die Verbindung abbricht.
 */
import { flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { mountWithApp } from '@tests/unit/mount'
import { contract } from '@src/shared/contract'
import type { PathOverrides } from '@src/shared/cli-calls/types'
import ProviderCallSection from '@src/renderer/src/components/settings/ProviderCallSection.vue'
import { fakeCallsMain } from './provider-call.testutil'

const UNSAVED = 'Nicht gespeichert'
const changed: Record<string, PathOverrides> = {
  'claude.chat': { profiles: { workspace: { 'permission-mode': { value: 'auto' } } } }
}

let mounted: { unmount(): void } | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

async function section(initial: Record<string, PathOverrides> = changed) {
  const world = fakeCallsMain(initial)
  const result = mountWithApp(ProviderCallSection, { api: world.api })
  mounted = result.wrapper
  await flushPromises()
  return { ...result, paths: world.paths }
}

const failures = [
  ['unsaved', () => ({ reason: 'unsaved' as const })],
  [
    'eine Ausnahme',
    () => {
      throw new Error('weg')
    }
  ]
] as const

describe.each(failures)('Zurücksetzen scheitert mit: %s', (_name, answer) => {
  it.each([
    [
      'einer Zeile',
      '[data-profile="workspace"] [data-entry="permission-mode"]:not([data-shell]) .call-profile-control > button:last-child',
      '[data-profile="workspace"] [data-entry="permission-mode"]:not([data-shell])'
    ],
    ['eines Profils', '[data-profile="workspace"] [data-action=reset-profile]', '[data-profile="workspace"] > summary'],
    ['aller Profile', '[data-action=reset-profiles]', '[data-setting=call-profiles]'],
    ['eines Anbieters', '.call-reset-all', '.call-head']
  ])('%s: „Nicht gespeichert“ steht dort, danach geht es wieder', async (_what, button, place) => {
    const { wrapper, api } = await section()
    const word = () => wrapper.get(place).find('.state.error')
    expect(word().exists()).toBe(false)
    api.answer(contract.cliCalls.resetOverride, answer)
    await wrapper.get(button).trigger('click')
    await flushPromises()
    expect(word().text()).toBe(UNSAVED)
    expect(word().attributes('role')).toBe('status')
    // Der Wert bleibt geändert; nichts täuscht ein Zurücksetzen vor.
    expect(wrapper.get('[data-profile="workspace"]').attributes('data-state')).toBe('changed')
    api.answer(contract.cliCalls.resetOverride, () => ({ saved: true }))
    await wrapper.get(button).trigger('click')
    await flushPromises()
    expect(word().exists()).toBe(false)
  })
})

it('das Wort am Anbieter bleibt nicht beim nächsten Anbieter stehen', async () => {
  const { wrapper, api } = await section()
  api.answer(contract.cliCalls.resetOverride, () => ({ reason: 'unsaved' }))
  await wrapper.get('.call-reset-all').trigger('click')
  await flushPromises()
  expect(wrapper.get('.call-head').text()).toContain(UNSAVED)
  await wrapper.get('button[data-provider=codex]').trigger('click')
  await flushPromises()
  expect(wrapper.get('.call-head').text()).not.toContain(UNSAVED)
})

it('bricht die Verbindung beim Wählen eines Programms ab, steht „Nicht gespeichert“ beim Programm', async () => {
  const { wrapper, api } = await section({})
  api.answer(contract.cliCalls.program, () => {
    throw new Error('weg')
  })
  await wrapper.get('[data-setting=call-program] button').trigger('click')
  await flushPromises()
  expect(wrapper.get('[data-setting=call-program] .state.error').text()).toBe(UNSAVED)
})

it('eine späte Antwort für das vorige Profil ersetzt die Vorschau nicht', async () => {
  const { wrapper, api } = await section({})
  const reply = api.cliCalls.preview.getMockImplementation()!
  const held: (() => void)[] = []
  api.cliCalls.preview.mockImplementation(async (input) => {
    if (input.profile === 'workspace') await new Promise<void>((resolve) => held.push(resolve))
    return reply(input)
  })
  const select = wrapper.get<HTMLSelectElement>('select[name=call-profile]')
  await select.setValue('workspace')
  await select.setValue('full')
  await flushPromises()
  expect(wrapper.get('.call-line').text()).toContain('--permission-mode bypassPermissions')
  held.forEach((release) => release())
  await flushPromises()
  expect(wrapper.get('.call-line').text()).toContain('--permission-mode bypassPermissions')
})
