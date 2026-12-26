/**
 * Der Prompt eines Gedankens passt immer in die Grenze des Turns (agents-actors-and-personas/71, AGENT-9): Ansicht,
 * Verlauf und Nachricht teilen sich ein Budget in Bytes, und die Nachricht kommt zuerst.
 */
import { describe, expect, it } from 'vitest'
import { thoughtPrompt } from '@src/shared/prompts/agent-thought'
import { measure } from '@src/shared/prompts/clip'
import { composeTurnPrompt, TURN_LIMIT_BYTES } from '@src/shared/prompts/compose'
import { catalogueTexts, type PromptTextOf } from '@src/shared/prompts/text-of'

const text = catalogueTexts('de')
const turn = (prompt: string, of: PromptTextOf = text) => composeTurnPrompt(prompt, of('turn.decision'), 'stdin-text')
const size = (value: string) => measure(value, 'bytes')
/** Was Entscheidung, Rahmen und die Zeilen der Abschnitte neben den Daten belegen. */
const around = (of: PromptTextOf, ...sections: ('view' | 'history' | 'message')[]) =>
  size([of('turn.decision'), of('agent.frame'), ...sections.map((id) => `${of(`agent.section.${id}`)}\n`)].join('\n\n'))

const KIB = 1024

describe('Grenze des Gedanken-Prompts', () => {
  it.each([
    ['einfache Zeichen', 'x'],
    ['Umlaute', 'ü'],
    ['Emoji', '🙂']
  ])('Volle Ansicht, voller Verlauf und eine lange Nachricht passen zusammen in den Turn: %s', (_name, char) => {
    const long = char.repeat(60_000)
    const prompt = thoughtPrompt({ message: long, view: long, history: [{ message: long, reply: long }] }, text)

    const composed = turn(prompt)
    expect(composed).not.toHaveProperty('reason')
    // Der Rest ist genutzt: Es fehlt höchstens, was ein ganzes Zeichen an den Schnitten nicht mehr hergibt.
    expect(size('value' in composed ? composed.value : '')).toBeGreaterThan(TURN_LIMIT_BYTES - 32)
    expect(prompt).not.toContain('\uFFFD')
  })

  it('gibt der Nachricht ihren Platz zuerst, dann der Ansicht; der Verlauf nimmt den Rest', () => {
    const message = 'm'.repeat(48 * KIB)
    const view = 'v'.repeat(8 * KIB)
    const prompt = thoughtPrompt({ message, view, history: [{ message: 'h'.repeat(20_000) }] }, text)

    expect(prompt).toContain(message)
    expect(prompt).toContain(view)
    const history = prompt.split(`${text('agent.section.history')}\n`)[1]!.split('\n\n')[0]!
    expect(size(history)).toBe(TURN_LIMIT_BYTES - around(text, 'view', 'history', 'message') - 56 * KIB)
  })

  it('kürzt am letzten Byte nichts und eins darüber nur den Verlauf', () => {
    const message = 'm'.repeat(48 * KIB)
    const room = TURN_LIMIT_BYTES - around(text, 'history', 'message') - 48 * KIB
    const fits = thoughtPrompt({ message, history: [{ message: 'h'.repeat(room) }] }, text)
    expect(turn(fits)).toMatchObject({ value: `${text('turn.decision')}\n\n${fits}` })
    expect(size(`${text('turn.decision')}\n\n${fits}`)).toBe(TURN_LIMIT_BYTES)
    expect(fits).not.toContain('[…]')

    const over = thoughtPrompt({ message, history: [{ message: 'h'.repeat(room + 1) }] }, text)
    expect(turn(over)).not.toHaveProperty('reason')
    expect(over).toContain(message)
    expect(over).toContain('[…]')
  })

  it('rechnet mit einem langen eigenen Rahmen und lässt weg, was keinen Platz mehr hat', () => {
    const own: PromptTextOf = (id) => (id === 'agent.frame' ? 'R'.repeat(20_000) : text(id))
    const prompt = thoughtPrompt(
      { message: 'm'.repeat(60_000), view: 'v'.repeat(9_000), history: [{ message: 'h' }] },
      own
    )
    expect(turn(prompt, own)).not.toHaveProperty('reason')
    expect(prompt).not.toContain(text('agent.section.view'))
    expect(prompt).not.toContain(text('agent.section.history'))
  })
})
