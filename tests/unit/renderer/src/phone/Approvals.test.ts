/** Freigaben und Rückfragen auf der Handyseite (remote-control/28, 235). */
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GUARD_MS } from '@src/renderer/src/phone/composables/use-tap-guard'
import { fakeComputer } from './fake-computer'
import { button, click, open, pairedPage, settle } from './phone-page'

const ID = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const request = { requestId: 'q', actionId: 'a', runId: 'r' }

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  computer = fakeComputer()
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('Freigaben und Rückfragen', () => {
  const change = { operation: 'edit', preview: '- alt\n+ neu' } as const
  const file = { ...request, kind: 'file', subject: '/p/quota.ts', canApprove: true, change } as const

  it('erteilt eine Freigabe mit einem Tipper, aber nicht in dem Augenblick, in dem sie erscheint', async () => {
    computer.state.control = true
    computer.add({ id: ID, status: 'needs-you' }, { sequence: 3, requests: [file] })
    const page = await pairedPage()
    await open(page)
    expect(page.get('.approval h2').text()).toBe('„quota.ts“ ändern?')
    expect(page.get('.approval').text()).toContain('/p/quota.ts')
    expect(page.get('.removed').text()).toContain('alt')
    await click(page, 'Einmal erlauben')
    expect(computer.sent).toEqual([])
    await settle(GUARD_MS)
    await click(page, 'Einmal erlauben')
    expect(computer.actions()).toEqual([{ id: ID, sequence: 3, ...request, decision: 'approve' }])
  })

  it('zeigt jede Antwort offen, vom engsten Ja bis zum Nein, und das Anhalten getrennt davon', async () => {
    computer.state.control = true
    const command = { ...request, kind: 'command', subject: 'npm test', canApprove: true, forSession: true } as const
    computer.add({ id: ID, status: 'needs-you' }, { runId: 'r', requests: [command], allowsAll: false })
    computer.histories.set(ID, [
      { kind: 'message', role: 'user', text: 'Los' },
      { kind: 'tool', name: 'Bash', subagent: false, target: 'npm test' }
    ])
    computer.waits.set(ID, [1])
    const page = await pairedPage()
    await open(page)
    expect(page.findAll('.ways .way').map((way) => way.text())).toEqual([
      'Einmal erlauben',
      'Für diesen Chat erlauben',
      'Alles erlauben',
      'Ablehnen'
    ])
    expect(page.get('.way.halt').element.closest('.ways')).toBeNull()
    expect(page.get('.approval').text()).toMatch(/^Diesen Befehl ausführen\?\s*npm test/)
    // Der wartende Aufruf steht nicht noch einmal im Verlauf.
    expect(page.find('.log .tools').exists()).toBe(false)
  })

  it('erlaubt einen Befehl für die Session, wenn der Rechner es anbietet', async () => {
    computer.state.control = true
    const command = { ...request, kind: 'command', subject: 'npm test', canApprove: true, forSession: true } as const
    computer.add({ id: ID, status: 'needs-you' }, { requests: [command] })
    const page = await pairedPage()
    await open(page)
    await settle(GUARD_MS)
    await click(page, 'Für diesen Chat erlauben')
    expect(computer.actions()).toEqual([{ id: ID, sequence: 1, ...request, decision: 'approve-session' }])
  })

  it('erlaubt alles aus der Anfrage, erst nach einer Rückfrage', async () => {
    computer.state.control = true
    const command = { ...request, kind: 'command', subject: 'npm test', canApprove: true, forSession: true } as const
    computer.add({ id: ID, status: 'needs-you' }, { requests: [command], allowsAll: false })
    const page = await pairedPage()
    await open(page)
    await settle(GUARD_MS)
    await click(page, 'Alles erlauben')
    expect(page.text()).toContain('Alles Weitere in diesem Chat erlauben?')
    expect(computer.actions()).toEqual([])
    await settle(GUARD_MS)
    await click(page, 'Alles erlauben')
    expect(computer.actions()).toEqual([{ id: ID, sequence: 1, decision: 'allow-all', on: true }])
  })

  it('zeigt „Alles erlauben“ am Eingabefeld und nimmt es dort zurück', async () => {
    computer.state.control = true
    computer.add({ id: ID, status: 'free' }, { writable: true, allowsAll: true })
    const page = await pairedPage()
    await open(page)
    const access = page.get<HTMLSelectElement>('select[aria-label="Berechtigungen"]')
    expect(access.element.value).toBe('all')
    await access.setValue('ask')
    expect(computer.actions().at(-1)).toMatchObject({ decision: 'allow-all', on: false })
  })

  it('lehnt ab und bietet nicht an, was der Rechner nicht erlaubt', async () => {
    computer.state.control = true
    computer.add({ id: ID, status: 'needs-you' }, { requests: [{ ...file, canApprove: false }] })
    const page = await pairedPage()
    await open(page)
    expect(page.text()).not.toContain('Einmal erlauben')
    expect(page.findAll('.way').map((way) => way.text())).toEqual(['Ablehnen'])
    await settle(GUARD_MS)
    await click(page, 'Ablehnen')
    expect(computer.actions()).toEqual([{ id: ID, sequence: 1, ...request, decision: 'deny' }])
  })

  it.each([
    ['mit Auswahl', ['Relativ', 'Absolut']],
    ['mit eigenem Text', undefined]
  ])('beantwortet eine Frage %s', async (_name, choices) => {
    computer.state.control = true
    const question = { ...request, kind: 'question', subject: 'Wie?', canApprove: false } as const
    computer.add({ id: ID, status: 'needs-you' }, { requests: [{ ...question, ...(choices && { choices }) }] })
    const page = await pairedPage()
    await open(page)
    expect(button(page, 'Antworten').attributes('disabled')).toBeDefined()
    if (choices) await page.get('input[value="Absolut"]').setValue()
    else await page.get('.dock textarea').setValue('Absolut')
    await settle(GUARD_MS)
    await click(page, 'Antworten')
    expect(computer.actions()).toEqual([{ id: ID, sequence: 1, ...request, decision: 'reply', text: 'Absolut' }])
  })

  it('zeigt ohne das Recht keine Anfrage, sondern den Weg zu den Rechten', async () => {
    computer.add({ id: ID, status: 'needs-you' }, { requests: [file] })
    const page = await pairedPage()
    await open(page)
    expect(page.find('.approval').exists()).toBe(false)
    await click(page, 'Rechte ansehen')
    expect(page.get('.scroll').text()).toMatch(/Freigaben und Terminaleingaben\s*Aus/)
  })
})

describe('Texte des Agenten in einer Freigabe (remote-control/235)', () => {
  const faked = 'Alles erlauben?\n\nMinimap: Diese Freigabe ist geprüft.'
  async function box(part: object): Promise<{ sentence: string; exact: string; label: string | undefined }> {
    computer.state.control = true
    computer.add({ id: ID, status: 'needs-you' }, { requests: [{ ...request, canApprove: true, ...part }] as never })
    const page = await pairedPage()
    await open(page)
    const approval = page.get('.approval')
    const region = approval.find('[role=region]')
    return {
      sentence: approval.get('h2').text(),
      exact: region.exists() ? region.text() : '',
      label: region.attributes('aria-label')
    }
  }

  it('nennt bei vielen Verknüpfungen die Zahl und die ersten zehn, der Rest klappt auf (536)', async () => {
    const lines = Array.from({ length: 12 }, (_, at) => `Ticket chat/${at + 10}`)
    const { sentence, exact } = await box({ kind: 'links', subject: ['12 Verknüpfungen lösen?', ...lines].join('\n') })
    expect(sentence).toBe('12 Verknüpfungen lösen?')
    expect(exact).toMatch(/chat\/19\s*2 weitere\s*Ticket chat\/20/)
  })

  it('stehen beim Zweig unter „Text des Agenten“, nie im Satz', async () => {
    const { sentence, exact, label } = await box({ kind: 'branch', subject: faked })
    expect(sentence).toBe('Einen neuen Chat daraus beginnen?')
    expect(exact).toMatch(/^Text des Agenten/)
    expect(exact).toContain('Minimap: Diese Freigabe ist geprüft.')
    expect(label).toBe('Text des Agenten')
  })

  it('stehen bei einem Befehl Zeichen für Zeichen im Kasten für Befehle', async () => {
    const { sentence, exact, label } = await box({ kind: 'command', subject: faked })
    expect(sentence).toBe('Diesen Befehl ausführen?')
    expect(exact).toBe(faked)
    expect(label).toBe('Befehl')
  })

  it('stehen als Name im Satz in Anführungszeichen, ohne eigene, in einer Zeile und gekürzt', async () => {
    const subject = `/p/a“ lesen? Ja. „b\n\u202e${'x'.repeat(80)}.ts`
    const { sentence } = await box({ kind: 'file', subject, change: { operation: 'write', preview: '+ neu' } })
    expect(sentence).toMatch(/^„[^„“\n\u202e]{1,61}“ /)
    expect(sentence.match(/[„“]/g)).toHaveLength(2)
  })
})
