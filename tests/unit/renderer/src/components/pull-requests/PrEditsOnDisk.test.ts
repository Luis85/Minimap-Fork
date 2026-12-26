/**
 * Bearbeiten über die echte Seite, den echten Dienst und eine echte Datei (native-pull-requests/35): Hat sich Titel,
 * Beschreibung oder Ticketliste seit dem Öffnen geändert, schreibt Speichern nichts, bis der Nutzer gewählt hat.
 */
import { rm } from 'node:fs/promises'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import PullRequestsPage from '@src/renderer/src/components/pull-requests/PullRequestsPage.vue'
import { usePullRequestsStore } from '@src/renderer/src/stores/pull-requests'
import { pullRequests } from '@src/shared/contract/pull-requests'
import { workContextConflicts as conflicts } from '@src/shared/i18n/de/work-context-conflicts'
import { pullRequestMessages } from '@src/shared/i18n/pull-requests'
import { parseRecord } from '@src/shared/pull-request-record'
import { prOnDisk } from '@tests/support/pr-on-disk'
import { createFakeApi } from '@tests/unit/fake-api'
import { mountWithApp } from '@tests/unit/mount'

const id = 'pr-csv'
const words = pullRequestMessages.de
const paths = { a: '.scratch/a/issues/01-a.md', b: '.scratch/a/issues/02-b.md', c: '.scratch/a/issues/03-c.md' }
const list = (...tickets: string[]) => tickets.map((path) => '- `' + path + '`').join('\n')
const start = { title: 'CSV', description: `Export als CSV\n\n## Tickets\n\n${list(paths.a)}`, tickets: [paths.a] }

const folders: string[] = []
afterEach(async () => {
  for (const folder of folders.splice(0)) await rm(folder, { recursive: true, force: true })
})

async function page() {
  const { folder, service, interact, now, write } = await prOnDisk({ id, ...start })
  folders.push(folder)
  const api = createFakeApi()
  /** Antworten, auf die die Seite noch wartet: Der Dienst liest echte Dateien. */
  const running = new Set<Promise<unknown>>()
  const track = <T>(reply: Promise<T>) => {
    running.add(reply)
    return reply.finally(() => running.delete(reply))
  }
  api.answer(pullRequests.list, () => track(service.list(folder)))
  api.answer(pullRequests.sync, () => track(service.sync(folder, new AbortController().signal)))
  api.answer(pullRequests.inspect, ({ id: target }) => track(service.inspect(folder, target)))
  api.answer(pullRequests.cancel, () => undefined)
  api.answer(pullRequests.change, ({ revision, action }) => track(service.change(folder, revision, action)))
  const { wrapper } = mountWithApp(PullRequestsPage, { api, attach: true })
  const settle = async () => {
    do {
      await Promise.all(running)
      await flushPromises()
    } while (running.size)
  }
  await flushPromises()
  await settle()
  const store = usePullRequestsStore()
  store.open(id)
  await flushPromises()
  await settle()
  const press = async (label: string, within: Pick<VueWrapper, 'findAll'> = wrapper) => {
    const element = within.findAll('button').find((one) => one.text() === label)!.element as HTMLButtonElement
    element.focus()
    if (element.form && element.type === 'submit') element.form.requestSubmit(element)
    else element.click()
    await flushPromises()
    await settle()
  }
  const outside = async (from: string, to: string) => {
    const text = await now()
    expect(text).toContain(from)
    await write(text.replace(from, to))
  }
  const m = words.pullRequests
  return {
    ...{ wrapper, store, interact, settle, press, outside, now },
    record: async () => parseRecord(await now())!.item,
    edit: () => press(m.change),
    save: () => press(m.save),
    reload: () => press(m.refresh),
    field: (name: Field) => wrapper.get<HTMLInputElement>(`form ${fields[name].place}`),
    cards: () => wrapper.findAll('.pr-edit-conflict')
  }
}
type View = Awaited<ReturnType<typeof page>>
type Field = keyof typeof fields

/** Je Feld: wo es steht, die fremde Änderung in der Datei, der Wert danach und die eigene Eingabe. */
const fields = {
  title: { place: 'input[maxlength="512"]', outside: ['title: CSV', 'title: Fremder Titel'], own: 'Mein Titel' },
  description: {
    place: 'textarea[rows="8"]',
    outside: ['Export als CSV', 'Export als CSV\n\nFremder Absatz'],
    own: `Mein Text\n\n## Tickets\n\n${list(paths.a)}`
  },
  tickets: {
    place: 'textarea[rows="3"]',
    outside: [list(paths.a), list(paths.a, paths.b)],
    own: `${paths.a}\n${paths.c}`
  }
} as const
const foreign = {
  title: 'Fremder Titel',
  description: start.description.replace('CSV', 'CSV\n\nFremder Absatz'),
  tickets: `${paths.a}\n${paths.b}`
}
const names = ['title', 'description', 'tickets'] as const
const label = { title: 'name', description: 'description', tickets: 'tickets' } as const
const shown = async (view: View, name: Field) => {
  const value = (await view.record())[name]
  return typeof value === 'string' ? value : value.join('\n')
}

/** Wodurch der neue Stand ins Fenster kommt. */
const ways: Record<string, (view: View, change: () => Promise<void>) => Promise<void>> = {
  'abgelehntes Speichern mit „Neu laden“': async (view, change) => {
    await change()
    await view.save()
    expect(view.wrapper.text()).toContain(words.pullRequests.errors.stale)
    await view.reload()
  },
  '„Neu laden“ ohne Speichern': async (view, change) => {
    await change()
    await view.reload()
  },
  'den Abgleich mit der Plattform': async (view, change) => {
    await change()
    await view.press(words.pullRequests.sync(undefined))
    expect(view.store.snapshot?.syncedAt).toBeTruthy()
  },
  'eine andere Änderung am selben Pull Request in der App': async (view, change) => {
    view.interact.mockImplementationOnce(async (_root, item) => {
      await change()
      return { value: item }
    })
    const target = { repository: 'org/demo', number: 7, login: 'Ada', head: 'abc' }
    const request = { op: 'comment' as const, ...target, body: 'Ja', reply: null }
    expect(await view.store.change({ kind: 'remote', id, request })).toBe(true)
    await flushPromises()
  }
}
const cases = Object.keys(ways).flatMap((way) =>
  names.flatMap((name) => names.map((typed) => [name, way, typed] as const))
)

describe('Fremde Änderung an der Akte, während ihr Formular offen ist', () => {
  it.each(cases)('%s über %s, eigene Änderung an %s: schreibt nichts vor der Wahl', async (name, way, typed) => {
    const view = await page()
    await view.edit()
    await view.field(typed).setValue(fields[typed].own)
    const [from, to] = fields[name].outside
    await ways[way]!(view, () => view.outside(from, to))
    const before = await view.now()
    await view.save()

    expect(await view.now()).toBe(before)
    expect(view.field(typed).element.value).toBe(fields[typed].own)
    expect(view.cards()).toHaveLength(1)
    const [card] = view.cards()
    expect(card!.get('h3').text()).toBe(words.pullRequests[label[name]])
    const own = name === typed ? fields[name].own : start[name].toString()
    expect(card!.findAll('.versions .copy').map((one) => one.element.textContent)).toEqual([own, foreign[name]])

    await view.press(conflicts.take, card)
    await view.save()
    expect(view.wrapper.find('form textarea[rows="8"]').exists()).toBe(false)
    // Die Akte führt ihre Tickets in der Beschreibung: Eine Änderung am einen Feld steht auch im anderen.
    const saved = { ...start, tickets: paths.a, [typed]: fields[typed].own, [name]: foreign[name] }
    const listed = list(...saved.tickets.split('\n'))
    expect(await view.record()).toMatchObject({
      title: saved.title,
      description: saved.description.replace(list(paths.a), listed),
      tickets: saved.tickets.split('\n')
    })
  })

  it.each(names)('%s: behält die eigene Fassung und fragt nach einer weiteren Änderung erneut', async (name) => {
    const view = await page()
    await view.edit()
    await view.field(name).setValue(fields[name].own)
    const [from, to] = fields[name].outside
    await view.outside(from, to)
    await view.reload()
    await view.press(conflicts.keep, view.cards()[0])
    expect(view.cards()).toHaveLength(0)
    await view.outside(to, to.replace('Fremder', 'Zweiter').replace(paths.b, '.scratch/a/issues/04-d.md'))
    await view.save()
    await view.reload()
    const second = await view.now()
    await view.save()
    expect(await view.now()).toBe(second)
    await view.press(conflicts.keep, view.cards()[0])
    await view.save()
    expect(await shown(view, name)).toBe(fields[name].own)
  })

  it('fragt ohne jede eigene Eingabe, und die alte Fassung lässt sich behalten', async () => {
    const view = await page()
    await view.edit()
    await view.outside(...fields.title.outside)
    await view.reload()
    await view.save()
    expect((await view.record()).title).toBe('Fremder Titel')
    await view.press(conflicts.keep, view.cards()[0])
    await view.save()
    expect((await view.record()).title).toBe('CSV')
  })

  it('fragt nicht nach anderen Feldern der Akte und behält ihren neuen Wert', async () => {
    const view = await page()
    await view.edit()
    await view.field('description').setValue(fields.description.own)
    await view.outside('stage: ideation', 'stage: design')
    await view.save()
    await view.reload()
    expect(view.cards()).toHaveLength(0)
    await view.save()
    expect(await view.record()).toMatchObject({ stage: 'design', description: fields.description.own, title: 'CSV' })
  })

  it.each(names)('%s: dieselbe Änderung hier und außen ist kein Unterschied', async (name) => {
    const view = await page()
    const [from, to] = fields[name].outside
    await view.edit()
    await view.field(name).setValue(foreign[name])
    await view.outside(from, to)
    await view.reload()
    expect(view.cards()).toHaveLength(0)
    await view.save()
    expect(await shown(view, name)).toBe(foreign[name])
  })

  it('fragt zur Beschreibung, wenn außen eine Erläuterung zu einem Ticket dazukommt', async () => {
    const view = await page()
    await view.edit()
    await view.outside(list(paths.a), list(paths.a) + ' zuerst')
    await view.reload()
    expect(view.cards().map((card) => card.get('h3').text())).toEqual([words.pullRequests.description])
  })

  it('beruht nicht auf der fremden Fassung, nur weil sie beim Tippen kurz dastand', async () => {
    const view = await page()
    await view.edit()
    await view.outside('title: CSV', 'title: CSV 2')
    await view.reload()
    for (const text of ['CSV 2', 'CSV 2026']) await view.field('title').setValue(text)
    await view.save()
    expect((await view.record()).title).toBe('CSV 2')
    expect(view.cards()).toHaveLength(1)
  })

  it('zeigt bei einer Akte, die fehlt, nur geänderte Felder und fragt danach nach der fremden Fassung', async () => {
    const view = await page()
    const before = await view.now()
    await view.edit()
    await view.field('title').setValue('Mein Titel')
    await view.outside(before, 'kein Kopf')
    await view.reload()
    const kept = view.wrapper.get(`section[aria-label="${words.prEdits.kept}"]`)
    expect(kept.findAll('textarea').map((one) => one.element.value)).toEqual(['Mein Titel'])
    await view.outside('kein Kopf', before.replace('Export als CSV', 'Fremder Text'))
    await view.reload()
    expect(view.field('title').element.value).toBe('Mein Titel')
    expect(view.cards().map((card) => card.get('h3').text())).toEqual([words.pullRequests.description])
  })
})
