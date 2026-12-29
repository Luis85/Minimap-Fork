/** Eine ältere App arbeitete nach dem Umzug am alten Bestand weiter (remote-control/375, kritisch): Nichts geht verloren. */
import { describe, expect, it } from 'vitest'
import { APP_FILES } from '@src/main/ports/app-data'
import type { NativeEntry } from '@src/main/ports/native-history'
import { chatHistory } from '@src/main/adapters/app-data/chat-history'
import { chatName, idOf, wholeName } from '@src/main/adapters/app-data/chat-text'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { memoryChatFiles, memoryHistory, savedChats } from '@tests/fakes/native-history'
import { answer, chat, lastTexts } from './native-history.testutil'

type Data = ReturnType<typeof nativeAppData>
const idFor = (entry: NativeEntry) => entry.conversation.snapshot.sessionId

/** Der alte Bestand, wie ihn die vorige App schrieb. */
function older(data: Data, entries: readonly NativeEntry[]): void {
  data.update(APP_FILES.nativeSessions, () => ({ format: 1, entries: [...entries] }))
}
function entriesOf(data: Data, log?: { error: (event: string) => void }): NativeEntry[] {
  const read = memoryHistory(data, log).load()
  if ('reason' in read) throw Error(read.reason)
  return read.value
}
const settled = () => new Promise((resolve) => setTimeout(resolve, 5))

function moved(entries: NativeEntry[]) {
  const data = nativeAppData()
  older(data, entries)
  const history = memoryHistory(data)
  history.load()
  return { data, history }
}

describe('nach einer älteren App', () => {
  it('gilt, was dort weiterging oder neu entstand; was dort fehlt, bleibt', () => {
    const [grown, missing] = [chat(0, 2), chat(1, 2)]
    const { data } = moved([missing])
    older(data, [grown])
    expect(entriesOf(data)).toEqual(expect.arrayContaining([grown, missing]))
    answer(grown, 'dort')
    older(data, [grown])
    expect(entriesOf(data)).toEqual(expect.arrayContaining([grown, missing]))
    expect(entriesOf(data)).toEqual(expect.arrayContaining([grown, missing]))
  })

  it('bleibt, was nur hier weiterging', () => {
    const entries = [chat(0, 2), chat(1, 2)]
    const { data, history } = moved(entries)
    const here = structuredClone(entries[0]!)
    answer(here, 'hier')
    history.save(here)
    answer(entries[1]!, 'dort')
    older(data, entries)
    expect(entriesOf(data)).toEqual(expect.arrayContaining([here, entries[1]]))
  })

  it('kommt ein hier gelöschter Chat nie zurück, auch wenn sie ihn dort wieder hineinschreibt', async () => {
    const entries = [chat(0, 2, 'geheim'), chat(1, 2)]
    const { data, history } = moved(entries)
    history.remove([idFor(entries[0]!)])
    await settled()
    older(data, entries)
    expect(entriesOf(data)).toEqual([entries[1]])
    await settled()
    expect(JSON.stringify(data.read(APP_FILES.nativeSessions))).not.toContain('geheim')
    older(data, entries)
    expect(entriesOf(data)).toEqual([entries[1]])
  })

  it('ging ein Chat auf beiden Seiten weiter, bleibt der von hier; der andere liegt daneben, und Minimap sagt es', () => {
    const entry = chat(0, 2)
    const { data, history } = moved([entry])
    const here = structuredClone(entry)
    answer(here, 'hier')
    history.save(here)
    const old = structuredClone(entry)
    answer(old, 'dort')
    answer(old, 'dort')
    older(data, [old])
    const next = memoryHistory(data)
    const read = next.load()
    expect('value' in read && lastTexts(read.value[0]).at(-1)).toBe('hier')
    expect(next.notices()).toEqual([{ id: idOf(entry), environment: '/repo', reason: 'two-versions' }])
    // Beide Fassungen sind noch da, und beim nächsten Start ist nichts mehr zu melden.
    expect(savedChats(data)).toContain('dort')
    const later = memoryHistory(data)
    later.load()
    expect(later.notices()).toEqual([])
  })

  it('überschreibt ein kürzerer Stand von dort nie einen längeren von hier', () => {
    const entry = chat(0, 6)
    const { data } = moved([entry])
    // Etwa eine zurückgespielte Sicherung: weniger Runden, aber geändert.
    const old = chat(0, 2, 'anders')
    older(data, [old])
    const next = memoryHistory(data)
    expect(next.load()).toEqual({ value: [entry] })
    expect(next.notices()).toEqual([{ id: idOf(entry), environment: '/repo', reason: 'two-versions' }])
    expect(savedChats(data)).toContain('anders')
    expect(entriesOf(data)).toEqual([entry])
  })

  it('hebt auf, was ein weitergeführter Stand von dort hier ersetzt', () => {
    const entry = { ...chat(0, 2), title: 'Titel von hier' }
    const { data } = moved([entry])
    const old = structuredClone(entry)
    old.title = 'Titel von dort'
    answer(old, 'dort')
    older(data, [old])
    expect(entriesOf(data)).toEqual([old])
    expect(savedChats(data)).toContain('Titel von hier')
  })

  it('hält gleich lange, aber verschiedene Stände nicht für denselben', () => {
    const entry = chat(0, 2)
    const { data, history } = moved([entry])
    const [here, old] = [structuredClone(entry), structuredClone(entry)]
    answer(here, 'hier')
    history.save(here)
    answer(old, 'dort')
    older(data, [old])
    const next = memoryHistory(data)
    expect(next.load()).toEqual({ value: [here] })
    expect(next.notices()).toEqual([{ id: idOf(entry), environment: '/repo', reason: 'two-versions' }])
    expect(savedChats(data)).toContain('dort')
  })
})

/** Ein umgezogener Chat, an dem danach die ältere App etwas ändert. */
function changedThere(change: (old: NativeEntry) => void, here?: (mine: NativeEntry) => void) {
  const data = nativeAppData()
  const entry: NativeEntry = { ...chat(0, 2), allowsAll: true }
  older(data, [entry])
  const history = memoryHistory(data)
  history.load()
  if (here) {
    const mine = structuredClone(entry)
    here(mine)
    expect(history.save(mine)).toEqual({ value: true })
  }
  const old = structuredClone(entry)
  change(old)
  older(data, [old])
  return { data, entry, old }
}

describe('ändert die ältere App etwas anderes als Nachrichten', () => {
  it.each<[string, (old: NativeEntry) => void]>([
    ['einen Entwurf', (old) => (old.draft = { revision: 'r', text: 'dort', quote: '', items: [], references: [] })],
    ['„Alles erlauben“', (old) => delete old.allowsAll],
    ['den Ordner', (old) => Object.assign(old, { environment: '/anders', cwd: '/anders' })]
  ])('gilt auch das: %s', (_name, change) => {
    const { data, old } = changedThere(change)
    expect(entriesOf(data)).toEqual([old])
    // Und der Stand, den es ersetzt, ist noch da.
    expect(savedChats(data).split('"through":0').length).toBeGreaterThan(1)
  })

  it('und ging es hier weiter, sagt Minimap es und hebt den anderen Stand auf', () => {
    const { data } = changedThere(
      (old) => (old.draft = { revision: 'r', text: 'Entwurf dort', quote: '', items: [], references: [] }),
      (mine) => answer(mine, 'hier')
    )
    const next = memoryHistory(data)
    const read = next.load()
    expect('value' in read && lastTexts(read.value[0]).at(-1)).toBe('hier')
    expect(next.notices()).toMatchObject([{ reason: 'two-versions' }])
    expect(savedChats(data)).toContain('Entwurf dort')
  })

  it('„Alles erlauben“, dort zurückgenommen, gilt auch hier nicht weiter', () => {
    const { data } = changedThere(
      (old) => {
        delete old.allowsAll
        answer(old, 'dort')
      },
      (mine) => answer(mine, 'hier')
    )
    for (const _start of [1, 2]) {
      const [entry] = entriesOf(data)
      expect(lastTexts(entry).at(-1)).toBe('hier')
      expect(entry).not.toHaveProperty('allowsAll')
    }
  })
})

describe('legt der Nutzer eine ältere Kopie zurück', () => {
  const rights = { allowsAll: true, allowedBy: 'telefon' } as const
  /** Umgezogen mit `there`, danach hier zu `here` geändert, dann liegt wieder die Kopie von damals da, neu geschrieben. */
  function putBack(there: Partial<NativeEntry>, here: Partial<NativeEntry>) {
    const entry: NativeEntry = { ...chat(0, 2), title: 'Alter Name', ...there }
    const { data, history: first } = moved([entry])
    const mine: NativeEntry = { ...chat(0, 2), title: 'Neuer Name', ...here }
    // Wie nach `chats:zurueck`: Beide Seiten kennen den neuen Stand.
    expect(first.save(mine)).toEqual({ value: true })
    older(data, [mine])
    expect(entriesOf(data)).toEqual([mine])
    older(data, [entry])
    const history = memoryHistory(data)
    const read = history.load()
    if ('reason' in read) throw Error(read.reason)
    return { data, entry: read.value[0]!, notices: history.notices() }
  }

  it('gilt ihr Name wieder, Minimap sagt es, und der bisherige Stand liegt daneben', () => {
    const { data, entry, notices } = putBack({}, {})
    expect(entry.title).toBe('Alter Name')
    expect(notices).toEqual([{ id: idOf(entry), environment: '/repo', name: 'Neuer Name', reason: 'older-state' }])
    expect(savedChats(data)).toContain('Neuer Name')
    // Nur einmal, nicht bei jedem Start.
    const later = memoryHistory(data)
    later.load()
    expect(later.notices()).toEqual([])
  })

  it.each<[string, Partial<NativeEntry>, Partial<NativeEntry>]>([
    ['inzwischen zurückgenommen', rights, {}],
    ['inzwischen von einem anderen Gerät erteilt', rights, { ...rights, allowedBy: 'tablet' }],
    ['erst danach erteilt', {}, rights]
  ])('gilt „Alles erlauben“ nicht: %s', (_name, there, here) => {
    const { data, entry } = putBack(there, here)
    expect(entry).not.toHaveProperty('allowsAll')
    expect(entry).not.toHaveProperty('allowedBy')
    expect(entriesOf(data)[0]).not.toHaveProperty('allowsAll')
  })

  it('gilt „Alles erlauben“ weiter, wenn es auf beiden Seiten galt', () => {
    expect(putBack(rights, rights).entry).toMatchObject(rights)
  })
})

/** Genau ein Schritt scheitert: bevor er etwas tat oder erst, nachdem er es tat, etwa beim Umbenennen. */
function failingAt(files: ReturnType<typeof memoryChatFiles>, stop: number, way: 'vorher' | 'nachher') {
  let steps = 0
  const flaky =
    <In extends unknown[], Out extends object>(run: (...args: In) => Out) =>
    (...args: In): Out | { reason: 'storage' } => {
      steps += 1
      if (steps !== stop) return run(...args)
      if (way === 'nachher') run(...args)
      return { reason: 'storage' }
    }
  return {
    files: { ...files, read: flaky(files.read), write: flaky(files.write), remove: flaky(files.remove) },
    steps: () => steps
  }
}
/** Sendet zwei Nachrichten und nennt die, deren Sicherung bestätigt ist. */
function confirmed(history: ReturnType<typeof chatHistory>): string[] {
  const read = history.load()
  const entry = 'value' in read ? read.value[0] : undefined
  if (!entry) return []
  return ['Nachricht eins', 'Nachricht zwei'].filter((text) => {
    answer(entry, text)
    return 'value' in history.save(entry)
  })
}

it.each(['vorher', 'nachher'] as const)(
  'scheitert der Abgleich an irgendeiner Stelle (%s), bleibt danach jede bestätigte Nachricht',
  (way) => {
    for (let stop = 1, isLast = false; !isLast; stop += 1) {
      const { data } = changedThere((old) => answer(old, 'dort'))
      const failing = failingAt(memoryChatFiles(data), stop, way)
      const said = confirmed(chatHistory(data, failing.files))
      const later = lastTexts(entriesOf(data)[0])
      // Eine nicht gesicherte Nachricht darf mit der nächsten kommen, eine bestätigte nie fehlen.
      expect(later, `Schritt ${stop}`).toEqual(expect.arrayContaining(said))
      expect(later.includes('dort') || savedChats(data).includes('dort'), `Schritt ${stop}`).toBe(true)
      isLast = failing.steps() < stop
    }
  }
)

it('ließ sich der Abgleich nur nicht vermerken, sagt der nächste Start nichts Falsches', () => {
  const { data } = changedThere((old) => answer(old, 'dort'))
  const files = memoryChatFiles(data)
  const history = chatHistory(data, {
    ...files,
    write: (name, text) => (name === 'stand.json' ? { reason: 'storage' } : files.write(name, text))
  })
  const read = history.load()
  if ('reason' in read) throw Error(read.reason)
  expect(history.notices()).toEqual([{ reason: 'not-imported' }])
  const entry = read.value[0]!
  answer(entry, 'hier')
  expect(history.save(entry)).toEqual({ value: true })
  const next = memoryHistory(data)
  expect(next.load()).toEqual({ value: [entry] })
  expect(next.notices()).toEqual([])
})

it('ist ein Chat hier beschädigt, kommt, was dort weiterging, sobald er wieder zu lesen ist', () => {
  const { data, entry, old } = changedThere((one) => answer(one, 'dort'))
  const files = memoryChatFiles(data)
  const name = wholeName(chatName(idOf(entry)))
  const read = files.read(name)
  if ('reason' in read) throw Error(read.reason)
  files.write(name, read.value!.slice(0, 200))
  expect(entriesOf(data)).toEqual([])
  files.write(name, read.value!)
  expect(entriesOf(data)).toEqual([old])
})

it('fehlt die Datei eines Chats, sagt Minimap es und holt ihn aus dem alten Bestand', () => {
  const { data, entry } = changedThere(() => undefined)
  memoryChatFiles(data).remove(wholeName(chatName(idOf(entry))))
  const { allowsAll: _all, ...back } = entry
  const next = memoryHistory(data)
  expect(next.load()).toEqual({ value: [back] })
  expect(next.notices()).toEqual([{ id: idOf(entry), environment: '/repo', reason: 'incomplete' }])
  const later = memoryHistory(data)
  expect(later.load()).toEqual({ value: [back] })
  expect(later.notices()).toEqual([])
})

describe('fehlt ein Chat hier, bringt der alte Bestand kein Recht mit', () => {
  const rights = { allowsAll: true, allowedBy: 'telefon' } as const
  const full = { model: 'm', effort: null, profile: 'full' } as const
  const ways: [string, (data: Data) => void][] = [
    ['seine Dateien sind weg', () => undefined],
    [
      'auch stand.json, und der Nutzer übernimmt',
      (data) => {
        memoryChatFiles(data).remove('stand.json')
        const history = memoryHistory(data)
        history.load()
        expect(history.adopt()).toEqual({ value: true })
      }
    ]
  ]
  /** Umgezogen mit diesen Angaben; dann fehlen die Dateien des ersten von zwei Chats. */
  function lost(entry: NativeEntry, then: (data: Data) => void): NativeEntry[] {
    const { data } = moved([entry, chat(1, 2)])
    memoryChatFiles(data).remove(wholeName(chatName(idOf(entry))))
    then(data)
    entriesOf(data)
    return entriesOf(data).filter((one) => idOf(one) === idOf(entry))
  }

  it.each(ways)('weder „Alles erlauben“ noch den Zugriff ohne Freigaben: %s', (_name, then) => {
    const [entry] = lost({ ...chat(0, 2), ...rights, ownerOptions: full }, then)
    expect(entry).toMatchObject({ ownerOptions: { ...full, profile: 'read-only' } })
    expect(entry).not.toHaveProperty('allowsAll')
    expect(entry).not.toHaveProperty('allowedBy')
    expect(lastTexts(entry)).toEqual(lastTexts(chat(0, 2)))
  })

  it.each(ways)('auch nicht aus dem letzten Lauf: %s', (_name, then) => {
    const entry = chat(0, 2)
    const { snapshot } = entry.conversation
    const config = { ...full, cwd: '/repo' }
    entry.conversation.snapshot = {
      ...snapshot,
      lastRun: { runId: 'lauf-1', config, result: { kind: 'completed' } }
    } as never
    expect(lost(entry, then)).toMatchObject([{ ownerOptions: { ...full, profile: 'read-only' } }])
  })

  it.each(ways)('eine engere Wahl bleibt: %s', (_name, then) => {
    const ownerOptions = { ...full, profile: 'approval' as const }
    expect(lost({ ...chat(0, 2), ownerOptions }, then)).toMatchObject([{ ownerOptions }])
  })
})

it('steht er auch dort nicht mehr, sagt Minimap es bei jedem Start', () => {
  const { data, entry } = changedThere(() => undefined)
  memoryChatFiles(data).remove(wholeName(chatName(idOf(entry))))
  older(data, [])
  for (const _start of [1, 2]) {
    const next = memoryHistory(data)
    expect(next.load()).toEqual({ value: [] })
    expect(next.notices()).toEqual([{ id: idOf(entry), reason: 'corrupt' }])
  }
})

it('gelingt der erste Umzug nicht, sagt Minimap es', () => {
  const data = nativeAppData()
  older(data, [chat(0, 2)])
  const files = memoryChatFiles(data)
  const history = chatHistory(data, { ...files, write: () => ({ reason: 'storage' }) })
  expect(history.load()).toEqual({ value: [chat(0, 2)] })
  expect(history.notices()).toEqual([{ reason: 'not-moved' }])
})

it('ohne früheren Abgleich liegt ein anderer Entwurf von dort daneben, und Minimap sagt es', () => {
  const { data } = changedThere(
    (old) => (old.draft = { revision: 'r', text: 'Entwurf dort', quote: '', items: [], references: [] })
  )
  memoryChatFiles(data).remove('stand.json')
  const history = memoryHistory(data)
  history.load()
  history.adopt()
  const next = memoryHistory(data)
  next.load()
  expect(next.notices()).toMatchObject([{ reason: 'two-versions' }])
  expect(savedChats(data)).toContain('Entwurf dort')
})

it.each(['vorher', 'nachher'])('gilt ein Löschen als gescheitert (%s), bleibt der Chat und was danach kommt', (way) => {
  const { data, entry } = changedThere(() => undefined)
  const files = memoryChatFiles(data)
  let failing = 0
  const history = chatHistory(data, {
    ...files,
    write(name, text) {
      if (name !== 'stand.json' || failing <= 0) return files.write(name, text)
      failing -= 1
      if (way === 'nachher') files.write(name, text)
      return { reason: 'storage' }
    }
  })
  history.load()
  // Auch das Zurückschreiben scheitert zunächst: Solange der Stand offen ist, gilt keine Nachricht als gesichert.
  failing = 3
  expect(history.remove([idFor(entry)])).toEqual({ reason: 'storage' })
  expect(history.fateOf(idOf(entry))).toBeUndefined()
  answer(entry, 'danach')
  expect(history.save(entry)).toEqual({ reason: 'storage' })
  expect(history.save(entry)).toEqual({ value: true })
  expect(entriesOf(data)).toEqual([entry])
})

it.each(['vor', 'nach'])('was %s dem Übernehmen gelöscht wird, kommt danach nicht zurück', async (when) => {
  const data = nativeAppData()
  const entries = [chat(0, 2, 'geheim'), chat(1, 2)]
  older(data, entries)
  memoryHistory(data).load()
  memoryChatFiles(data).remove('stand.json')
  const history = memoryHistory(data)
  history.load()
  if (when === 'nach') history.adopt()
  expect(history.remove([idFor(entries[0]!)])).toEqual({ value: true })
  if (when === 'vor') history.adopt()
  await settled()
  expect(entriesOf(data)).toEqual([entries[1]])
  await settled()
  expect(JSON.stringify(data.read(APP_FILES.nativeSessions))).not.toContain('geheim')
})

it('ließ sich der Bestand nicht lesen, schreibt auch danach nichts über ihn', () => {
  const data = nativeAppData()
  older(data, [chat(0, 2)])
  memoryHistory(data).load()
  memoryChatFiles(data).write('stand.json', '{"format":2}')
  const before = savedChats(data)
  const history = memoryHistory(data)
  expect(history.load()).toEqual({ reason: 'unsupported-version' })
  expect(history.save(chat(1, 1))).toEqual({ reason: 'unsupported-version' })
  expect(history.remove([idFor(chat(0, 2))])).toEqual({ reason: 'unsupported-version' })
  expect(savedChats(data)).toBe(before)
})

it('ohne früheren Abgleich gilt eine dort zurückgenommene Erlaubnis nach dem Übernehmen auch hier', () => {
  const { data } = changedThere((old) => delete old.allowsAll)
  memoryChatFiles(data).remove('stand.json')
  const history = memoryHistory(data)
  history.load()
  expect(history.adopt()).toEqual({ value: true })
  expect(entriesOf(data)[0]).not.toHaveProperty('allowsAll')
})

it('behält im Stand auch Angaben, die eine neuere Fassung ergänzte', () => {
  const data = nativeAppData()
  const [first, second] = [chat(0, 2), chat(1, 2)]
  older(data, [first, second])
  memoryHistory(data).load()
  const files = memoryChatFiles(data)
  const read = files.read('stand.json')
  if ('reason' in read) throw Error(read.reason)
  files.write('stand.json', JSON.stringify({ ...JSON.parse(read.value!), loeschen: ['x'] }))
  answer(second, 'dort')
  older(data, [first, second])
  const history = memoryHistory(data)
  history.load()
  history.remove([idFor(first)])
  const after = files.read('stand.json')
  expect('value' in after && JSON.parse(after.value!)).toMatchObject({ loeschen: ['x'], gone: [idFor(first)] })
})

it('überschreibt einen kaputten Stand erst, wenn eine Abschrift davon liegt', () => {
  const data = nativeAppData()
  const [first, second] = [chat(0, 2), chat(1, 2)]
  older(data, [first, second])
  memoryHistory(data).load()
  const files = memoryChatFiles(data)
  const broken = `{"gone":["${idFor(first)}"]`
  files.write('stand.json', broken)
  let isFull = true
  const write: typeof files.write = (name, text) =>
    isFull && name.endsWith('.defekt') ? { reason: 'storage' } : files.write(name, text)
  const history = chatHistory(data, { ...files, write })
  expect(history.load()).toHaveProperty('value')
  expect(history.remove([idFor(second)])).toEqual({ reason: 'storage' })
  expect(history.adopt()).toEqual({ reason: 'storage' })
  expect(files.read('stand.json')).toEqual({ value: broken })
  // Der Chat selbst lässt sich weiter sichern.
  expect(history.save(first)).toEqual({ value: true })
  isFull = false
  expect(history.remove([idFor(second)])).toEqual({ value: true })
  expect(savedChats(data)).toContain(broken)
})
