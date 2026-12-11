import { describe, expect, it } from 'vitest'
import { footerOf, tabAfterKey } from '@src/renderer/src/autopilot/autopilot-dialog'

describe('Fuß des Dialogs „Autopilot“', () => {
  it('aus: „Einschalten“ ist der Hauptknopf, rechts nur „Schließen“', () => {
    expect(footerOf('off', false)).toEqual({ toggle: ['switchOn'], apply: false, primary: 'switchOn' })
  })

  it('angehalten: „Fortsetzen“ als Hauptknopf und „Ausschalten“', () => {
    expect(footerOf('paused', false)).toEqual({ toggle: ['resume', 'switchOff'], apply: false, primary: 'resume' })
  })

  it('an: nur „Ausschalten“, ohne Hauptknopf', () => {
    expect(footerOf('on', false)).toEqual({ toggle: ['switchOff'], apply: false, primary: undefined })
  })

  it('geänderte Einstellungen: „Übernehmen“ ist der eine Hauptknopf', () => {
    expect(footerOf('off', true)).toEqual({ toggle: ['switchOn'], apply: true, primary: 'apply' })
  })

  it('ohne Stand kein Schalter', () => {
    expect(footerOf(undefined, false).toggle).toEqual([])
  })
})

describe('Reiter mit der Tastatur', () => {
  it('Pfeile wechseln reihum, Pos1 und Ende springen, andere Tasten nicht', () => {
    expect(tabAfterKey('ArrowRight', 'tickets')).toBe('settings')
    expect(tabAfterKey('ArrowRight', 'settings')).toBe('tickets')
    expect(tabAfterKey('ArrowLeft', 'tickets')).toBe('settings')
    expect(tabAfterKey('Home', 'settings')).toBe('tickets')
    expect(tabAfterKey('End', 'tickets')).toBe('settings')
    expect(tabAfterKey('Enter', 'tickets')).toBeUndefined()
  })
})
