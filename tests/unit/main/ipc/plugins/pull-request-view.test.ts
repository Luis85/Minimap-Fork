// Die Fähigkeit `pull-request-view` der Erweiterung Pull Requests (remote-control/12): Liste ohne Netz, Einzelheiten erst
// auf Nachfrage, nichts davon nach dem Abschalten.
import { setImmediate } from 'node:timers/promises'
import { deferred } from '@tests/support/deferred'
import { expect, it, vi } from 'vitest'
import { newRecord, writeRecord } from '@src/main/pull-requests/records'
import type { PullRequestGit } from '@src/main/ports/pull-request-git'
import { entryPath } from '@src/shared/brands'
import { root, setup, ticket } from './pull-request-capabilities.testutil'

it('liest die offenen Pull Requests vom Rechner, ohne GitHub zu fragen', async () => {
  const { view, remote } = setup()
  expect(await view()!.list({ root })).toEqual({
    value: {
      project: 'projekt',
      items: [
        expect.objectContaining({ id: 'pr-csv', title: 'CSV-Export', updatedAt: expect.any(Number) }),
        expect.objectContaining({ id: 'pr-ohne' })
      ],
      branches: [],
      syncedAt: null
    }
  })
  for (const call of Object.values(remote)) expect(call).not.toHaveBeenCalled()
})

it('zeigt ohne GitHub Beschreibung und Tickets mit Spalte und nennt den Grund', async () => {
  const { view, remote } = setup()
  const read = await view()!.read({ signal: new AbortController().signal, root, id: 'pr-csv' })
  expect(read).toMatchObject({
    value: {
      glance: { id: 'pr-csv' },
      view: {
        description: expect.stringContaining('Exportiert Listen.'),
        tickets: { items: [{ name: 'export/04 CSV schreiben', state: 'Geschlossen' }], total: 1 },
        problem: 'offline'
      }
    }
  })
  expect(remote.inspect).toHaveBeenCalledOnce()
  expect(await view()!.read({ signal: new AbortController().signal, root, id: 'fremd' })).toEqual({ reason: 'missing' })
})

it('teilt den laufenden Netzabruf für gleichzeitige Geräteansichten desselben Pull Requests', async () => {
  const { view, remote } = setup()
  const started = deferred<void>()
  const release = deferred<void>()
  remote.inspect.mockImplementation(async () => {
    started.resolve()
    await release.promise
    return { reason: 'offline' }
  })
  const requests = Array.from({ length: 12 }, () =>
    view()!.read({ signal: new AbortController().signal, root, id: 'pr-csv' })
  )
  await started.promise
  // Die übrigen Leser dürfen bis zum Netzabruf aufschließen.
  await setImmediate()
  release.resolve()
  for (const result of await Promise.all(requests))
    expect(result).toMatchObject({ value: { glance: { id: 'pr-csv' }, view: { problem: 'offline' } } })
  expect(remote.inspect).toHaveBeenCalledOnce()
})

it('bricht den Plattformabruf mit der Geräteansicht ab', async () => {
  const { view, remote } = setup()
  const device = new AbortController()
  const started = deferred<void>()
  const release = deferred<void>()
  remote.inspect.mockImplementation(async () => {
    started.resolve()
    await release.promise
    return { reason: 'offline' }
  })
  const answer = view()!.read({ root, id: 'pr-csv', signal: device.signal })
  try {
    await started.promise
    const platform = remote.inspect.mock.calls[0]![2]!
    expect(platform.aborted).toBe(false)
    device.abort()
    expect(await answer).toEqual({ reason: 'unavailable' })
    expect(platform.aborted).toBe(true)
  } finally {
    release.resolve()
  }
})

it('öffnet einen Pull Request aus Git, auch wenn GitHub nie antwortet, und behält das ohne Netz', async () => {
  const platform = { kind: 'github' as const, number: 7, url: '', draft: true, head: 'c'.repeat(40) }
  const { view, remote } = setup({ ...platform, labels: [], author: 'kim', repository: 'org/shop' })
  const compared = { head: 'c'.repeat(40), base: 'b'.repeat(40), commits: ['c CSV'], dirty: false }
  const diff = 'diff --git a/a.ts b/a.ts\n--- a/a.ts\n+++ b/a.ts\n@@ -1 +1 @@\n-alt\n+neu\n'
  const local = vi.fn<NonNullable<PullRequestGit['local']>>(async () => ({
    value: { ...compared, diff, checks: [], comments: [] }
  }))
  Object.assign(remote, { local })
  remote.inspect.mockImplementation(() => new Promise(() => {}))
  const fromGit = {
    description: expect.stringContaining('Exportiert Listen.'),
    branch: 'csv',
    head: compared.head,
    tickets: { items: [{ name: 'export/04 CSV schreiben', state: 'Geschlossen' }], total: 1 },
    files: { total: 1, added: 1, removed: 1 }
  }
  const atOnce = await view()!.read({ root, id: 'pr-csv', local: true, signal: new AbortController().signal })
  expect(atOnce).toMatchObject({ value: { view: fromGit } })
  expect(atOnce).not.toHaveProperty('value.view.problem')
  expect(remote.inspect).not.toHaveBeenCalled()
  // Liegen seine Commits nicht hier, fehlt das nicht: Die Plattform ist noch nicht gefragt.
  local.mockResolvedValueOnce({ reason: 'no-diff' })
  expect(
    await view()!.read({ root, id: 'pr-csv', local: true, signal: new AbortController().signal })
  ).not.toHaveProperty('value.view.problem')
  // Ein sehr großer Vergleich hält Beschreibung und Tickets nicht auf.
  local.mockImplementationOnce(() => new Promise(() => {}))
  const early = await view()!.read({ root, id: 'pr-csv', local: true, signal: new AbortController().signal })
  expect(early).toMatchObject({ value: { view: { description: fromGit.description, tickets: fromGit.tickets } } })
  expect(early).not.toHaveProperty('value.view.problem')
  expect(early).not.toHaveProperty('value.view.files')
  remote.inspect.mockResolvedValue({ reason: 'signed-out' })
  expect(await view()!.read({ root, id: 'pr-csv', signal: new AbortController().signal })).toMatchObject({
    value: { view: { ...fromGit, problem: 'signed-out' } }
  })
})

it('gleicht im Hintergrund ab, zählt die Tickets am Commit und lässt den Stand am Rechner gültig', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    const { view, remote, core } = setup()
    const platform = {
      kind: 'github' as const,
      number: 7,
      url: '',
      draft: true,
      head: 'c'.repeat(40),
      labels: ['autopilot'],
      author: 'kim',
      repository: 'org/shop'
    }
    const far = {
      ...newRecord('github-7', {
        title: 'Suche',
        description: '',
        branch: 's',
        base: 'main',
        tickets: [],
        contextId: ''
      }),
      description: 'Text\n\n<!-- minimap-pr: pr-suche -->',
      local: false,
      platform
    }
    const record = writeRecord({
      ...far,
      id: 'pr-suche',
      description: 'Suche',
      platform: null,
      features: ['suche'],
      tickets: [ticket, ticket.replace('04', '05')]
    })
    const refresh = vi.fn<NonNullable<PullRequestGit['refresh']>>(async () => ({
      value: { items: [far], login: 'kim' }
    }))
    const texts = vi.fn<NonNullable<PullRequestGit['texts']>>(async (_env, files) =>
      files.map(({ path }) =>
        path.startsWith('.minimap/') ? record : path.includes('/04-') ? '# 04: A\n\n**Status:** resolved\n' : undefined
      )
    )
    Object.assign(remote, { refresh, texts })
    const before = core.prProfile.records.read()
    expect(await view()!.refresh({ root })).toEqual({ value: {} })
    const listed = await view()!.list({ root })
    expect(listed).toMatchObject({ value: { syncedAt: Date.now() } })
    expect('value' in listed && listed.value.items.find(({ id }) => id === 'github-7')).toMatchObject({
      handover: 'queued',
      // Die Akte liegt nur auf GitHub.
      features: ['suche'],
      progress: { built: 1, total: 2 }
    })
    expect(core.prProfile.records.read()).toEqual(before)
    // Derselbe Commit wird nicht noch einmal gelesen, und zu früh fragt niemand GitHub.
    await view()!.refresh({ root })
    expect(refresh).toHaveBeenCalledOnce()
    // Wer es jetzt will, wartet die Pause nicht ab, löst aber auch kein Dauerfeuer aus.
    await view()!.refresh({ root, now: true })
    expect(refresh).toHaveBeenCalledOnce()
    vi.setSystemTime(Date.now() + 4_000)
    await Promise.all([view()!.refresh({ root, now: true }), view()!.refresh({ root, now: true })])
    expect(refresh).toHaveBeenCalledTimes(2)
    const synced = Date.now()
    vi.setSystemTime(synced + 26_000)
    refresh.mockResolvedValueOnce({ reason: 'limited' })
    await view()!.refresh({ root })
    expect(await view()!.list({ root })).toMatchObject({ value: { syncedAt: synced, problem: 'limited' } })
    vi.setSystemTime(synced + 52_000)
    await view()!.refresh({ root })
    expect(await view()!.list({ root })).not.toHaveProperty('value.problem')
    expect(texts).toHaveBeenCalledTimes(2)
  } finally {
    vi.useRealTimers()
  }
})

it('lässt weg, was GitHub nicht mehr als offen nennt, auch wenn der Datensatz hier das noch sagt', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    const { view, remote, core } = setup()
    const linked = (number: number, title: string) => ({
      ...newRecord('pr-' + number, { title, description: '', branch: title, base: 'main', tickets: [], contextId: '' }),
      platform: {
        kind: 'github' as const,
        number,
        url: `https://github.com/org/shop/pull/${number}`,
        draft: true,
        head: 'c'.repeat(40),
        labels: [],
        author: 'kim',
        repository: 'org/shop'
      }
    })
    const save = async (number: number, title: string) => {
      const path = entryPath(`.minimap/pull-requests/pr-${number}.md`)
      await core.files.writeText(root, path, writeRecord(linked(number, title)), 'absent')
      core.watcher.at(`${root}/.minimap/pull-requests`)?.touch(`pr-${number}.md`)
    }
    const shown = async () => {
      const listed = await view()!.list({ root })
      return 'value' in listed ? listed.value.items.map(({ title }) => title).sort() : listed
    }
    await save(3, 'Gemergt')
    await save(7, 'Offen')
    const items = [{ ...linked(7, 'Offen'), id: 'github-7', local: false }]
    Object.assign(remote, { refresh: async () => ({ value: { items, login: 'kim' } }), texts: async () => [] })
    expect(await shown()).toEqual(['CSV-Export', 'CSV-Export', 'Gemergt', 'Offen'])
    vi.setSystemTime(Date.now() + 1000)
    await view()!.refresh({ root })
    expect(await shown()).toEqual(['CSV-Export', 'CSV-Export', 'Offen'])
    // Nach dem Abgleich angelegt: Den kann GitHub noch nicht genannt haben.
    vi.setSystemTime(Date.now() + 1000)
    await save(9, 'Neu')
    expect(await shown()).toEqual(['CSV-Export', 'CSV-Export', 'Neu', 'Offen'])
  } finally {
    vi.useRealTimers()
  }
})

it('übergibt an den Autopiloten, prüft den frischen Stand und zeigt es in der nächsten Liste', async () => {
  const { view, handover, remote } = setup()
  const platform = {
    ...{ kind: 'github' as const, number: 7, url: '', draft: true },
    ...{ head: 'c'.repeat(40), author: 'kim', repository: 'org/shop' }
  }
  const signals = { ci: 'passed', requested: false, changesRequested: false, unresolved: 0, partial: false } as const
  const base = newRecord('github-7', {
    title: 'Suche',
    description: '',
    branch: 's',
    base: 'main',
    tickets: [],
    contextId: ''
  })
  const pull = (labels: string[], description = `## Tickets\n\n- \`${ticket}\``) => ({
    ...base,
    description,
    local: false,
    platform: { ...platform, labels }
  })
  const known = { ...pull([]), platform: { ...platform, labels: [], signals } }
  const hand = vi.fn<NonNullable<PullRequestGit['handOver']>>(async (_env, { move, may }) => {
    if (move === 'give' && !may(pull([]))) return { reason: 'open' }
    return { value: pull(move === 'give' ? ['autopilot'] : []) }
  })
  Object.assign(remote, {
    refresh: async () => ({ value: { items: [known], login: 'kim' } }),
    texts: async () => ['# 04: A'],
    handOver: hand
  })
  await view()!.refresh({ root })
  const row = async () => {
    const listed = await view()!.list({ root })
    return 'value' in listed ? listed.value.items.find(({ id }) => id === 'github-7') : undefined
  }
  expect(await row()).toMatchObject({ ready: true, ci: 'passed' })
  expect(await handover()!.hand({ root, id: 'github-7', move: 'give' })).toEqual({ value: true })
  expect(hand.mock.calls[0]![1].number).toBe(7)
  expect(await row()).toMatchObject({ handover: 'queued', ci: 'passed' })
  expect(await row()).not.toHaveProperty('ready')
  await handover()!.hand({ root, id: 'github-7', move: 'take-back' })
  expect(await row()).toMatchObject({ ready: true })
  // Inzwischen steht auf GitHub wieder eine Frage.
  hand.mockImplementationOnce(async (_env, { may }) =>
    may(pull([], '## Offene Fragen\n\n- Name?')) ? { value: pull(['autopilot']) } : { reason: 'open' }
  )
  expect(await handover()!.hand({ root, id: 'github-7', move: 'give' })).toEqual({ reason: 'open' })
  expect(await handover()!.hand({ root, id: 'fremd', move: 'give' })).toEqual({ reason: 'missing' })
})

it('nennt die Frage aus dem ersten ungebauten Ticket am Stand von GitHub, sonst keine', async () => {
  const { view, handover, remote } = setup()
  const paths = ['01-a', '02-b', '03-c'].map((name) => `.scratch/export/issues/${name}.md`)
  const pull = {
    ...newRecord('github-7', {
      title: 'Suche',
      description: `## Tickets\n\n${paths.map((path) => `- \`${path}\``).join('\n')}`,
      branch: 's',
      base: 'main',
      tickets: [],
      contextId: ''
    }),
    local: false,
    platform: {
      kind: 'github' as const,
      number: 7,
      url: '',
      draft: true,
      head: 'c'.repeat(40),
      author: 'kim',
      repository: 'org/shop',
      labels: ['autopilot', 'autopilot:question']
    }
  }
  const hand = vi.fn<NonNullable<PullRequestGit['handOver']>>(async () => ({ value: pull }))
  Object.assign(remote, {
    refresh: async () => ({ value: { items: [pull], login: 'kim' } }),
    texts: async () => [
      '# 01: A\n\n**Status:** resolved\n\n## Comments\n\n**Frage:** Längst erledigt?',
      '# 02: B\n\n## Comments\n\n**Frage:** Alt?\n\nJa.\n\n**Frage:** Welches Format?\n- CSV\n- JSON\n\nMehr dazu später.',
      '# 03: C\n\n## Comments\n\n**Frage:** Noch nicht dran?'
    ],
    handOver: hand
  })
  await view()!.refresh({ root })
  const question = 'Welches Format?\n- CSV\n- JSON'
  const listed = await view()!.list({ root })
  const row = 'value' in listed && listed.value.items.find(({ id }) => id === 'github-7')
  expect(row).toMatchObject({ handover: 'question', question })
  const answer = { value: { handover: 'question', question, title: 'Suche', branch: 's', number: 7 } }
  expect(await handover()!.asked({ root, id: 'github-7' })).toEqual(answer)
  expect(hand.mock.calls.map(([, { move }]) => move)).toEqual(['check'])
  for (const [labels, state] of [
    [['autopilot', 'autopilot:running'], 'running'],
    [[], null]
  ] as const) {
    hand.mockResolvedValueOnce({ value: { ...pull, platform: { ...pull.platform, labels: [...labels] } } })
    expect(await handover()!.asked({ root, id: 'github-7' })).toMatchObject({
      value: { handover: state, question: '' }
    })
  }
  expect(await handover()!.asked({ root, id: 'fremd' })).toEqual({ reason: 'missing' })
})

it('liest für mehrere Listen zur selben Zeit nur einmal je Sicht, danach erst wieder nach einer Änderung', async () => {
  const { view, sessions, core } = setup()
  const list = vi.spyOn(core.files, 'list')
  await Promise.all([view()!.list({ root }), view()!.list({ root }), sessions()!.places({ root })])
  const records = () => list.mock.calls.filter(([, folder]) => folder === '.minimap/pull-requests').length
  // Die Listen des Geräts teilen sich eine Lesung; die Orte liest der Kern ohne dessen Sicht.
  expect(records()).toBe(2)
  await view()!.list({ root })
  expect(records()).toBe(2)
  core.watcher.at(`${root}/.minimap/pull-requests`)!.touch('pr-csv.md')
  await view()!.list({ root })
  expect(records()).toBe(3)
})

it('fragt für eine Liste nicht je Zeile, welcher Branch wo liegt', async () => {
  const more = Object.fromEntries(
    Array.from({ length: 8 }, (_, at) => {
      const given = { title: 'Mehr ' + at, description: '', branch: 'csv', base: 'main', contextId: 'a' }
      const record = newRecord('mehr-' + at, { ...given, tickets: ['.scratch/export/issues/04-csv.md'] })
      return [`.minimap/pull-requests/mehr-${at}.md`, writeRecord(record)]
    })
  )
  const asked = async (files: Record<string, string>) => {
    const { view, git } = setup(null, files)
    const list = vi.spyOn(git.workflow, 'listWorktrees')
    const read = await view()!.list({ root })
    return { calls: list.mock.calls.length, rows: 'value' in read ? read.value.items.length : read }
  }
  const [few, many] = [await asked({}), await asked(more)]
  expect(many.rows).toBe(Number(few.rows) + 8)
  expect(many.calls).toBe(few.calls)
})

it('bietet nach dem Abschalten nichts mehr an', () => {
  const { view, sessions, handover, off } = setup()
  expect([view(), sessions(), handover()]).not.toContain(undefined)
  off()
  expect([view(), sessions(), handover()]).toEqual([undefined, undefined, undefined])
})

it('nennt Erledigtes für sich, die neuesten zuerst in Seiten, ohne GitHub und ohne etwas, das noch zu tun wäre', async () => {
  const day = (at: number) => new Date(Date.UTC(2026, 0, at)).toISOString()
  const more: Record<string, string> = {}
  for (let at = 1; at <= 30; at++) {
    const record = newRecord('alt-' + at, {
      ...{ title: 'Alt ' + at, description: '', branch: 'alt-' + at, base: 'main', tickets: [], contextId: 'a' }
    })
    const text = writeRecord({ ...record, stage: 'in-review', closed: true, merged: true, mergedAt: day(at) })
    more[`.minimap/pull-requests/alt-${at}.md`] = text
  }
  const { view, remote } = setup(null, more)
  const first = await view()!.past({ root, from: 0 })
  expect(first).toMatchObject({ value: { project: 'projekt', next: 30 } })
  const { items } = (first as Extract<typeof first, { value: unknown }>).value
  expect(items).toHaveLength(30)
  // `pr-alt` schrieb der Aufbau eben erst als übernommen.
  expect(items.slice(0, 3)).toMatchObject([
    { id: 'pr-alt' },
    { title: 'Alt 30', updatedAt: Date.parse(day(30)), done: 'merged' },
    { title: 'Alt 29' }
  ])
  expect(items.every(({ done, handover, ready, review }) => done && !handover && !ready && !review)).toBe(true)
  const rest = await view()!.past({ root, from: 30 })
  expect(rest).toHaveProperty('value.items.length', 1)
  expect(rest).not.toHaveProperty('value.next')
  const open = await view()!.list({ root })
  expect(open).toMatchObject({ value: { items: [{ id: 'pr-csv' }, { id: 'pr-ohne' }] } })
  for (const call of Object.values(remote)) expect(call).not.toHaveBeenCalled()
})

it('nennt zu jeder Zeile ihre Features: aus der Akte, sonst aus ihren Tickets, nur aus diesem Backlog', async () => {
  const record = newRecord('pr-mehr', {
    ...{ title: 'Mehr', description: '', branch: 'mehr', base: 'main', contextId: 'a' },
    tickets: [ticket]
  })
  const { view } = setup(null, {
    '.minimap/pull-requests/pr-mehr.md': writeRecord({ ...record, features: ['suche', 'karten'] }),
    '.minimap/pull-requests/pr-keins.md': writeRecord({ ...record, id: 'pr-keins', branch: 'keins', features: [] }),
    '.minimap/pull-requests/pr-fremd.md': writeRecord({
      ...{ ...record, id: 'pr-fremd', branch: 'fremd' },
      features: undefined as never,
      tickets: ['docs/anderswo/issues/01-a.md']
    })
  })
  const listed = await view()!.list({ root })
  const found = 'value' in listed ? listed.value.items.map(({ id, features }) => [id, features]) : []
  expect(Object.fromEntries(found)).toEqual({
    'pr-csv': ['export'],
    'pr-ohne': ['export'],
    'pr-mehr': ['suche', 'karten'],
    'pr-keins': undefined,
    'pr-fremd': undefined
  })
})
