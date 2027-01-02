/** Was „Meine Ansicht“ je Seite mitgibt (remote-control/291): Verweise, nie Text. */
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { ownView, type Seen, type ViewWords } from '@src/renderer/src/phone/composer/own-view'
import { noFilter } from '@src/renderer/src/phone/pulls/pull-list'
import type { Route } from '@src/renderer/src/phone/route'
import { phoneView, viewPages } from '@src/shared/sessions/minimap-view'

const words: ViewWords = {
  page: Object.fromEntries(viewPages.map((page) => [page, page])) as ViewWords['page'],
  tab: (tab) => tab,
  stage: (stage) => stage,
  waiting: 'braucht dich',
  features: 'Features',
  filtered: (page, by) => `${page}, gefiltert nach ${by}`
}
const SECRET = 'Vertraulicher Text'
const session: NonNullable<Route['session']> = {
  ...{
    id: 's',
    title: 'CSV-Export',
    project: 'App',
    projectId: 'p1',
    provider: 'claude',
    status: 'free',
    kind: 'native'
  }
}
const pull: NonNullable<Route['pull']> = {
  ...{ id: 'pr-1', number: 7, branch: 'feature/a', title: 'Suche bauen', project: 'App', stage: 'design' },
  ...{ draft: true, review: false, blocked: false, blockers: [], question: SECRET }
}
const letter = { id: 'i', title: 'Frage', agents: [SECRET], excerpt: SECRET, project: 'App', quietMs: 1 }
const report: NonNullable<Route['page']> = {
  id: 'r',
  title: 'Plan',
  purpose: 'report',
  project: 'App',
  changedMs: 1
} as NonNullable<Route['page']>
const see = (route: Route, more: Partial<Seen> = {}) =>
  ownView(
    {
      ...{ route, titles: { feature: 'Handy', agent: 'Prüfer' }, filter: noFilter() },
      ...{ order: { group: 'pull', sort: 'title' }, chosen: 'App', projects: [{ id: 'p1', name: 'App' }] },
      ...more
    },
    words,
    1
  )

it.each<[string, Route, object, string]>([
  ['Projekte', { tab: 'home' }, { page: 'home' }, 'home'],
  ['Backlog', { tab: 'pulls' }, { page: 'backlog', sort: 'activity' }, 'backlog'],
  ['Chats', { tab: 'chats' }, { page: 'chats', group: 'pull', sort: 'title' }, 'chats'],
  ['Inbox', { tab: 'inbox' }, { page: 'inbox' }, 'inbox'],
  ['Einstellungen', { tab: 'device' }, { page: 'settings' }, 'settings'],
  ['Session', { tab: 'chats', session }, { page: 'session', item: { id: 's' } }, 'session · CSV-Export'],
  [
    'ihr Entwurf',
    { tab: 'chats', session, draft: true },
    { page: 'session', tab: 'draft' },
    'session · CSV-Export · draft'
  ],
  [
    'ihre Mindmap',
    { tab: 'chats', session, map: true },
    { page: 'mindmap', item: { id: 's' } },
    'mindmap · CSV-Export'
  ],
  [
    'ihr Ticket',
    { tab: 'chats', session, link: { kind: 'ticket', id: 'a/1' } },
    { page: 'ticket', item: { kind: 'ticket', id: 'a/1' } },
    'ticket · a/1'
  ],
  [
    'Arbeit',
    { tab: 'pulls', pull, part: 'checks' },
    { page: 'pull', tab: 'checks', item: { id: 'pr-1', number: 7, branch: 'feature/a' } },
    'pull · Suche bauen · checks'
  ],
  ['neuer Chat darüber', { tab: 'pulls', pull, form: true }, { page: 'pull' }, 'pull · Suche bauen'],
  [
    'Feature',
    { tab: 'pulls', feature: { project: 'App', id: 'h' } },
    { page: 'feature', item: { id: 'h' } },
    'feature · Handy'
  ],
  [
    'Unterhaltung',
    { tab: 'inbox', inbox: letter },
    { page: 'conversation', item: { id: 'i' } },
    'conversation · Frage'
  ],
  ['Berichte', { tab: 'home', pages: true }, { page: 'reports' }, 'reports'],
  ['Bericht', { tab: 'home', pages: true, page: report }, { page: 'report', item: { id: 'r' } }, 'report · Plan'],
  [
    'Ticket darin',
    { tab: 'home', page: report, ticket: 'a/2' },
    { page: 'ticket', item: { id: 'a/2' } },
    'ticket · a/2'
  ],
  ['Agenten', { tab: 'device', agents: true }, { page: 'agents' }, 'agents'],
  ['Agent', { tab: 'device', agents: true, agent: { project: 'p1', id: 'g' } }, { page: 'agent' }, 'agent · Prüfer']
])('%s', (_name, route, view, title) => {
  const seen = see(route)
  expect(seen).toMatchObject({ ...view, title, at: 1 })
  expect(v.safeParse(phoneView, seen).issues).toBeUndefined()
  expect(JSON.stringify(seen)).not.toContain(SECRET)
  if (seen.item) expect(seen.project).toEqual({ id: 'p1', name: 'App' })
})

it('nennt, wonach das Backlog gefiltert ist', () => {
  const by = (filter: object) => see({ tab: 'pulls' }, { filter: { ...noFilter(), ...filter } })
  expect(by({ stage: 'in-review' })).toMatchObject({
    ...{ title: 'backlog, gefiltert nach in-review', filter: { stage: 'in-review' } }
  })
  expect(by({ waiting: true })).toMatchObject({
    title: 'backlog, gefiltert nach braucht dich',
    filter: { waiting: true }
  })
  expect(by({ view: 'features', stage: 'design' })).toMatchObject({
    title: 'backlog · Features',
    filter: { features: true }
  })
})

it('behauptet kein Projekt, wenn mehrere offene so heißen', () => {
  const projects = [
    { id: 'p1', name: 'App' },
    { id: 'p2', name: 'App' }
  ]
  expect(see({ tab: 'pulls', pull }, { projects }).project).toEqual({ name: 'App' })
  expect(see({ tab: 'chats', session }, { projects }).project).toEqual({ id: 'p1', name: 'App' })
})
