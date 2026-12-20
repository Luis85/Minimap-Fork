import { describe, expect, it } from 'vitest'
import { isSkillName, skillName } from '@src/shared/workflows/skill/name'

describe('skillName', () => {
  it.each([
    ['Projekt aufsetzen', 'projekt-aufsetzen'],
    ['Größe & Übung', 'groesse-uebung'],
    ['ÄRGER, Öl und Über', 'aerger-oel-und-ueber'],
    ['Straße', 'strasse'],
    ['Café crème brûlée', 'cafe-creme-brulee'],
    ['u\u0308ber zerlegt', 'ueber-zerlegt'],
    ['  --a__b--  ', 'a-b'],
    ['Review: PR #12 (schnell)', 'review-pr-12-schnell']
  ])('leitet %j zu %j ab', (name, expected) => {
    expect(skillName(name, 'wf')).toBe(expected)
    expect(isSkillName(expected)).toBe(true)
  })

  it('kürzt auf 64 Zeichen und lässt kein - am Ende stehen', () => {
    expect(skillName('a'.repeat(70), 'wf')).toBe('a'.repeat(64))
    expect(skillName('a'.repeat(63) + ' b', 'wf')).toBe('a'.repeat(63))
  })

  it('nimmt bei einem Namen nur aus Sonderzeichen die ID', () => {
    expect(skillName('!!! ***', 'Setup_42')).toBe('setup-42')
  })

  it('nimmt einen festen Namen mit Prüfsumme, wenn auch die ID nichts hergibt', () => {
    const name = skillName('***', '§§§')
    expect(name).toMatch(/^workflow-[0-9a-f]{8}$/)
    expect(skillName('***', '§§§')).toBe(name)
    expect(skillName('***', '%%%')).not.toBe(name)
  })

  it.each(['', '-a', 'a-', 'a--b', 'A', 'a_b', 'ä', 'a'.repeat(65)])('%j ist kein gültiger Name', (name) => {
    expect(isSkillName(name)).toBe(false)
  })
})
