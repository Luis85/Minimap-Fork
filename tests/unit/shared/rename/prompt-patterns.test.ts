import { describe, expect, it, vi } from 'vitest'
import { deliverPrompt } from '@src/main/terminal'
import type { PromptPattern } from '@src/shared/rename/prompt-patterns'
import { promptReaderOf } from '@src/shared/rename/prompt-screen'
import type { TerminalScreen } from '@src/shared/terminal'
import type { SessionLocation } from '@src/shared/session'

/** Ein erfundener Anbieter, anders als Claude Code in jedem Feld; er steht nur in diesen Daten. */
const own: PromptPattern = {
  marker: '>>',
  emptyColumn: 3,
  above: /^={5,}$/,
  below: /^~{5,}$/,
  commandStarts: [':'],
  listedAs: 'terminal'
}
const patterns = { eigen: own }

const screenWith = (input: string): TerminalScreen => ({
  rows: ['Ausgabe', '=======', `>> ${input}`.trimEnd(), '~~~~~~~'].map((text) => ({ text, solid: text })),
  cursorRow: 2,
  cursorColumn: 3 + input.length
})

describe('promptReaderOf', () => {
  it('nimmt für jedes Konto von Claude und für eine Session ohne Angabe die Daten von Claude Code', () => {
    const line = '─'.repeat(30)
    const screen = { rows: [line, '❯', line].map((text) => ({ text, solid: text })), cursorRow: 1, cursorColumn: 2 }
    for (const instance of [undefined, 'claude', 'claude:2f0c7f0e-6c1e-4b59-9d6f-0d9f5b1f2a11'])
      expect(promptReaderOf(instance)?.showsEmptyPrompt(screen, undefined)).toBe(true)
  })

  it.each(['codex', 'gemini', 'ollama', 'unbekannt', 'constructor', ''])('kennt die Eingabe von „%s“ nicht', (id) => {
    expect(promptReaderOf(id)).toBeUndefined()
  })

  it('liest die Anfänge von Befehlen aus den Daten: für Claude Code !, / und #', () => {
    const claude = promptReaderOf('claude')!
    for (const text of ['!ls', '/exit', '# Notiz', ' \n/exit']) expect(claude.readsAsCommand(text)).toBe(true)
    for (const text of ['Weiter', ':q', 'a/b']) expect(claude.readsAsCommand(text)).toBe(false)
    const reader = promptReaderOf('eigen', patterns)!
    expect(reader.readsAsCommand(':q')).toBe(true)
    expect(reader.readsAsCommand('/exit')).toBe(false)
  })
})

describe('Ein Anbieter nur aus Daten', () => {
  const reader = promptReaderOf('eigen', patterns)!

  it('wird an leerer Eingabe und eingefügtem Auftrag erkannt, die Eingabe von Claude Code nicht', () => {
    expect(reader.showsEmptyPrompt(screenWith(''), 'egal')).toBe(true)
    expect(reader.showsEmptyInput(screenWith('Entwurf'))).toBe(false)
    expect(reader.holdsCommand(screenWith('Prüfen'), 'Prüfen', undefined)).toBe(true)
    expect(reader.holdsCommand(screenWith('Prüfen und mehr'), 'Prüfen', undefined)).toBe(false)
    expect(promptReaderOf('claude')!.showsEmptyInput(screenWith(''))).toBe(false)
  })

  function terminal(location: SessionLocation) {
    let value = ''
    const write = vi.fn((data: string) => {
      value = data === '\r' ? '' : data.slice(6, -6)
      return true
    })
    const access = {
      current: () => true,
      stillAllowed: async () => true,
      connection: () => ({ screen: async () => screenWith(value), write }),
      listed: async () => ({ location, status: 'free' as const }),
      pause: async () => {}
    }
    return { access, write }
  }

  it('bekommt seinen Auftrag getippt', async () => {
    const { access, write } = terminal('terminal')
    expect(await deliverPrompt({ ...access, input: reader }, 'Prüfen')).toBe(true)
    expect(write.mock.calls).toEqual([['\x1b[200~Prüfen\x1b[201~'], ['\r']])
  })

  it('bekommt nichts getippt nach dem Muster eines anderen Anbieters oder an einem anderen Ort', async () => {
    const wrongPattern = terminal('background')
    expect(await deliverPrompt({ ...wrongPattern.access, input: promptReaderOf('claude')! }, 'Prüfen')).toBe(false)
    const wrongPlace = terminal('background')
    expect(await deliverPrompt({ ...wrongPlace.access, input: reader }, 'Prüfen')).toBe(false)
    expect(wrongPattern.write).not.toHaveBeenCalled()
    expect(wrongPlace.write).not.toHaveBeenCalled()
  })
})
