import { describe, expect, it } from 'vitest'
import {
  assembleSkill,
  skillFingerprint,
  storedFingerprint,
  verifySkill,
  type SkillParts
} from '@src/shared/workflows/skill/document'

const parts = (disableModelInvocation: boolean): SkillParts => ({
  name: 'beispiel',
  description: 'Tut etwas: mit "Anführungszeichen" und \u2028 Zeilentrenner',
  metadata: { 'minimap-workflow': 'wf', 'minimap-version': 'v1' },
  disableModelInvocation,
  body: '# Beispiel\n\nText\n',
  references: [{ path: 'references/b.md', text: '# B\n' }]
})

describe('assembleSkill', () => {
  it('schreibt nur die erlaubten Schlüssel, Werte als JSON in einer Zeile', () => {
    const [skill] = assembleSkill(parts(false))
    const head = skill?.text.split('\n---\n')[0] ?? ''
    expect(head.split('\n')).toEqual([
      '---',
      'name: "beispiel"',
      'description: "Tut etwas: mit \\"Anführungszeichen\\" und \\u2028 Zeilentrenner"',
      'metadata:',
      '  minimap-workflow: "wf"',
      '  minimap-version: "v1"',
      expect.stringMatching(/^ {2}minimap-fingerprint: "[0-9a-f]{16}"$/)
    ])
  })

  it('setzt disable-model-invocation nur auf Wunsch, nach der Beschreibung', () => {
    const [skill] = assembleSkill(parts(true))
    expect(skill?.text.split('\n')[3]).toBe('disable-model-invocation: true')
  })

  it('ergibt Byte für Byte dasselbe und SKILL.md vor den Referenzen', () => {
    expect(assembleSkill(parts(true))).toEqual(assembleSkill(parts(true)))
    expect(assembleSkill(parts(true)).map((f) => f.path)).toEqual(['SKILL.md', 'references/b.md'])
  })
})

describe('Fingerabdruck', () => {
  it('ist für beide Ziele gleich, mit und ohne disable-model-invocation', () => {
    const claude = assembleSkill(parts(true))
    const agents = assembleSkill(parts(false))
    expect(storedFingerprint(claude[0]?.text ?? '')).toBe(storedFingerprint(agents[0]?.text ?? ''))
    expect(verifySkill(claude)).toBe(true)
    expect(verifySkill(agents)).toBe(true)
  })

  it('besteht eine Kopie mit Windows-Zeilenenden', () => {
    const crlf = assembleSkill(parts(true)).map((f) => ({ ...f, text: f.text.replace(/\n/g, '\r\n') }))
    expect(verifySkill(crlf)).toBe(true)
    expect(skillFingerprint(crlf)).toBe(skillFingerprint(assembleSkill(parts(true))))
  })

  it('erkennt jede Änderung im Text, in einer Referenz und an der Reihenfolge der Dateien nicht', () => {
    const files = assembleSkill(parts(false))
    const [skill, reference] = files
    if (!skill || !reference) throw new Error('Dateien fehlen')
    expect(verifySkill([{ ...skill, text: skill.text.replace('Text', 'Test') }, reference])).toBe(false)
    expect(verifySkill([skill, { ...reference, text: '# C\n' }])).toBe(false)
    expect(verifySkill([skill])).toBe(false)
    expect(verifySkill([reference, skill])).toBe(true)
  })

  it('nimmt nur die Zeile in der Frontmatter heraus, nicht eine gleiche Zeile im Text', () => {
    const files = assembleSkill({ ...parts(false), body: '# B\n  minimap-fingerprint: "0000000000000000"\n' })
    const [skill, ...rest] = files
    if (!skill) throw new Error('SKILL.md fehlt')
    expect(verifySkill(files)).toBe(true)
    const edited = skill.text.replace('\n  minimap-fingerprint: "0000000000000000"\n', '\n')
    expect(verifySkill([{ ...skill, text: edited }, ...rest])).toBe(false)
  })

  it('liest keinen Fingerabdruck ohne Frontmatter', () => {
    expect(storedFingerprint('# Kein Skill\n')).toBeUndefined()
    expect(verifySkill([{ path: 'SKILL.md', text: '# Kein Skill\n' }])).toBe(false)
  })
})
