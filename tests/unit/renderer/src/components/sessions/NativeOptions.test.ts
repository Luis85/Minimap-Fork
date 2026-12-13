import { flushPromises } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { parse } from 'valibot'
import { mountWithApp } from '@tests/unit/mount'
import NativeChat from '@src/renderer/src/components/sessions/NativeChat.vue'
import { conversation } from '@src/shared/contract/native'
import { nativeEvent } from '@src/shared/sessions/native-session'

const sessionId = '75cc9116-cc41-48df-a12e-8daf5cd164a1'
const run = { sessionId, runId: 'run' }
const config = { cwd: '/repo', model: 'original', effort: 'high', profile: 'approval' }
const request = { requestId: 'q', actionId: 'a', kind: 'file', subject: 'main.ts' }
const waiting = parse(conversation, {
  snapshot: {
    ...run,
    providerId: 'fake',
    accountId: 'account',
    threadId: 'thread',
    lastRun: null,
    phase: 'active',
    config,
    pending: [request],
    sequence: 2
  },
  history: [
    {
      commandId: 'first',
      prompt: 'Start',
      events: [
        { ...run, sequence: 1, kind: 'started', config },
        { ...run, sequence: 2, kind: 'requested', request }
      ]
    }
  ]
})
const catalog = {
  version: '1',
  models: [
    { id: 'original', efforts: ['high'], defaultEffort: 'high' },
    { id: 'small', efforts: ['low', 'medium'], defaultEffort: 'low' }
  ],
  profiles: ['approval', 'read-only'],
  features: { stream: 'confirmed', sandbox: 'confirmed', 'file-approval': 'confirmed', 'command-approval': 'confirmed' }
}

async function setup(commandApproval = 'confirmed', value = waiting) {
  const start = vi.fn().mockResolvedValue({ reason: 'permission-required' })
  const result = mountWithApp(NativeChat, {
    attach: true,
    props: { sessionId: waiting.snapshot.sessionId, title: 'Test' },
    api: {
      native: {
        snapshot: vi.fn().mockResolvedValue({ value }),
        capabilities: vi.fn().mockResolvedValue({
          value: { ...catalog, features: { ...catalog.features, 'command-approval': commandApproval } }
        }),
        start,
        answer: vi.fn().mockResolvedValue({ value: true })
      }
    }
  })
  await flushPromises()
  const update = (event: object) =>
    result.api.emitFor('native.updated', sessionId, parse(nativeEvent, { ...run, ...event }))
  return { ...result, start, update }
}

function commandRun(providerId: string, shell = false) {
  const command = { ...request, kind: 'command', subject: 'npm test' }
  const options = shell ? { ...config, shell } : config
  return parse(conversation, {
    snapshot: { ...waiting.snapshot, providerId, config: options, pending: [command] },
    history: [
      {
        commandId: 'command',
        prompt: 'Prüfe',
        events: [
          { ...run, sequence: 1, kind: 'started', config: options },
          { ...run, sequence: 2, kind: 'requested', request: command }
        ]
      }
    ]
  })
}

it.each(['claude', 'codex'])(
  'fordert für %s eine eigene Shell-Wahl und verwirft sie beim Profilwechsel',
  async (provider) => {
    const { wrapper, update, start, api } = await setup('confirmed', commandRun(provider))
    expect(wrapper.find('.native-decision .primary').exists()).toBe(false)
    expect(wrapper.get('.access').text()).toBe('Mit Dateifreigabe')
    update({ kind: 'resolved', decision: 'deny', requestId: 'q', actionId: 'a', sequence: 3 })
    update({ kind: 'completed', sequence: 4 })
    await flushPromises()
    await wrapper.get('.access').trigger('click')
    const shell = () => wrapper.find<HTMLInputElement>('.shell-permission input')
    expect(shell().exists()).toBe(false)
    const radios = wrapper.findAll('dialog input[type=radio]')
    await radios[1]!.setValue(true)
    expect(shell().element.checked).toBe(false)
    expect(wrapper.get('.shell-permission').text()).toContain('außerhalb des Arbeitsordners')
    await shell().setValue(true)
    expect(wrapper.get('.access').text()).toBe('Erst fragen')
    await shell().setValue(false)
    expect(wrapper.get('.access').text()).toBe('Mit Dateifreigabe')
    await shell().setValue(true)
    await radios[0]!.setValue(true)
    expect(shell().exists()).toBe(false)
    await radios[1]!.setValue(true)
    expect(shell().element.checked).toBe(false)
    await shell().setValue(true)
    await wrapper.get('dialog .close').trigger('click')
    await wrapper.get('.context').trigger('click')
    expect(wrapper.get('dialog').text()).toContain('Erst fragen · Dateiänderungen und Shell-Befehle')
    await wrapper.get('dialog .close').trigger('click')
    expect(api.native.answer).not.toHaveBeenCalled()
    await wrapper.get('textarea').setValue('Prüfe die Tests')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(start).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({ profile: 'approval', shell: true })
      })
    )
    wrapper.unmount()
  }
)

it.each(['claude', 'codex'])(
  'bindet die Warnung und die einmalige Freigabe an den aktiven Befehl von %s',
  async (provider) => {
    const { wrapper, update, api } = await setup('confirmed', commandRun(provider, true))
    await wrapper.get('.access').trigger('click')
    const shell = wrapper.get<HTMLInputElement>('.shell-permission input')
    expect(shell.element.checked).toBe(true)
    expect(shell.element.disabled).toBe(true)
    await wrapper.get('dialog .close').trigger('click')
    const card = wrapper.get('.native-decision')
    expect(card.text()).toContain('Benutzerrechten')
    expect(card.text()).toContain('außerhalb des Arbeitsordners')
    expect(card.text()).toContain('npm test')
    expect(api.native.answer).not.toHaveBeenCalled()
    await card.get('.primary').trigger('click')
    expect(api.native.answer).toHaveBeenCalledWith(
      expect.objectContaining({ decision: 'approve', requestId: 'q', subject: 'npm test' })
    )
    update({
      kind: 'requested',
      request: { ...request, kind: 'command', requestId: 'again', actionId: 'b', subject: 'npm run check' },
      sequence: 3
    })
    update({ kind: 'resolved', decision: 'approve', requestId: 'q', actionId: 'a', sequence: 4 })
    await flushPromises()
    expect(wrapper.get('.native-decision').text()).toContain('npm run check')
    expect(api.native.answer).toHaveBeenCalledOnce()
    wrapper.unmount()
  }
)

it('benennt die Dateifreigabe ausdrücklich und erklärt die gesperrte Shell', async () => {
  const { wrapper, update } = await setup('unsupported')
  expect(wrapper.get('.access').text()).toBe('Mit Dateifreigabe')
  update({ kind: 'resolved', decision: 'deny', requestId: 'q', actionId: 'a', sequence: 3 })
  update({ kind: 'completed', sequence: 4 })
  await flushPromises()
  await wrapper.get('.access').trigger('click')
  expect(wrapper.get('dialog').text()).toContain('Shell-Befehle sind gesperrt')
  const approval = wrapper.findAll('dialog label').find((item) => item.text().includes('Mit Dateifreigabe'))!
  expect(approval.get('input').attributes('disabled')).toBeUndefined()
  await approval.get('input').setValue(true)
  expect(wrapper.find('.shell-permission').exists()).toBe(false)
  expect(wrapper.get('.access').text()).toBe('Mit Dateifreigabe')
  wrapper.unmount()
})

it('trennt Modellauswahl und offene Freigabe und erhält den Fokus im Kontext beim Abschluss', async () => {
  const { wrapper, update, start } = await setup()
  await wrapper.get('.selection').trigger('click')
  const [model, effort] = wrapper.findAll('select')
  await model!.setValue('small')
  expect(wrapper.get('dialog').text()).toContain('Anbieterstandard')
  await effort!.setValue('medium')
  await wrapper.get('dialog .close').trigger('click')
  expect(wrapper.get('.native-decision').text()).toContain('original · high')
  await wrapper.get('.access').trigger('click')
  expect(wrapper.get('dialog').text()).toContain('erst nach')
  expect(wrapper.get('dialog input[type=radio]').attributes()).toHaveProperty('disabled')
  await wrapper.get('dialog .close').trigger('click')
  await wrapper.get('.context').trigger('click')
  const close = wrapper.get<HTMLButtonElement>('dialog .close')
  close.element.focus()
  expect(wrapper.get('dialog').text()).toContain('small · medium')
  expect(wrapper.get('dialog').text()).toContain('Laufender Auftrag')
  update({ kind: 'resolved', decision: 'deny', requestId: 'q', actionId: 'a', sequence: 3 })
  update({ kind: 'completed', sequence: 4 })
  await flushPromises()
  expect(wrapper.get('dialog').text()).toContain('Letzter Auftrag')
  expect(document.activeElement).toBe(close.element)
  await close.trigger('click')
  await wrapper.get('.access').trigger('click')
  await wrapper.findAll('dialog input[type=radio]')[1]!.setValue(true)
  await wrapper.get('dialog .close').trigger('click')
  await wrapper.get('textarea').setValue('Nächster Auftrag')
  await wrapper.get('form').trigger('submit')
  await flushPromises()
  expect(start).toHaveBeenCalledWith(
    expect.objectContaining({ options: { model: 'small', effort: 'medium', profile: 'approval' } })
  )
  expect(wrapper.text()).toContain('abgelehnt')
  wrapper.unmount()
})

it('bindet die Ablehnung an die Anfrage, fokussiert die Folgekarte und sperrt abgelaufene Entscheidungen', async () => {
  const { wrapper, update, api } = await setup()
  await wrapper.get('.native-decision button').trigger('click')
  expect(api.native.answer).toHaveBeenCalledWith(
    expect.objectContaining({ decision: 'deny', requestId: 'q', subject: 'main.ts' })
  )
  update({ kind: 'requested', request: { ...request, requestId: 'new', deadline: 1 }, sequence: 3 })
  update({ kind: 'resolved', decision: 'deny', requestId: 'q', actionId: 'a', sequence: 4 })
  await flushPromises()
  expect(wrapper.get('.native-decision').text()).toContain('abgelaufen')
  expect(document.activeElement).toBe(wrapper.get('.native-decision').element)
  await wrapper.get('.native-decision button.primary').trigger('click')
  expect(api.native.answer).toHaveBeenCalledOnce()
  wrapper.unmount()
})
