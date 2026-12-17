import { describe, expect, it } from 'vitest'
import { dialogKeepsKeys, focusStep } from '@src/renderer/src/terminal/terminal-focus'

// Wann das Terminal einer Session die Tastatur nimmt (technik/248, 249).

const free = {
  fullscreen: true,
  hasKeys: true,
  startStepsHold: () => false,
  dialogHolds: false,
  pickerOpen: false,
  covered: false
}

describe('Tastatur des Terminals', () => {
  it('im Vollbild der aktiven Hälfte nimmt es sie, sonst gibt es sie ab', () => {
    expect(focusStep(free)).toBe('focus')
    expect(focusStep({ ...free, fullscreen: false })).toBe('blur')
    expect(focusStep({ ...free, hasKeys: false })).toBe('blur')
  })

  it('erste Schritte, Dialog, Auswahl beim Ziehen und Overlay behalten sie', () => {
    expect(focusStep({ ...free, startStepsHold: () => true })).toBe('none')
    expect(focusStep({ ...free, dialogHolds: true })).toBe('none')
    expect(focusStep({ ...free, pickerOpen: true })).toBe('none')
    expect(focusStep({ ...free, covered: true })).toBe('none')
  })

  it('fragt die ersten Schritte nur im Vollbild der aktiven Hälfte', () => {
    const asked: string[] = []
    const startStepsHold = () => (asked.push('gefragt'), true)
    expect(focusStep({ ...free, fullscreen: false, startStepsHold })).toBe('blur')
    expect(focusStep({ ...free, hasKeys: false, startStepsHold })).toBe('blur')
    expect(asked).toEqual([])
  })

  it('„Umbenennen“ und die Suche behalten die Tastatur, andere Dialoge nicht', () => {
    expect(['rename', 'rename-shell', 'app-search'].map(dialogKeepsKeys)).toEqual([true, true, true])
    expect(dialogKeepsKeys('confirm')).toBe(false)
    expect(dialogKeepsKeys(undefined)).toBe(false)
  })
})
