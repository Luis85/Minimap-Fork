import { describe, expect, it } from 'vitest'
import { targets } from '@src/shared/provider-settings'
import { disables, newlyDisabled } from '@src/renderer/src/settings/provider-disable'

const claude = targets.background.instanceId
const codex = targets.chat.instanceId
const gemini = targets.gemini.instanceId
const stored = { disabled: [codex], direct: true }

describe('Was ein Entwurf der Anbieter abschaltet (app-rahmen/86, Entscheidung 4)', () => {
  it('neu abgeschaltet sind nur Installationen, die gespeichert noch an sind, in der Reihenfolge des Entwurfs', () => {
    expect(newlyDisabled({ disabled: [gemini, codex, claude], direct: true }, stored)).toEqual([gemini, claude])
    expect(newlyDisabled({ disabled: [codex], direct: true }, stored)).toEqual([])
  })

  it('eine neu abgeschaltete Installation oder „Codex im Terminal“ schaltet ab; wieder an schaltet nichts ab', () => {
    expect(disables({ disabled: [codex, claude], direct: true }, stored)).toBe(true)
    expect(disables({ disabled: [codex], direct: false }, stored)).toBe(true)
    expect(disables({ disabled: [], direct: true }, stored)).toBe(false)
    expect(disables({ disabled: [codex], direct: true }, { disabled: [codex], direct: false })).toBe(false)
  })

  it('ohne gespeicherten Stand schaltet nichts ab', () => {
    expect(newlyDisabled({ disabled: [claude], direct: false }, undefined)).toEqual([])
    expect(disables({ disabled: [claude], direct: false }, undefined)).toBe(false)
  })
})
