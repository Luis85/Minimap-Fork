// Symbol, Stufe und Zeilen eines Pull Requests im Backlog, dazu der Kopf mit dem Abgleich (remote-control/279, 280, 315).
import { enableAutoUnmount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { RemotePull } from '@src/shared/remote/pulls'
import { prStages } from '@src/shared/pull-requests'
import PullStatus from '@src/renderer/src/phone/components/pulls/PullStatus.vue'
import { mountWithApp } from '@tests/unit/mount'
import { fakeComputer } from './fake-computer'
import { click, open, openTab, pairedPage, settle } from './phone-page'

let computer: ReturnType<typeof fakeComputer>
enableAutoUnmount(afterEach)
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  computer = fakeComputer()
  computer.state.pulls = true
  vi.stubGlobal('fetch', computer.fetch)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  localStorage.clear()
})
async function backlog(): Promise<VueWrapper> {
  const page = await pairedPage()
  await openTab(page, 'Backlog')
  return page
}
const rowOf = (page: VueWrapper, title: string) =>
  page.findAll('[data-slot=row]').find((row) => row.get('[data-slot=row-title]').text() === title)!
const label = (page: VueWrapper, name: string) => page.get(`.master header [aria-label="${name}"]`)

it('gibt jedem Status ein eigenes Zeichen, eine Farbe und ein Wort für Vorleser', () => {
  const marks = (['open', 'draft', 'unpublished', 'merged', 'closed', 'unknown'] as const).map((status) => {
    const { wrapper } = mountWithApp(PullStatus, { props: { status }, language: 'de' })
    const icon = wrapper.get('[data-slot=pull-status]')
    expect(icon.attributes('role')).toBe('img')
    expect(icon.attributes('aria-hidden')).not.toBe('true')
    return {
      word: icon.attributes('aria-label'),
      shape: icon
        .html()
        .match(/lucide-[\w-]+/g)
        ?.join(),
      html: icon.html()
    }
  })
  expect(marks.map(({ word }) => word)).toEqual([
    ...['Offen', 'Entwurf', 'Nur auf dem Rechner', 'Übernommen', 'Geschlossen', 'Unbekannt']
  ])
  expect(new Set(marks.map(({ shape }) => shape)).size).toBe(6)
  expect(marks.map(({ html }) => /text-(success|error|muted|\(--stage-violet\))/.exec(html)?.[1])).toEqual([
    ...['success', 'muted', 'muted', '(--stage-violet)', 'error', 'muted']
  ])
})

it('zeigt jede Stufe als Wort im Badge, in jeder Gruppe und Sortierung, ohne Stufe keines', async () => {
  const words = ['Idee', 'Design', 'Refinement', 'Entwicklung', 'Review']
  const groups: Partial<RemotePull>[] = [
    { handover: 'question' },
    { handover: 'running' },
    { handover: 'queued' },
    { review: true },
    {}
  ]
  prStages.forEach((stage, i) => computer.addPull({ id: stage, title: words[i]!, number: i + 1, stage, ...groups[i] }))
  computer.addPull({ id: 'ohne', title: 'Ohne', stage: null })
  const page = await backlog()
  const badges = () => words.map((word) => rowOf(page, word).get('[data-slot=stage]').text())
  expect(badges()).toEqual(words)
  expect(rowOf(page, 'Ohne').find('[data-slot=stage]').exists()).toBe(false)
  await page.get('.master select[aria-label="Sortierung"]').setValue('newest')
  await settle()
  expect(badges()).toEqual(words)
})

it('hat zwei feste Zeilen: Zeichen und voller Titel, darunter Nummer, Stufe und Alter, sonst nichts', async () => {
  const title = 'Ein langer Titel, der auf keinem Handy in eine einzige Zeile passt, bleibt für Vorleser ganz'
  const part = { ci: 'passed', progress: { built: 2, total: 5 }, quietMs: 5 * 60_000 } as const
  computer.addPull({ id: 'a', number: 12, title, draft: false, ...part })
  computer.addPull({ id: 'b', title: 'Nur hier' })
  const page = await backlog()
  const row = rowOf(page, title)
  expect(row.get('[data-slot=pull-status]').attributes('aria-label')).toBe('Offen')
  expect(row.get('[data-slot=row-title]').classes()).toContain('truncate')
  expect(row.get('[data-slot=row-meta]').text()).toMatch(/^#12\s*Design\s*Prüfungen bestanden\s*vor 5 Min\.$/)
  expect(row.find('[data-slot=row-note]').exists()).toBe(false)
  expect(rowOf(page, 'Nur hier').get('[data-slot=row-meta]').text()).toContain('Ohne Nummer')
})

it('zeigt je bekanntem Stand der Prüfungen ein eigenes Zeichen, auch blockiert oder in Arbeit, sonst keines', async () => {
  computer.addPull({ id: 'a', title: 'Grün', ci: 'passed', blocked: true, blockers: ['#3'] })
  computer.addPull({ id: 'b', title: 'Läuft', ci: 'pending', handover: 'running' })
  computer.addPull({ id: 'c', title: 'Rot', ci: 'failed', blocked: true, chat: 'running' })
  computer.addPull({ id: 'd', title: 'Ohne' })
  const page = await backlog()
  const marks = ['Grün', 'Läuft', 'Rot'].map((title) => {
    const [mark, ...more] = rowOf(page, title).findAll('[data-slot=row-meta] [data-slot=state]')
    expect(more).toEqual([])
    // Das Wort hören nur Vorleser, zu sehen ist das Zeichen.
    expect(mark!.get('.sr-only').text()).toBe(mark!.text())
    return {
      word: mark!.text(),
      tone: /text-(success|info|error)/.exec(mark!.html())?.[1],
      shape: mark!.get('svg').html()
    }
  })
  expect(marks.map(({ word }) => word)).toEqual(['Prüfungen bestanden', 'Prüfungen laufen', 'Prüfung fehlgeschlagen'])
  expect(marks.map(({ tone }) => tone)).toEqual(['success', 'info', 'error'])
  expect(new Set(marks.map(({ shape }) => shape)).size).toBe(3)
  expect(rowOf(page, 'Ohne').find('[data-slot=state]').exists()).toBe(false)
  // Rot allein braucht niemanden: Die dritte Zeile nennt weiter, was sie aufhält.
  expect(rowOf(page, 'Rot').get('[data-slot=row-note]').text()).toBe('Blockiert')
})

it('nennt nach dem nächsten Abgleich den neuen Stand der Prüfungen', async () => {
  const pull = computer.addPull({ id: 'a', title: 'CSV', ci: 'pending' })
  const page = await backlog()
  const word = () => rowOf(page, 'CSV').get('[data-slot=row-meta] [data-slot=state]').text()
  expect(word()).toBe('Prüfungen laufen')
  pull.ci = 'passed'
  await click(page, 'Abgleichen')
  await settle()
  expect(word()).toBe('Prüfungen bestanden')
})

it('sagt in der dritten Zeile, dass ein Chat daran arbeitet, solange er läuft', async () => {
  computer.addPull({ id: 'a', number: 12, title: 'CSV', chat: 'running' })
  const page = await backlog()
  expect(rowOf(page, 'CSV').get('[data-slot=row-note]').text()).toBe('Team arbeitet')
})

it('zeigt im geöffneten denselben Status und dieselbe Stufe und den ganzen Titel', async () => {
  const row = computer.addPull({ id: 'a', number: 12, title: 'CSV', stage: 'in-review', ci: 'passed' })
  const view = {
    description: '',
    author: '',
    assignees: [],
    branch: null,
    base: null,
    tickets: { items: [], total: 0 }
  }
  computer.pullViews.set('a', { row, view })
  const page = await backlog()
  await open(page)
  const state = page.get('[data-slot=pull-state]')
  expect(state.get('[data-slot=pull-status]').attributes('aria-label')).toBe('Entwurf')
  expect(state.get('[data-slot=stage]').text()).toBe('Review')
  expect(state.text()).toContain('Prüfungen bestanden')
  expect(page.get('.view h1').classes().join(' ')).not.toContain('line-clamp')
})

it('gleicht im Kopf ab: zwei Knöpfe nur als Zeichen, während des Abgleichs gesperrt', async () => {
  computer.addPull({ id: 'a', title: 'CSV' })
  const page = await backlog()
  expect(page.get('.master header [data-slot=sync]').text()).toBe('Abgeglichen vor 5 Min.')
  for (const name of ['Abgleichen', 'Neue Idee']) expect(label(page, name).text()).toBe('')
  const sync = label(page, 'Abgleichen')
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (path.endsWith('/sync')) await held
    return computer.fetch(path, init)
  })
  await click(page, 'Abgleichen')
  expect(sync.attributes('disabled')).toBeDefined()
  expect(sync.attributes('aria-busy')).toBe('true')
  // „Bewegung reduzieren“ nimmt genau diese Klasse aus.
  expect(sync.html()).toContain('motion-safe:animate-spin')
  release()
  await settle()
  expect(sync.attributes('disabled')).toBeUndefined()
  // Es beendet noch seine Umdrehung (remote-control/355).
  await settle(1000)
  expect(sync.html()).not.toContain('animate-spin')
})
