/**
 * Fragen der Agenten im Chat am Handy (remote-control/431): lesen, wählen, mit eigenen Worten antworten oder ablehnen. Wer
 * das Gerät wechselt, verliert keinen angefangenen Text und sieht, welche Antwort gilt.
 */
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GUARD_MS } from '@src/renderer/src/phone/composables/use-tap-guard'
import { remotePaths } from '@src/shared/remote'
import type { RemoteAnswer, RemoteQuestion } from '@src/shared/remote/question'
import { fakeComputer } from './fake-computer'
import { button, click, narrow, open, pairedPage, settle, stubResize } from './phone-page'

const CHAT = '5b0c7c1e-0a44-4a5e-9f0c-0d6a5a3f1b11'
const choice: RemoteQuestion = {
  id: 'q1',
  version: 1,
  title: 'Testlauf',
  text: 'Wer testet zuerst?',
  state: 'open',
  blocking: true,
  askedAt: 0,
  kind: 'choice',
  options: [
    { id: 'pilot', label: 'Pilotgruppe', description: 'Zehn Personen' },
    { id: 'all', label: 'Alle' }
  ],
  recommendedId: 'pilot'
}
const plan: RemoteQuestion = {
  ...{ id: 'q2', version: 1, title: 'Plan prüfen', state: 'open', blocking: true, askedAt: 0, kind: 'review' },
  outline: [
    { text: 'Datenbank', depth: 0 },
    { text: 'Zuerst sichern', depth: 1 }
  ]
}

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  narrow()
  stubResize()
  computer = fakeComputer()
  computer.state.control = true
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
  history.replaceState(null, '', '/')
})

async function chat(...questions: RemoteQuestion[]): Promise<VueWrapper> {
  computer.add({ id: CHAT, title: 'Export', status: 'needs-you' }, { questions: structuredClone(questions) })
  computer.histories.set(CHAT, [{ kind: 'message', role: 'assistant', text: 'Ich brauche dich.' }])
  const page = await pairedPage()
  await open(page)
  await settle(GUARD_MS)
  return page
}
const card = (page: VueWrapper, id = 'q1') => page.get(`[data-question="${id}"]`)
const orders = (): RemoteAnswer[] =>
  computer.sent.filter(({ path }) => path === remotePaths.answer).map(({ body }) => body as RemoteAnswer)
/** Der Stand der Frage am Rechner ändert sich, etwa weil dort jemand antwortet. */
async function atComputer(change: Partial<RemoteQuestion>): Promise<void> {
  Object.assign(computer.views.get(CHAT)!.questions![0]!, change)
  computer.changed()
  await settle(1_000)
}

describe('eine Auswahl', () => {
  it('schickt die gewählte Antwort mit der gezeigten Fassung und zeigt dann, was gilt', async () => {
    const page = await chat(choice)
    expect(card(page).text()).toContain('Wer testet zuerst?')
    expect(card(page).text()).toContain('Zehn Personen')
    expect(button(page, 'Antworten').attributes('disabled')).toBeDefined()
    await card(page).get('input[value="all"]').setValue()
    await click(page, 'Antworten')
    expect(orders()).toMatchObject([
      { session: CHAT, question: 'q1', answer: { version: 1, action: 'option', optionId: 'all' } }
    ])
    expect(card(page).text()).toContain('Beantwortet')
    expect(card(page).get('.settled').text()).toBe('Alle')
    await click(page, 'Schließen')
    expect(page.find('[data-question]').exists()).toBe(false)
  })

  it('nimmt eigene Worte an und lässt sich ablehnen', async () => {
    const page = await chat(choice, { ...choice, id: 'q3' })
    await card(page).findAll('input').at(-1)!.setValue()
    await card(page).get('textarea').setValue('Erst das Team')
    await card(page).findAll('button').at(-1)!.trigger('click')
    await settle()
    expect(orders()[0]).toMatchObject({ question: 'q1', answer: { action: 'own', text: 'Erst das Team' } })
    expect(card(page).get('.settled').text()).toBe('Erst das Team')
    expect(card(page).find('.unsent').exists()).toBe(false)
    await settle(GUARD_MS)
    await card(page, 'q3').findAll('button').at(0)!.trigger('click')
    await settle()
    expect(orders()[1]).toMatchObject({ question: 'q3', answer: { action: 'decline' } })
    expect(card(page, 'q3').text()).toContain('Abgelehnt')
  })
})

it('eine andere Art steht mit ihrem Inhalt da und nennt, dass sie am Rechner vollständig ist', async () => {
  const page = await chat(plan)
  for (const words of ['Plan prüfen', 'Datenbank', 'Zuerst sichern', 'Vollständig am Rechner ansehen'])
    expect(card(page, 'q2').text()).toContain(words)
  await card(page, 'q2').get('textarea').setValue('Passt so')
  await click(page, 'Antworten')
  expect(orders()[0]).toMatchObject({ answer: { action: 'own', text: 'Passt so' } })
})

it('ohne das Recht für Freigaben ist sie zu lesen, nicht zu beantworten', async () => {
  computer.state.control = false
  const page = await chat(choice)
  expect(card(page).text()).toContain('Wer testet zuerst?')
  expect(card(page).text()).toContain('Antworten darf dieses Gerät nicht.')
  // Was zur Wahl steht, gehört zur Frage; nur wählen lässt es sich nicht.
  expect(card(page).text()).toContain('Pilotgruppe')
  expect(card(page).findAll('input')).toHaveLength(2)
  expect(card(page).findAll('input:not(:disabled), textarea, button')).toHaveLength(0)
})

it.each([
  ['budget', 'Tagesplanung'],
  ['access', 'Berechtigungen'],
  ['unbekannt', 'Frage']
])('ohne Titel steht der Name der Art da: %s', async (kind, name) => {
  const page = await chat({ ...plan, kind, title: '' })
  expect(card(page, 'q2').get('.subject').text()).toBe(name)
  expect(card(page, 'q2').text()).toContain('Am Rechner ansehen und beantworten')
})

describe('Was einer Frage galt, trifft keine andere', () => {
  it('ein zweiter Tipper auf „Ablehnen“ lehnt die nächste Frage nicht ab, auch nicht nach dem Nachladen', async () => {
    const page = await chat(choice, { ...choice, id: 'q3' })
    const decline = (id: string) => card(page, id).findAll('button').at(0)!
    await decline('q1').trigger('click')
    await settle()
    expect(card(page, 'q3').findAll('button').at(0)!.attributes('disabled')).toBeDefined()
    await decline('q3').trigger('click')
    expect(orders()).toHaveLength(1)
    await settle(GUARD_MS)
    await decline('q3').trigger('click')
    await settle()
    expect(orders()).toMatchObject([{ question: 'q1' }, { question: 'q3' }])
  })

  it('ändert der Agent die Frage beim Schreiben, geht der Text erst nach einem Ja an die neue', async () => {
    const page = await chat(plan)
    await card(page, 'q2').get('textarea').setValue('Passt so')
    await atComputer({ version: 2, title: 'Neuer Plan' })
    await settle(GUARD_MS)
    expect(card(page, 'q2').get('[role=alert]').text()).toBe('Die Frage wurde geändert.')
    expect(card(page, 'q2').get('textarea').element.value).toBe('Passt so')
    expect(button(page, 'Antworten').attributes('disabled')).toBeDefined()
    await click(page, 'Text behalten')
    await click(page, 'Antworten')
    expect(orders()).toMatchObject([{ answer: { version: 2, text: 'Passt so' } }])
  })

  it('wer beim Ändern gerade tippt, bestätigt die neue Fassung nicht mit dem nächsten Zeichen', async () => {
    const page = await chat(plan)
    await card(page, 'q2').get('textarea').setValue('Passt')
    await atComputer({ version: 2 })
    await card(page, 'q2').get('textarea').setValue('Passt auch')
    await card(page, 'q2').get('textarea').setValue('Passt auch so')
    await settle(GUARD_MS)
    expect(button(page, 'Antworten').attributes('disabled')).toBeDefined()
    await click(page, 'Antworten')
    expect(orders()).toHaveLength(0)
    await click(page, 'Text behalten')
    await click(page, 'Antworten')
    expect(orders()).toMatchObject([{ answer: { version: 2, text: 'Passt auch so' } }])
  })

  it('leert der Nutzer das Feld und schreibt neu, gilt der Text der neuen Fassung', async () => {
    const page = await chat(plan)
    await card(page, 'q2').get('textarea').setValue('Passt so')
    await atComputer({ version: 2 })
    await card(page, 'q2').get('textarea').setValue('')
    await card(page, 'q2').get('textarea').setValue('Lieber anders')
    await settle(GUARD_MS)
    await click(page, 'Antworten')
    expect(orders()).toMatchObject([{ answer: { version: 2, text: 'Lieber anders' } }])
  })

  it('leert die Wahl, auch „Eigene Antwort“, und sagt es sofort', async () => {
    const page = await chat(choice)
    await card(page).findAll('input').at(-1)!.setValue()
    await card(page).get('textarea').setValue('Erst das Team')
    await atComputer({ version: 2 })
    expect(card(page).get('[role=alert]').text()).toBe('Die Frage wurde geändert.')
    expect(card(page).findAll('input:checked')).toHaveLength(0)
    expect(card(page).find('textarea').exists()).toBe(false)
    await card(page).findAll('input').at(-1)!.setValue()
    expect(card(page).get('textarea').element.value).toBe('Erst das Team')
    expect(button(page, 'Antworten').attributes('disabled')).toBeDefined()
  })
})

it('Vorleser erfahren die Frage und ihr Ergebnis, und der Fokus bleibt an der Karte', async () => {
  const page = await chat(choice)
  expect(card(page).attributes('aria-label')).toBe('Frage: Wer testet zuerst?')
  const spoken = () => page.findAll('[role=status]').map((one) => one.text())
  expect(spoken().some((words) => words.includes('Wer testet zuerst?'))).toBe(true)
  const decline = card(page).findAll('button').at(0)!
  ;(decline.element as HTMLElement).focus()
  await decline.trigger('click')
  await settle()
  expect(spoken()).toContain('Abgelehnt: Wer testet zuerst?')
  expect(document.activeElement).not.toBe(document.body)
})

it('verliert das Gerät das Recht beim Senden, heißt es nicht, die Frage sei weg', async () => {
  const page = await chat(choice)
  await card(page).get('input[value="all"]').setValue()
  computer.state.control = false
  await click(page, 'Antworten')
  expect(card(page).get('[role=alert]').text()).toBe('Dieses Gerät darf nicht mehr antworten.')
})

it('nach einem Abriss steht „Beantwortet“ nicht neben „Keine Verbindung“', async () => {
  computer.answered.push('lost', 'lost')
  const page = await chat(choice)
  await card(page).get('input[value="all"]').setValue()
  await click(page, 'Antworten')
  await atComputer({ state: 'answered', answer: { optionId: 'all' } })
  expect(card(page).text()).toContain('Beantwortet')
  expect(card(page).find('[role=alert]').exists()).toBe(false)
})

describe('ein anderes Gerät war schneller', () => {
  it('zeigt dessen Antwort und behält den angefangenen Text, bis der Nutzer schließt', async () => {
    const page = await chat(plan)
    await card(page, 'q2').get('textarea').setValue('Mein halber Ged')
    await atComputer({ state: 'answered', answer: { text: 'Ja' } })
    expect(card(page, 'q2').get('.settled').text()).toBe('Ja')
    expect(card(page, 'q2').get('.unsent').text()).toContain('Mein halber Ged')
    expect(card(page, 'q2').find('.unsent button').exists()).toBe(true)
    await click(page, 'Schließen')
    expect(page.find('[data-question]').exists()).toBe(false)
  })

  it('eine neue Fassung zeigt sich, bevor eine Antwort zählt', async () => {
    const page = await chat(choice)
    await card(page).get('input[value="all"]').setValue()
    const newer = { ...choice, version: 2, text: 'Wer testet am Montag?' }
    Object.assign(computer.views.get(CHAT)!.questions![0]!, newer)
    await click(page, 'Antworten')
    expect(card(page).text()).toContain('Wer testet am Montag?')
    expect(card(page).get('[role=alert]').text()).toBe('Die Frage wurde geändert.')
    expect(button(page, 'Antworten').attributes('disabled')).toBeDefined()
  })

  it('nennt der Rechner die Frage nicht mehr, bleibt der Text', async () => {
    const page = await chat(plan)
    await card(page, 'q2').get('textarea').setValue('Halb')
    computer.views.get(CHAT)!.questions = []
    computer.changed()
    await settle(1_000)
    expect(card(page, 'q2').text()).toContain('Geschlossen')
    expect(card(page, 'q2').get('.unsent').text()).toContain('Halb')
  })
})

it('reißt die Verbindung ab, geht dieselbe Antwort unter derselben Kennung noch einmal hinaus', async () => {
  computer.answered.push('lost', 'lost')
  const page = await chat(choice)
  await card(page).get('input[value="pilot"]').setValue()
  await click(page, 'Antworten')
  expect(card(page).get('[role=alert]').text()).toBe('Keine Verbindung. Noch einmal senden.')
  await settle(5_000)
  await click(page, 'Antworten')
  expect(card(page).text()).toContain('Beantwortet')
  expect(orders()).toHaveLength(3)
  expect(new Set(orders().map(({ answer }) => answer.eventId)).size).toBe(1)
})

it('nennt nach der Antwort, warum der Agent sie noch nicht hat, bis er sie bekommt', async () => {
  const page = await chat({ ...choice, state: 'answered', answer: { optionId: 'all' }, hold: 'occupied' })
  expect(card(page).text()).toContain('Noch nicht zugestellt: Eine andere Session schreibt in diesem Ordner')
  await atComputer({ hold: undefined })
  expect(card(page).text()).toContain('Beantwortet')
  expect(card(page).text()).not.toContain('zugestellt')
})
