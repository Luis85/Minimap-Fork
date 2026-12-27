import { deferred } from '@tests/support/deferred'
import { describe, it, expect, vi } from 'vitest'
import type { SessionLocation, SessionStatus } from '@src/shared/session'
import { absolutePath } from '@src/shared/brands'
import { sid } from '@tests/fakes/session-id'
import { terminalAccess } from '@src/main/device-sessions/terminal'
import { nativeComputer, page } from './native-computer'

/** Ein Anbieter nur aus Daten, dessen Sessions anders als bei Claude Code als *Terminal* in der Liste stehen. */
vi.mock('@src/shared/rename/prompt-patterns', async (original) => {
  const module = await original<typeof import('@src/shared/rename/prompt-patterns')>()
  const own = { ...module.claudePrompt, listedAs: 'terminal' }
  return { ...module, promptPatterns: { ...module.promptPatterns, eigen: own } }
})

/** Ein verbundenes Terminal, dessen Eingabe, Lauf und Verbindung der Test ändert. */
function connected(first: SessionStatus = 'free', providerId?: string, location: SessionLocation = 'background') {
  const environment = { path: absolutePath('/repo'), name: 'Repo' }
  const owner = page(1)
  const state = {
    attached: true,
    value: '',
    status: first,
    identity: 'eins',
    owner,
    revision: 0,
    runningSince: undefined as number | undefined,
    writer: true,
    allowed: true,
    changing: false,
    typing: false,
    footer: 'Dauer: 1 s',
    prompt: '❯ '
  }
  const screen = async () => {
    const line = '─'.repeat(30)
    return {
      rows: [line, state.prompt + state.value, line, state.footer].map((text) => ({ text, solid: text })),
      cursorRow: 1,
      cursorColumn: 2 + state.value.length
    }
  }
  const pasted = deferred<void>()
  const write = vi.fn((data: string) => {
    state.revision++
    pasted.resolve()
    state.value = data === '\r' ? '' : data.slice(6, -6)
    return true
  })
  const checking = vi.fn<() => void>()
  const listed = async () => {
    await Promise.resolve()
    checking()
    return { location, status: state.status, runningSince: state.runningSince }
  }
  const readOnly = { sequence: 0, status: 'free' as const, writable: false, turns: [] }
  const { sources } = nativeComputer()
  sources.registry = { environmentPages: () => [{ page: state.owner, environment }] }
  sources.permitted = () => state.allowed
  Object.assign(sources.list, { listedNow: listed, listedAfresh: listed })
  Object.assign(sources.terminals, {
    terminalOwner: () => (state.attached ? state.owner : undefined),
    terminalForInput: () => ({ identity: state.identity, screen, write }),
    inputRevision: () => state.revision,
    currentWriter: () => state.writer,
    isChanging: () => state.changing,
    beginPrompt: () => {
      if (state.typing) return false
      state.typing = true
      return true
    },
    endPrompt: () => {
      state.typing = false
    }
  })
  const terminal = terminalAccess(sources, async () => readOnly)
  const device = (id = 'a') =>
    terminal({ id: sid(id), providerId, cwd: '/repo', archived: false, lastActivity: 1 }, environment, () => true)
  return { access: device(), device, state, write, checking, readOnly, pasted: pasted.promise }
}

it('sendet nur an die noch geöffnete Eingabe und lehnt Befehle und doppelte Eingaben ab', async () => {
  const { access, state, write, readOnly } = connected()
  const shown = await access.read()
  expect(shown?.writable).toBe(true)
  expect(await access.send('/exit', shown!.sequence)).toEqual({ reason: 'command' })
  expect(await access.send('Weiter', shown!.sequence)).toEqual({ value: true })
  expect(await access.send('Weiter', shown!.sequence)).toEqual({ reason: 'changed' })
  const next = await access.read()
  state.value = 'Lokal'
  expect(await access.act({ id: 'a', decision: 'key', key: 'enter', sequence: next!.sequence })).toEqual({
    reason: 'changed'
  })
  const updated = await access.read()
  expect(await access.act({ id: 'a', decision: 'key', key: 'escape', sequence: updated!.sequence })).toEqual({
    value: true
  })
  state.attached = false
  expect(await access.send('Falsch', next!.sequence)).toEqual({ reason: 'changed' })
  expect(await access.read()).toBe(readOnly)
  expect(write.mock.calls).toEqual([['\x1b[200~Weiter\x1b[201~'], ['\r'], ['\x1b']])
})

it.each(['claude', 'claude:2f0c7f0e-6c1e-4b59-9d6f-0d9f5b1f2a11'])('tippt einen Auftrag an %s', async (providerId) => {
  const { access, write } = connected('free', providerId)
  const { sequence } = (await access.read())!
  expect(await access.send('Weiter', sequence)).toEqual({ value: true })
  expect(write.mock.calls).toEqual([['\x1b[200~Weiter\x1b[201~'], ['\r']])
})

it('tippt mit dem Muster des Anbieters der Session, nicht mit dem von Claude Code', async () => {
  const { access, write } = connected('free', 'eigen', 'terminal')
  const { sequence } = (await access.read())!
  expect(await access.send('Weiter', sequence)).toEqual({ value: true })
  expect(write).toHaveBeenCalledTimes(2)
})

it.each(['codex', 'gemini', 'unbekannt'])(
  'lehnt einen Auftrag an %s ohne Muster ab und tippt nichts; Tasten gehen',
  async (id) => {
    const { access, write } = connected('free', id)
    const { sequence, writable } = (await access.read())!
    expect(writable).toBe(false)
    expect(await access.send('Weiter', sequence)).toEqual({ reason: 'unsuited' })
    expect(write).not.toHaveBeenCalled()
    expect(await access.act({ id: 'a', decision: 'key', key: 'escape', sequence })).toEqual({ value: true })
  }
)

describe('Strg+C meint das Laufende, nicht einen Bildschirm', () => {
  type Access = ReturnType<typeof connected>['access']
  const press = (access: Access, key: 'interrupt' | 'enter', sequence: number) =>
    access.act({ id: 'a', decision: 'key', key, sequence })

  it('gilt auch, wenn der Bildschirm inzwischen weiterlief, Enter nicht', async () => {
    const { access, state, write } = connected('running')
    const { sequence } = (await access.read())!
    state.value = 'mehr Ausgabe'
    expect(await press(access, 'enter', sequence)).toEqual({ reason: 'changed' })
    await access.read()
    state.value = 'noch mehr'
    expect(await press(access, 'enter', sequence)).toEqual({ reason: 'changed' })
    expect(await press(access, 'interrupt', sequence)).toEqual({ value: true })
    expect(write.mock.calls).toEqual([['\x03']])
    // Ein zweites Strg+C beendete die CLI: Es braucht einen neuen Stand.
    expect(await press(access, 'interrupt', sequence)).toEqual({ reason: 'changed' })
  })

  it.each([false, true])('bleibt bei einer neuen Eingabefassung gültig (Zwischenlesen: %s)', async (readBetween) => {
    const { access, state, write } = connected('running')
    state.runningSince = 10
    const { sequence } = (await access.read())!
    state.revision++
    if (readBetween) expect((await access.read())!.sequence).not.toBe(sequence)
    expect(await press(access, 'interrupt', sequence)).toEqual({ value: true })
    expect(write.mock.calls).toEqual([['\x03']])
  })

  it.each([false, true])(
    'behält nach der Taste eines anderen Geräts nur Strg+C für den Lauf (Zwischenlesen: %s)',
    async (readBetween) => {
      const { access, device, state, write } = connected('running')
      state.runningSince = 10
      const { sequence } = (await access.read())!
      const second = device()
      const arrow = { id: 'a', sequence, decision: 'key', key: 'left' } as const
      expect(await second.act(arrow)).toEqual({ value: true })
      expect(await second.act(arrow)).toEqual({ reason: 'changed' })
      if (readBetween) expect((await second.read())!.sequence).not.toBe(sequence)
      expect(await press(access, 'interrupt', sequence)).toEqual({ value: true })
      expect(await press(access, 'interrupt', sequence)).toEqual({ reason: 'changed' })
      await second.read()
      expect(await press(access, 'interrupt', sequence)).toEqual({ reason: 'changed' })
      expect(write.mock.calls).toEqual([['\x1b[D'], ['\x03']])
    }
  )

  it('nimmt keine dazwischen gelesene Fassung einer anderen Session zum Unterbrechen', async () => {
    const { access, device, state, write } = connected('running')
    state.runningSince = 10
    const first = (await access.read())!
    const other = (await device('b').read())!
    state.value = 'Fortschritt'
    await access.read()
    expect(await press(access, 'interrupt', other.sequence)).toEqual({ reason: 'changed' })
    expect(await press(access, 'interrupt', first.sequence)).toEqual({ value: true })
    expect(write.mock.calls).toEqual([['\x03']])
  })

  it('braucht in der freien Session die genaue Fassung', async () => {
    const { access, state, write } = connected()
    const { sequence } = (await access.read())!
    state.revision++
    expect(await press(access, 'interrupt', sequence)).toEqual({ reason: 'changed' })
    expect(await press(access, 'interrupt', (await access.read())!.sequence)).toEqual({ value: true })
    expect(write.mock.calls).toEqual([['\x03']])
  })

  it.each([
    ['ein neuer Lauf ohne sichtbare Pause begann', { runningSince: 20 }],
    ['ein anderes Terminal hängt', { identity: 'zwei' }],
    ['der Lauf endete', { status: 'free' as const }]
  ])('gilt nicht mehr, wenn %s', async (_name, change) => {
    for (const readBetween of [false, true]) {
      const { access, state, write } = connected('running')
      state.runningSince = 10
      const { sequence } = (await access.read())!
      Object.assign(state, change)
      if (readBetween) await access.read()
      expect(await press(access, 'interrupt', sequence)).toEqual({ reason: 'changed' })
      expect(write).not.toHaveBeenCalled()
    }
  })

  it('verwirft Enter bei identischem Bild nach einem Wechsel der Laufzeit', async () => {
    const { access, state, write } = connected('running')
    state.runningSince = 10
    const { sequence } = (await access.read())!
    state.runningSince = 20
    expect(await press(access, 'enter', sequence)).toEqual({ reason: 'changed' })
    expect(write).not.toHaveBeenCalled()
  })

  it('erkennt auch einen neuen Lauf nach einem beendeten', async () => {
    const { access, state } = connected('running')
    const { sequence } = (await access.read())!
    state.status = 'free'
    await access.read()
    state.status = 'running'
    const now = (await access.read())!
    expect(await press(access, 'interrupt', sequence)).toEqual({ reason: 'changed' })
    state.status = 'needs-you'
    await access.read()
    expect(await press(access, 'interrupt', now.sequence)).toEqual({ value: true })
  })
})

it.each([' \u200b/exit', '\u2060!ls', '\u202e# Titel'])(
  'weist unsichtbare Zeichen vor Befehlen ab: %s',
  async (text) => {
    const { access, write } = connected()
    const { sequence } = (await access.read())!
    expect(await access.send(text, sequence)).toEqual({ reason: 'unsuited' })
    expect(write).not.toHaveBeenCalled()
  }
)

it.each(['# Titel', '!ls', '\n /exit'])(
  'nennt den Anfang als Grund, wenn der Auftrag als Befehl gälte: %s',
  async (text) => {
    const { access, write } = connected()
    const { sequence } = (await access.read())!
    expect(await access.send(text, sequence)).toEqual({ reason: 'command' })
    expect(write).not.toHaveBeenCalled()
    // Der Stand bleibt gültig: Der verbesserte Auftrag geht gleich hinaus.
    expect(await access.send('Weiter', sequence)).toEqual({ value: true })
  }
)

describe('Ein Schreiber für Fenster und Geräte', () => {
  const key = (sequence: number) => ({ id: 'a', sequence, decision: 'key', key: 'enter' }) as const

  it('bestätigt keinen Dialog, der während der Statusprüfung für die Taste erscheint', async () => {
    const { access, state, write, checking } = connected()
    const { sequence } = (await access.read())!
    checking.mockImplementationOnce(() => {
      // Nur PTY-Ausgabe, keine neue Eingabe am Fenster und kein anderer Lauf.
      state.value = 'Freigeben? [j/N]'
    })
    const answer = await access.act(key(sequence))
    expect(write).not.toHaveBeenCalled()
    expect(answer).toEqual({ reason: 'changed' })
    expect(state.typing).toBe(false)
  })

  it('fügt nichts ein, wenn nach der Prüfung der leeren Eingabe eine Frage erscheint', async () => {
    const { access, state, write, checking } = connected()
    const { sequence } = (await access.read())!
    checking
      .mockImplementationOnce(() => {})
      .mockImplementationOnce(() => {
        state.value = 'Freigeben? [j/N]'
      })
    expect(await access.send('Weiter', sequence)).toEqual({ reason: 'changed' })
    expect(write).not.toHaveBeenCalled()
  })

  it('sendet Enter, wenn sich nach dem Einfügen nur die Fußzeile ändert', async () => {
    const { access, state, write, checking, pasted } = connected()
    const { sequence } = (await access.read())!
    const sending = access.send('Eins', sequence)
    await pasted
    checking.mockImplementationOnce(() => {
      state.footer = 'Dauer: 2 s'
    })
    const answer = await sending
    expect(state.footer).toBe('Dauer: 2 s')
    expect(write.mock.calls).toEqual([['\x1b[200~Eins\x1b[201~'], ['\r']])
    expect(answer).toEqual({ value: true })
    expect(state.typing).toBe(false)
  })

  it('bestätigt keinen Dialog, der während der Statusprüfung nach dem Einfügen erscheint', async () => {
    const { access, state, write, checking, pasted } = connected()
    const { sequence } = (await access.read())!
    const sending = access.send('Eins', sequence)
    await pasted
    checking.mockImplementationOnce(() => {
      state.value = 'Freigeben? [j/N]'
    })
    const answer = await sending
    expect(write.mock.calls).toEqual([['\x1b[200~Eins\x1b[201~']])
    expect(answer).toEqual({ reason: 'failed' })
    expect(state.typing).toBe(false)
  })

  it('erkennt die Eingabe am Fenster auch vor dem Echo und akzeptiert die neu gelesene Fassung', async () => {
    const { access, state, write } = connected()
    const old = (await access.read())!
    state.revision++
    expect(await access.act(key(old.sequence))).toEqual({ reason: 'changed' })
    const fresh = (await access.read())!
    expect(fresh.sequence).not.toBe(old.sequence)
    expect(await access.act(key(fresh.sequence))).toEqual({ value: true })
    expect(await access.act(key(fresh.sequence))).toEqual({ reason: 'changed' })
    expect(write.mock.calls).toEqual([['\r']])
  })

  it.each([
    ['anderes Fenster', { owner: page(2) }],
    ['Reservierung verloren', { writer: false }],
    ['Wechsel der Session', { changing: true }],
    ['Auftrag am Fenster', { typing: true }]
  ])('weist Taste, Text und Auftrag ohne Vormerken ab bei %s', async (_title, change) => {
    const { access, state, write } = connected()
    const { sequence } = (await access.read())!
    Object.assign(state, change)
    expect(await access.act(key(sequence))).toEqual({ reason: 'changed' })
    expect(await access.act({ id: 'a', sequence, decision: 'type', text: 'Test' })).toEqual({ reason: 'changed' })
    expect(await access.send('Test', sequence)).toEqual({ reason: 'changed' })
    expect(write).not.toHaveBeenCalled()
  })

  it('weist ein zweites Gerät auch mit neu gelesenem Stand zwischen Einfügen und Enter ab', async () => {
    const { access, write, pasted } = connected()
    const { sequence } = (await access.read())!
    const first = access.send('Eins', sequence)
    await pasted
    const next = (await access.read())!
    expect(await access.act(key(next.sequence))).toEqual({ reason: 'changed' })
    expect(await access.send('Zwei', next.sequence)).toEqual({ reason: 'changed' })
    expect(await first).toEqual({ value: true })
    expect(write.mock.calls).toEqual([['\x1b[200~Eins\x1b[201~'], ['\r']])
  })

  it('prüft die Reservierung auch unmittelbar vor Enter', async () => {
    const { access, state, write } = connected()
    const { sequence } = (await access.read())!
    write.mockImplementationOnce(() => {
      state.value = 'Eins'
      state.writer = false
      return true
    })
    expect(await access.send('Eins', sequence)).toEqual({ reason: 'failed' })
    expect(write.mock.calls).toEqual([['\x1b[200~Eins\x1b[201~']])
    expect(state.typing).toBe(false)
  })

  it('liest und schreibt nach Entzug durch die Richtlinie nichts mehr', async () => {
    const { access, state, write } = connected()
    const { sequence } = (await access.read())!
    state.allowed = false
    expect(await access.read()).toBeUndefined()
    expect(await access.act(key(sequence))).toEqual({ reason: 'gone' })
    expect(write).not.toHaveBeenCalled()
  })
})

it('prüft die gekürzte Eingabe auf Steuerzeichen und Länge', async () => {
  const { access, write } = connected()
  const { sequence } = (await access.read())!
  for (const invalid of [' \n ', 'x'.repeat(4001), 'a\tb', 'a\rb', 'a\x1bb']) {
    expect(await access.send(invalid, sequence)).toEqual({ reason: 'unsuited' })
  }
  expect(write).not.toHaveBeenCalled()
  const prompt = 'a\n' + 'x'.repeat(3998)
  expect(await access.send('  ' + prompt + ' \n', sequence)).toEqual({ value: true })
  expect(write.mock.calls).toEqual([['\x1b[200~' + prompt + '\x1b[201~'], ['\r']])
})

it.each([{ value: 'Entwurf' }, { prompt: '? ' }, { status: 'running' as const }])(
  'wartet nicht auf eine spätere freie Eingabe bei %j',
  async (change) => {
    const { access, state, write } = connected()
    Object.assign(state, change)
    const shown = (await access.read())!
    expect(shown.writable).toBe(false)
    expect(await access.send('Weiter', shown.sequence)).toEqual({ reason: 'unsuited' })
    expect(write).not.toHaveBeenCalled()
  }
)
