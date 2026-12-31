/**
 * Die Handyseite kann selbst keine 51 Verweise wählen. Der nachgebildete Rechner nennt die Anzahl nach seinen Ergänzungen
 * (native-agent-sessions/127).
 */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { setLanguage } from '@src/renderer/src/composables/use-i18n'
import { remotePaths } from '@src/shared/remote'
import { fakeComputer } from './fake-computer'
import { click, open, pairedPage, settle } from './phone-page'

const ID = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const file = { kind: 'file', id: 'Plan.md' } as const
const prompt = 'Prüfe den Plan'
const limit = 'Dieser Auftrag enthält 51 Verweise, zulässig sind höchstens 50.'

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  computer = fakeComputer()
  computer.state.start = true
  computer.finds.set('', {
    sessions: [],
    tickets: [],
    more: [],
    files: [{ ...file, parts: [{ text: file.id, match: false }] }]
  })
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  setLanguage('de')
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})

async function submit(page: VueWrapper): Promise<void> {
  await page.get('form').trigger('submit')
  await settle()
}

async function sendWithFile(page: VueWrapper): Promise<void> {
  await page.get('textarea').trigger('focusin')
  await click(page, 'Hinzufügen')
  await click(page, 'Aus Minimap')
  await page.get('dialog .hit').trigger('click')
  await click(page, 'Schließen')
  await page.get('textarea').setValue(prompt)
  await submit(page)
  expect(computer.sent.at(-1)?.body).toMatchObject({ prompt, mentions: [file] })
}

function expectDraft(page: VueWrapper): void {
  expect(page.get('textarea').element.value).toBe(prompt)
  expect(page.get('.mentions li .truncate').text()).toBe(file.id)
}

it('zeigt die Gesamtzahl im Chat und verwirft den Hinweis beim nächsten Versuch ohne Zahlenangabe', async () => {
  computer.add({ id: ID }, { writable: true, images: true })
  computer.state.refuse = 'unsuited'
  const page = await pairedPage()
  await open(page)
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    const response = await computer.fetch(path, init)
    return path === remotePaths.prompt
      ? Response.json({ reason: 'unsuited', referenceCount: 51 }, { status: 409 })
      : response
  })
  await sendWithFile(page)
  expect(page.get('[role=alert]').text()).toBe(limit)
  expectDraft(page)
  setLanguage('en')
  await settle()
  expect(page.get('[role=alert]').text()).toBe('This request has 51 references and the limit is 50.')
  setLanguage('de')
  await settle()
  expectDraft(page)

  vi.stubGlobal('fetch', computer.fetch)
  await click(page, 'Plan.md entfernen')
  expect(computer.sent.filter(({ path }) => path === remotePaths.prompt)).toHaveLength(1)
  await submit(page)
  expect(page.get('[role=alert]').text()).toBe('Das nimmt die Session gerade nicht an.')
  expect(computer.sent.at(-1)?.body).not.toHaveProperty('mentions')
})

it.each([
  [{ referenceCount: 51 }, limit],
  [{}, 'Session konnte nicht gestartet werden.']
] as const)('nennt beim abgelehnten Start den Grund und den verbliebenen Worktree (%j)', async (details, why) => {
  computer.projects.push({ id: ID, name: 'minimap' })
  computer.offers.set(ID, {
    worktree: true,
    providers: [
      {
        id: 'claude',
        state: 'ready',
        profiles: ['ask-first'],
        models: [{ id: 'opus', efforts: [], defaultEffort: null }]
      }
    ]
  })
  computer.starts.push({ reason: 'failed', worktree: 'plan', ...details })
  const page = await pairedPage()
  await sendWithFile(page)
  expect(page.get('[role=alert]').text()).toBe(`${why} Angelegt und noch da: plan`)
  expectDraft(page)
})

it('nennt bei der pausierten Nachricht die Zahl und gibt Text und Auswahl beim Zurücknehmen zurück', async () => {
  const messages = [{ id: 'm', text: prompt, mentions: [{ ...file, title: file.id }] }]
  computer.add(
    { id: ID },
    {
      writable: true,
      images: true,
      waiting: { messages, paused: true, why: 'failed', referenceCount: 51 }
    }
  )
  const page = await pairedPage()
  await open(page)
  expect(page.get('.paused [role=status]').text()).toBe(limit)
  await click(page, 'Zurücknehmen')
  expect(computer.actions()).toMatchObject([{ decision: 'withdraw', message: 'm' }])
  expectDraft(page)
})
