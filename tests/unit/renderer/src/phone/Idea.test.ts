// Der Reiter „Idee“ gegen einen nachgestellten Rechner (remote-control/20).
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RemoteOffer, RemoteRow } from '@src/shared/remote'
import { fakeComputer } from './fake-computer'
import { button, click, narrow, open, openPage, openTab, pairedPage, settle } from './phone-page'

const A = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const model = { id: 'opus', efforts: ['low', 'high'], defaultEffort: 'high' }
const offer: RemoteOffer = {
  worktree: true,
  providers: [
    { id: 'codex', state: 'ready', models: [{ ...model, id: 'gpt' }], profiles: ['read-only'] },
    { id: 'claude', state: 'ready', models: [model], profiles: ['read-only', 'ask-first'] }
  ]
}
const begun: RemoteRow = {
  id: 'neu',
  title: 'Export als CSV',
  project: 'minimap',
  provider: 'claude',
  status: 'running',
  kind: 'native',
  idea: {}
}

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  narrow()
  computer = fakeComputer()
  computer.state.start = true
  computer.projects.push({ id: A, name: 'minimap' })
  computer.offers.set(A, offer)
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})

/** Wie beim ersten Öffnen: Die Seite wählt den Reiter selbst. */
function start(): Promise<VueWrapper> {
  localStorage.setItem('minimap-profil', 'zugang')
  history.replaceState(null, '')
  return openPage()
}
async function describeIdea(page: VueWrapper, text = ' Export als CSV '): Promise<void> {
  await page.get('textarea').setValue(text)
  await page.get('form').trigger('submit')
  await settle()
}

describe('Startseite', () => {
  it('zeigt Ideen mit Frage und Status als Wort, die übrigen Sessions im eigenen Reiter', async () => {
    computer.add({ id: 'a', title: 'Suche', status: 'free', idea: {} })
    computer.add({ id: 'b', title: 'Export', status: 'needs-you', idea: { question: 'Welches Format?' } })
    computer.add({ id: 'c', title: 'Tests reparieren', status: 'needs-you' })
    const page = await start()
    expect(page.get('h1').text()).toBe('Was soll entstehen?')
    const [first, second, ...rest] = page.findAll('.row-button').map((row) => row.text())
    expect(first).toMatch(/^Export.*Welches Format\?.*braucht dich.*minimap/)
    expect(second).toMatch(/^Suche.*minimap/)
    expect(rest).toEqual([])
    expect(page.findAll('nav.tabs button').map((tab) => tab.text())).toEqual([
      'Idee1 braucht dich',
      'Sessions1 braucht dich',
      'Gerät'
    ])
    await openTab(page, 'Sessions')
    expect(page.findAll('.row-button').map((row) => row.text())).toEqual([expect.stringContaining('Tests reparieren')])
  })

  it('öffnet eine Idee als Gespräch und führt zurück zur Liste', async () => {
    computer.add({ id: 'a', title: 'Suche', idea: {} }, { writable: true })
    const page = await start()
    await open(page)
    expect(page.get('.view h1').text()).toBe('Suche')
    await click(page, 'Zurück')
    expect(page.get('h1').text()).toBe('Was soll entstehen?')
  })
})

describe('Neue Idee', () => {
  it('schickt Text, Projekt und Modell und öffnet das Gespräch', async () => {
    computer.starts.push({ row: begun })
    const page = await start()
    expect(page.get('select[aria-label="Projekt"]').text()).toContain('minimap')
    expect(page.find('select[aria-label="Arbeitsordner"]').exists()).toBe(false)
    // Codex darf hier nur lesen und steht deshalb nicht zur Wahl.
    expect(page.text()).not.toContain('gpt')
    computer.add(begun)
    await describeIdea(page)
    expect(computer.sent.at(-1)?.body).toMatchObject({
      folder: 'idea',
      project: A,
      prompt: 'Export als CSV',
      provider: 'claude',
      model: 'opus',
      profile: 'ask-first'
    })
    expect(page.get('.view h1').text()).toBe('Export als CSV')
    await click(page, 'Zurück')
    expect(page.get('textarea').element.value).toBe('')
  })

  it('behält den Text, wenn das Anlegen scheitert, und nennt den Grund', async () => {
    computer.starts.push({ reason: 'worktree' })
    const page = await start()
    await describeIdea(page, 'Export als CSV')
    expect(page.get('[role="alert"]').text()).toBe('Worktree konnte nicht vorbereitet werden.')
    expect(page.get('textarea').element.value).toBe('Export als CSV')
  })

  it('zeigt ohne das Recht den Weg zu den Rechten', async () => {
    computer.state.start = false
    const page = await start()
    expect(page.find('textarea').exists()).toBe(false)
    await click(page, 'Rechte ansehen')
    expect(page.text()).toContain('Rechte dieses Geräts')
  })

  it('sagt, wenn hier kein Anbieter schreiben darf', async () => {
    computer.offers.set(A, { ...offer, providers: [offer.providers[0]!] })
    const page = await start()
    expect(page.text()).toContain('Kein Anbieter darf hier schreiben')
    await page.get('textarea').setValue('Export')
    expect(button(page, 'Besprechen').attributes('disabled')).toBeDefined()
  })
})

it('steht auf breitem Bildschirm neben der Liste; „Neue Idee“ führt vom Gespräch zurück dorthin', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
  computer.add({ id: 'a', title: 'Suche', idea: {} })
  const page = await pairedPage()
  await openTab(page, 'Idee')
  expect(page.find('.master textarea').exists()).toBe(false)
  expect(page.find('.view textarea').exists()).toBe(true)
  await open(page)
  expect(page.get('.view h1').text()).toBe('Suche')
  await click(page, 'Neue Idee')
  expect(button(page, 'Besprechen').exists()).toBe(true)
})
