import { describe, expect, it } from 'vitest'
import { footerOf } from '@src/renderer/src/autopilot/autopilot-dialog'

describe('Fuß des Dialogs „Autopilot“', () => {
  it('aus: „Einschalten“ ist der Hauptknopf', () => {
    expect(footerOf('off')).toEqual({ toggle: ['switchOn'], primary: 'switchOn' })
  })

  it('angehalten: „Fortsetzen“ als Hauptknopf und „Ausschalten“', () => {
    expect(footerOf('paused')).toEqual({ toggle: ['resume', 'switchOff'], primary: 'resume' })
  })

  it('an: nur „Ausschalten“, ohne Hauptknopf', () => {
    expect(footerOf('on')).toEqual({ toggle: ['switchOff'], primary: undefined })
  })

  it('ohne Stand kein Schalter', () => {
    expect(footerOf(undefined).toggle).toEqual([])
  })
})
