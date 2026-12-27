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

async function page({ description = start.description, second }: { description?: string; second?: string } = {}) {
  const { folder, service, interact, now, write } = await prOnDisk({ id, ...start, description })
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
  // Der Kern liest nach dem Schreiben neu. Dieser Stand kann bereits eine andere Fassung zeigen.
  api.answer(pullRequests.change, ({ revision, action }) =>
    track(
      service.change(folder, revision, action).then((reply) => {
        if (!second || action.kind !== 'edit' || 'reason' in reply) return reply
        const description = second
        second = undefined
        return service.change(folder, reply.value.revision, { ...action, description })
      })
    )
  )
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

describe('Text neben der Ticketliste', () => {
  it.each([
    ['Absatzgrenze', 'Absatz eins\n\nAbsatz zwei', 'Absatz eins\nAbsatz zwei'],
    ['Fortsetzung', '  Zum Ticket', '    Zum Ticket'],
    [
      'Beispiel',
      '\n\n```\n## Tickets\n\n' + list(paths.b) + '\n```',
      '\n\n```\n## Tickets\n\n' + list(paths.c) + '\n```'
    ]
  ])('fragt bei einer fremden Änderung an %s', async (_case, before, after) => {
    const initial = start.description + '\n' + before
    const view = await page({ description: initial })
    await view.edit()
    const own = initial.replace('Export', 'Ausgabe')
    await view.field('description').setValue(own)
    await view.outside(before, after)
    const disk = await view.now()
    await view.reload()
    await view.save()
    expect(await view.now()).toBe(disk)
    const card = view.cards()[0]!
    const other = initial.replace(before, after)
    expect(card.findAll('.versions .copy').map((line) => line.element.textContent)).toEqual([own, other])
    await view.press(conflicts.take, card)
    await view.save()
    expect(await view.now()).toContain(other)
  })

  it('schützt die Einrückung der ersten Zeile auch nach abgelehntem Speichern', async () => {
    const view = await page()
    await view.edit()
    await view.field('description').setValue(fields.description.own)
    await view.outside('Export als CSV', '    Export als CSV')
    const disk = await view.now()
    await view.save()
    expect(view.wrapper.text()).toContain(words.pullRequests.errors.stale)
    await view.reload()
    await view.save()
    expect(await view.now()).toBe(disk)
    expect(view.cards()[0]!.get('.versions section:last-child .copy').element.textContent).toBe(
      '    ' + start.description
    )
    await view.press(conflicts.keep, view.cards()[0])
    await view.save()
    expect(await view.now()).toContain(fields.description.own)
  })
})

describe('Eingaben während des Speicherns', () => {
  const withNote = start.description + ' zuerst'
  const withoutPath = 'Export als CSV\n\n## Tickets\n\n- `01-a.md` zuerst'

  it.each([false, true])(
    'fragt nicht wegen der eigenen Abwahl mit Erläuterung, Text mitgeschickt: %s',
    async (typed) => {
      const view = await page({ description: withNote })
      await view.edit()
      const text = typed ? withNote.replace('Export', 'Ausgabe') : withNote
      if (typed) await view.field('description').setValue(text)
      await view.field('tickets').setValue('')
      const saving = view.save()
      expect(view.store.saving).toBe(true)
      const next = text + '\n\nWeiter'
      await view.field('description').setValue(next)
      await saving
      expect(view.cards()).toHaveLength(0)
      expect(view.field('description').element.value).toBe(next)
      const saved = typed ? withoutPath.replace('Export', 'Ausgabe') : withoutPath
      expect(await view.now()).toContain(saved)
      await view.save()
      expect(await view.now()).toContain(saved + '\n\nWeiter')
      expect((await view.record()).tickets).toEqual([])
    }
  )

  it('gleicht eine zurückgenommene Eingabe mit dem gesendeten Text ab', async () => {
    const view = await page()
    await view.edit()
    await view.field('description').setValue(fields.description.own)
    const saving = view.save()
    await view.field('description').setValue(start.description)
    await saving
    expect(view.cards()).toHaveLength(0)
    expect(view.field('description').element.value).toBe(start.description)
    expect(await view.now()).toContain(fields.description.own)
    await view.save()
    expect(await view.now()).toContain(start.description)
  })

  it.each([false, true])(
    'fragt auch bei einer zweiten Dienständerung bereits in der Antwort, weitergetippt: %s',
    async (typed) => {
      const view = await page({ description: withNote, second: 'Nach dem Schreiben' })
      await view.edit()
      await view.field('tickets').setValue('')
      const saving = view.save()
      expect(view.store.saving).toBe(true)
      if (typed) await view.field('description').setValue('Weitergetippt')
      await saving
      const disk = await view.now()
      expect(disk).toContain('Nach dem Schreiben')
      expect(view.cards()).toHaveLength(1)
      const card = view.cards()[0]!
      expect(card.findAll('.copy').map((copy) => copy.element.textContent)).toEqual([
        withoutPath,
        typed ? 'Weitergetippt' : withoutPath,
        'Nach dem Schreiben'
      ])
      await view.save()
      expect(await view.now()).toBe(disk)
      await view.press(conflicts.keep, card)
      await view.outside('Nach dem Schreiben', 'Noch neuer')
      await view.reload()
      await view.save()
      expect(await view.now()).toContain('Noch neuer')
      expect(view.cards()[0]!.text()).toContain('Noch neuer')
    }
  )
})
