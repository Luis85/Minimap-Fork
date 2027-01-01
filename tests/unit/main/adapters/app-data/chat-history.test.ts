/** Jeder Chat in eigenen Dateien (remote-control/375): Sichern, neu Schreiben und Löschen. Umzug: chat-first-move.test.ts. */
import { describe, expect, it, vi } from 'vitest'
import { APP_FILES } from '@src/main/ports/app-data'
import type { NativeEntry } from '@src/main/ports/native-history'
import { chatHistory } from '@src/main/adapters/app-data/chat-history'
import { chatName, idOf } from '@src/main/adapters/app-data/chat-text'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { memoryChatFiles, memoryHistory, savedChats } from '@tests/fakes/native-history'
import { answer, chat, entriesOf, older } from './native-history.testutil'

type Data = ReturnType<typeof nativeAppData>
const nameOf = (entry: NativeEntry) => chatName(idOf(entry))
const idFor = (entry: NativeEntry) => entry.conversation.snapshot.sessionId

/** So lang ist ein Ende hier schon lang: Danach entsteht der ganze Chat neu. */
const LONG = 2_000
/** Ein Profil mit diesen Chats im neuen Bestand; `written` nennt danach nur, was seitdem geschrieben wurde. */
function setup(entries: NativeEntry[]) {
  const data = nativeAppData()
  const update = vi.spyOn(data, 'update')
  let time = 0
  const error = vi.fn()
  const history = memoryHistory(data, { error }, { now: () => time, longEnd: LONG })
  expect(history.load()).toEqual({ value: [] })
  for (const entry of entries) expect(history.save(entry)).toEqual({ value: true })
  update.mockClear()
  const written = () =>
    [...new Set(update.mock.calls.map(([file]) => String(file)))]
      .filter((file) => file !== 'native-chats')
      .map((file) => file.replace('native-chats/', ''))
  return { data, update, history, error, written, pass: (ms: number) => (time += ms) }
}
const settled = () => new Promise((resolve) => setTimeout(resolve, 5))
const textIn = (data: Data, name: string): string => {
  const read = memoryChatFiles(data).read(name)
  return 'value' in read ? (read.value ?? '') : ''
}

describe('Sichern', () => {
  it('hängt nur an, was in diesem Chat neu ist, und liest danach alles wieder', () => {
    const entries = [chat(0, 30), chat(1, 3)]
    const { data, history, written } = setup(entries)
    answer(entries[0]!, 'neu')
    expect(history.save(entries[0]!)).toEqual({ value: true })
    expect(written()).toEqual([`${nameOf(entries[0]!)}.1.jsonl`])
    const end = textIn(data, written()[0]!)
    expect(end).toContain('neu')
    expect(end).not.toContain('Antwort')
    expect(end).not.toContain('Frage')
    expect(entriesOf(data)).toEqual(expect.arrayContaining(entries))
  })

  it('schreibt nichts, wenn sich nichts geändert hat', () => {
    const entry = chat(0, 3)
    const { history, written } = setup([entry])
    expect(history.save(entry)).toEqual({ value: true })
    expect(written()).toEqual([])
  })

  it('schreibt einen langen Chat neu, während es dort weitergeht, und verliert dabei nichts', async () => {
    const entry = chat(0, 6)
    const { data, history, written } = setup([entry])
    answer(entry, 'y'.repeat(LONG))
    history.save(entry)
    // Der ganze Chat ist noch unterwegs; Neues kommt schon an den anderen Platz.
    answer(entry, 'dazwischen')
    history.save(entry)
    expect(entriesOf(data)[0]).toEqual(entry)
    await settled()
    const name = nameOf(entry)
    expect(written()).toEqual([`${name}.1.jsonl`, `${name}.2.jsonl`, `${name}.json`])
    expect(textIn(data, `${name}.1.jsonl`)).toBe('')
    expect(textIn(data, `${name}.2.jsonl`)).toContain('dazwischen')
    expect(entriesOf(data)[0]).toEqual(entry)
  })

  it('beginnt damit nicht, solange dort ein Lauf arbeitet', async () => {
    const entry = chat(0, 2)
    const { history, written } = setup([entry])
    const { conversation } = entry
    const { snapshot } = conversation
    const config = { model: 'eins', effort: null, profile: 'workspace', cwd: '/repo' }
    conversation.snapshot = {
      ...snapshot,
      phase: 'active',
      runId: 'lauf',
      pending: [],
      config
    } as unknown as typeof snapshot
    answer(entry, 'y'.repeat(LONG))
    history.save(entry)
    await settled()
    expect(written()).toEqual([`${nameOf(entry)}.1.jsonl`])
    conversation.snapshot = { ...snapshot, sequence: conversation.snapshot.sequence }
    history.save(entry)
    await settled()
    expect(written()).toContain(`${nameOf(entry)}.json`)
  })

  it('versucht es nach einem Fehlschlag erst mit Abstand wieder, nennt ihn einmal und kürzt nichts', async () => {
    const entry = chat(0, 2)
    const { data, update, history, error, pass } = setup([entry])
    const whole = `native-chats/${nameOf(entry)}.json`
    const real = data.update.bind(data)
    update.mockRestore()
    let isFull = true
    let tries = 0
    data.update = (file, change) => {
      if (String(file) !== whole) return real(file, change)
      tries += 1
      return isFull ? { ok: false, reason: 'io' } : real(file, change)
    }
    const step = async () => {
      answer(entry, 'y'.repeat(LONG))
      expect(history.save(entry)).toEqual({ value: true })
      await settled()
      expect(entriesOf(data)[0]).toEqual(entry)
    }
    await step()
    await step()
    expect(tries).toBe(1)
    pass(10_000)
    await step()
    pass(10_000)
    await step()
    expect(tries).toBe(2)
    expect(error.mock.calls).toEqual([['native-chats.renew', 'storage']])
    isFull = false
    pass(20_000)
    await step()
    await step()
    // Beide Enden sind im ganzen Chat aufgegangen.
    expect(textIn(data, `${nameOf(entry)}.1.jsonl`) + textIn(data, `${nameOf(entry)}.2.jsonl`)).toBe('')
  })

  it('nennt eine gescheiterte Sicherung und behält, was schon gesichert ist', () => {
    const entry = chat(0, 2)
    const { data, update, history } = setup([entry])
    answer(entry, 'erst')
    history.save(entry)
    const before = structuredClone(entry)
    answer(entry, 'neu')
    update.mockReturnValueOnce({ ok: false, reason: 'io' })
    expect(history.save(entry)).toEqual({ reason: 'storage' })
    expect(entriesOf(data)[0]).toEqual(before)
    expect(history.save(entry)).toEqual({ value: true })
    expect(entriesOf(data)[0]).toEqual(entry)
  })
})

describe('eine kaputte Datei', () => {
  it('betrifft nur ihren Chat, steht mit Namen da und wird nie überschrieben', () => {
    const [broken, whole] = [chat(0, 2), chat(1, 2)]
    const { data } = setup([{ ...broken, title: 'Der „kaputte“ Chat' }, whole])
    const files = memoryChatFiles(data)
    const name = `${nameOf(broken)}.json`
    const text = files.read(name)
    if ('reason' in text) throw Error(text.reason)
    const half = text.value!.slice(0, 400)
    files.write(name, half)
    const history = memoryHistory(data)
    expect(history.load()).toEqual({ value: [whole] })
    expect(history.notices()).toEqual([
      { id: idOf(broken), environment: '/repo', name: 'Der „kaputte“ Chat', reason: 'corrupt' }
    ])
    expect(history.save(broken)).toEqual({ reason: 'storage' })
    expect(files.read(name)).toEqual({ value: half })
    expect(history.save(whole)).toEqual({ value: true })
  })

  it('einer neueren Fassung ist als solche genannt', () => {
    const { data } = setup([chat(0, 1)])
    memoryChatFiles(data).write(`${nameOf(chat(0, 1))}.json`, '{"format":2,"id":"x"}')
    const history = memoryHistory(data)
    expect(history.load()).toEqual({ value: [] })
    expect(history.notices()).toEqual([{ id: 'x', reason: 'unsupported-version' }])
  })

  it('ohne die ganze Datei ist der Chat beschädigt und nicht einfach fort', () => {
    const entry = chat(0, 2)
    const { data, history } = setup([entry])
    answer(entry, 'neu')
    history.save(entry)
    memoryChatFiles(data).remove(`${nameOf(entry)}.json`)
    const next = memoryHistory(data)
    expect(next.load()).toEqual({ value: [] })
    expect(next.notices()).toEqual([{ id: idOf(entry), reason: 'corrupt' }])
  })

  /** Ein Chat mit drei Zeilen im Ende: „eins“, „zwei“ und „drei“. */
  function lines() {
    const entry = chat(0, 2)
    const { data, history } = setup([entry])
    const states = ['eins', 'zwei', 'drei'].map((text) => {
      answer(entry, text)
      history.save(entry)
      return structuredClone(entry)
    })
    const files = memoryChatFiles(data)
    const name = `${nameOf(entry)}.1.jsonl`
    return { data, entry, states, files, name, rows: textIn(data, name).split('\n') }
  }
  it('mit einer Lücke im Ende: Der Chat gilt bis dahin, Minimap sagt es, und das Ende bleibt daneben liegen', () => {
    const { data, entry, states, files, name, rows } = lines()
    const text = rows.toSpliced(2, 1).join('\n')
    files.write(name, text)
    const history = memoryHistory(data)
    const read = history.load()
    expect(read).toEqual({ value: [states[0]] })
    expect(history.notices()).toEqual([{ id: idOf(entry), environment: '/repo', reason: 'incomplete' }])
    // Überschrieben ist noch nichts. Geht es weiter, gilt der neue Stand, und die Abschrift hat das Ende noch.
    expect(textIn(data, name)).toBe(text)
    const next = structuredClone(states[0]!)
    answer(next, 'danach')
    expect(history.save(next)).toEqual({ value: true })
    expect(entriesOf(data)).toEqual([next])
    expect(savedChats(data)).toContain('drei')
  })

  it('mit einer halben letzten Zeile: Sie war nie bestätigt, und die nächste steht nicht hinter ihr', () => {
    const { data, states, files, name, rows } = lines()
    files.write(name, rows.slice(0, 3).join('\n') + '\n' + rows[3]!.slice(0, 20))
    const history = memoryHistory(data)
    expect(history.load()).toEqual({ value: [states[1]] })
    expect(history.notices()).toEqual([])
    const next = structuredClone(states[1]!)
    answer(next, 'danach')
    expect(history.save(next)).toEqual({ value: true })
    expect(entriesOf(data)).toEqual([next])
  })

  it('mit einer Zeile, die keinen gültigen Chat ergibt: Was davor steht, bleibt', () => {
    const { data, states, files, name, rows } = lines()
    files.write(name, rows.toSpliced(2, 1, '{"n":3,"fields":{"title":7}}').join('\n'))
    const history = memoryHistory(data)
    expect(history.load()).toEqual({ value: [states[0]] })
    expect(history.notices()).toMatchObject([{ reason: 'incomplete' }])
    expect(savedChats(data)).toContain('drei')
  })

  it('mit einer Lücke, die sich nicht abschreiben lässt: Der Chat bleibt unberührt', () => {
    const { data, entry, states, files, name, rows } = lines()
    const text = rows.toSpliced(2, 1).join('\n')
    files.write(name, text)
    const write = data.update
    data.update = () => ({ ok: false, reason: 'io' })
    const history = memoryHistory(data)
    expect(history.load()).toEqual({ value: [] })
    data.update = write
    expect(history.notices()).toMatchObject([{ id: idOf(entry), reason: 'corrupt' }])
    expect(history.save(states[2]!)).toEqual({ reason: 'storage' })
    expect(textIn(data, name)).toBe(text)
  })

  it('mit einem Eintrag, den erst eine neuere Fassung kennt: Der Chat bleibt unberührt und nennt den Grund', () => {
    const { data, entry, states, files, name, rows } = lines()
    const text = rows.toSpliced(4, 1, '{"n":5,"neueArt":true}', '').join('\n')
    files.write(name, text)
    const history = memoryHistory(data)
    expect(history.load()).toEqual({ value: [] })
    expect(history.notices()).toEqual([
      { id: idOf(entry), environment: '/repo', name: 'Frage 0', reason: 'unsupported-version' }
    ])
    expect(history.save(states[2]!)).toEqual({ reason: 'storage' })
    expect(textIn(data, name)).toBe(text)
  })

  it.each([
    ['fehlt', (files: ReturnType<typeof memoryChatFiles>) => files.remove('stand.json')],
    ['ist kaputt', (files: ReturnType<typeof memoryChatFiles>) => files.write('stand.json', '{')]
  ])('der Stand %s: Die Chats gelten, aus dem alten Bestand kommt nur auf Wunsch etwas', async (_name, damage) => {
    const data = nativeAppData()
    const entries = [chat(0, 2), chat(1, 2)]
    older(data, entries)
    const first = memoryHistory(data)
    first.load()
    first.remove([idFor(entries[1]!)])
    await settled()
    // Das alte Löschen ist mit dem Stand vergessen: Eine Sicherung hätte den Chat noch.
    older(data, entries)
    damage(memoryChatFiles(data))
    const history = memoryHistory(data)
    expect(history.load()).toEqual({ value: [entries[0]] })
    expect(history.notices()).toEqual([{ reason: 'unsure' }])
    expect(memoryHistory(data).load()).toEqual({ value: [entries[0]] })
    expect(history.adopt()).toEqual({ value: true })
    expect(history.notices()).toEqual([{ reason: 'next-start' }])
    const next = memoryHistory(data)
    const read = next.load()
    expect('value' in read && read.value).toEqual(expect.arrayContaining(entries))
    expect(next.notices()).toEqual([])
  })
})

describe('Löschen', () => {
  it('nimmt Chats zusammen heraus, auch aus dem alten Bestand, und sie kommen nicht wieder', async () => {
    const data = nativeAppData()
    const entries = [chat(0, 2, 'geheim'), chat(1, 2)]
    older(data, entries)
    const history = memoryHistory(data)
    history.load()
    expect(history.remove([idFor(entries[0]!)])).toEqual({ value: true })
    await settled()
    expect(savedChats(data)).not.toContain('geheim')
    expect(JSON.stringify(data.read(APP_FILES.nativeSessions))).not.toContain('geheim')
    expect(entriesOf(data)).toEqual([entries[1]])
  })

  it('sagt, wenn im alten Bestand eine Kopie blieb, und holt es beim nächsten Start nach', async () => {
    const entries = [chat(0, 2, 'geheim'), chat(1, 2)]
    const data = nativeAppData()
    older(data, entries)
    const files = memoryChatFiles(data)
    const locked = { ...files, old: { ...files.old, drop: async () => ({ reason: 'storage' }) as const } }
    const history = chatHistory(data, locked)
    history.load()
    history.remove([idFor(entries[0]!)])
    await settled()
    expect(history.notices()).toEqual([{ reason: 'copy-left' }])
    const next = chatHistory(data, files)
    expect(next.load()).toEqual({ value: [entries[1]] })
    await settled()
    expect(next.notices()).toEqual([])
    expect(JSON.stringify(data.read(APP_FILES.nativeSessions))).not.toContain('geheim')
  })

  it('gilt schon, wenn Minimap danach gleich abbricht, auch neben einer älteren App', () => {
    const data = nativeAppData()
    const entries = [chat(0, 2), chat(1, 2)]
    older(data, entries)
    const history = memoryHistory(data)
    history.load()
    // Nur der Stand kommt noch auf die Platte.
    const write = data.update
    data.update = (file, change) =>
      String(file).endsWith('stand.json') ? write(file, change) : { ok: false, reason: 'io' }
    expect(history.remove([idFor(entries[0]!)])).toEqual({ value: true })
    data.update = write
    // Eine ältere App liest den alten Bestand noch und schreibt ihn neu.
    answer(entries[1]!, 'dort')
    older(data, entries)
    expect(entriesOf(data)).toEqual([entries[1]])
  })

  it('scheitert ganz, wenn sich der Stand nicht schreiben lässt', () => {
    const entries = [chat(0, 2), chat(1, 2)]
    const { data, update, history } = setup(entries)
    update.mockReturnValueOnce({ ok: false, reason: 'io' })
    expect(history.remove(entries.map(idFor))).toEqual({ reason: 'storage' })
    expect(entriesOf(data)).toHaveLength(2)
  })

  it('hält eine neue ganze Fassung auf, die gerade noch geschrieben wird', async () => {
    const entry = chat(0, 2)
    const { data, history, pass } = setup([entry])
    pass(10_000)
    answer(entry, 'y'.repeat(300_000))
    history.save(entry)
    history.remove([idFor(entry)])
    await settled()
    expect(savedChats(data)).not.toContain('yyy')
    expect(entriesOf(data)).toEqual([])
  })

  it('dieselbe Kennung gilt erst wieder, wenn vom gelöschten nichts mehr daliegt', async () => {
    const data = nativeAppData()
    const [entry, other] = [chat(0, 2, 'geheim'), chat(1, 2)]
    older(data, [entry, other])
    const history = memoryHistory(data)
    const again = chat(0, 1, 'neu')
    let isStuck = true
    // Auch mitten im Aufräumen der übrigen Bestände.
    const early: unknown[] = []
    history.clearRest(async () => (early.push(history.save(again)), isStuck ? ['held-messages'] : []))
    history.load()
    history.remove([idFor(entry)])
    early.push(history.save(again))
    await settled()
    early.push(history.save(again))
    expect(new Set(early.map((one) => JSON.stringify(one)))).toEqual(new Set([JSON.stringify({ reason: 'storage' })]))
    expect(history.fateOf(idFor(entry))).toBe('deleted')
    isStuck = false
    // Das nächste Löschen räumt auch den Rest von vorher.
    history.remove([idFor(other)])
    await settled()
    expect(history.save(again)).toEqual({ value: true })
    expect(history.fateOf(idFor(entry))).toBeUndefined()
    expect(JSON.stringify(data.read(APP_FILES.nativeSessions))).not.toContain('geheim')
    expect(entriesOf(data)).toEqual([again])
  })

  it('räumt je Chat einmal nach, was eine Fassung liegen ließ, die nur die Chats selbst löschte', async () => {
    const { data, history } = setup([chat(0, 2), chat(1, 2)])
    const [id, later] = [idFor(chat(0, 2)), idFor(chat(1, 2))]
    history.clearRest(async () => [])
    // Diesen räumte schon diese Fassung ganz; der andere geht danach auf einem Rückweg.
    history.remove([id])
    await settled()
    const files = memoryChatFiles(data)
    const read = files.read('stand.json')
    const before = JSON.parse('value' in read ? read.value! : '')
    files.write('stand.json', JSON.stringify({ ...before, gone: [id, later], leaving: [] }))
    const cleared: string[] = []
    for (let start = 0; start < 2; start++) {
      const next = memoryHistory(data)
      next.clearRest(async (chats) => (cleared.push(...chats.keys()), []))
      next.load()
      await settled()
    }
    // Je Hälfte einmal, beim zweiten Start nicht mehr.
    expect(cleared).toEqual([later, later])
  })

  it('räumt die Wahl des Nutzers erst auf, wenn der alte Bestand den Chat nicht mehr nennt', async () => {
    const data = nativeAppData()
    const entry = chat(0, 2)
    older(data, [entry, chat(1, 2)])
    const files = memoryChatFiles(data)
    const order: string[] = []
    let isStuck = true
    const drop: typeof files.old.drop = async (ids) => {
      order.push('drop')
      return isStuck ? { reason: 'storage' } : files.old.drop(ids)
    }
    const opened = () => {
      const history = chatHistory(data, { ...files, old: { ...files.old, drop } })
      history.clearRest(async (_chats, part) => (order.push(part), []))
      history.load()
      return history
    }
    opened().remove([idFor(entry)])
    await settled()
    expect(order).toEqual(['first', 'drop'])
    isStuck = false
    opened()
    await settled()
    expect(order).toEqual(['first', 'drop', 'first', 'drop', 'last'])
  })
})
