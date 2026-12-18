import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { studioDesignSystems } from '@src/shared/contract/studio-design-systems'

const ids = { id: 'ds-01m9kz00000000000a', record: 'pr-01m9kz00000000000a' }

describe('Vertrag: Designsysteme anlegen (design-systems/06)', () => {
  it('nimmt nur IDs der richtigen Art und einen nicht leeren Namen in einer Zeile, höchstens 120 Zeichen', () => {
    const create = studioDesignSystems.create.input
    expect(v.parse(create, { ...ids, name: '  Abend  ' })).toEqual({ ...ids, name: 'Abend' })
    expect(v.is(create, { ...ids, name: 'x'.repeat(120) })).toBe(true)
    expect(v.is(create, { ...ids, name: 'x'.repeat(121) })).toBe(false)
    expect(v.is(create, { ...ids, name: '   ' })).toBe(false)
    expect(v.is(create, { ...ids, name: 'Zwei\nZeilen' })).toBe(false)
    expect(v.is(create, { id: ids.record, record: ids.id, name: 'A' })).toBe(false)
  })

  it('verknüpft und importiert aus dem Projekt nur eine DESIGN.md relativ, ohne ..', () => {
    const link = studioDesignSystems.link.input
    expect(v.is(link, { ...ids, name: 'A', path: 'docs/DESIGN.md' })).toBe(true)
    for (const path of ['../DESIGN.md', '/etc/DESIGN.md', 'docs/README.md', 'C:\\DESIGN.md', 'a/./DESIGN.md']) {
      expect(v.is(link, { ...ids, name: 'A', path }), path).toBe(false)
    }
    const imported = studioDesignSystems.import.input
    expect(v.is(imported, { ...ids, name: 'A', source: { project: 'DESIGN.md' } })).toBe(true)
    expect(v.is(imported, { ...ids, name: 'A', source: { project: '../DESIGN.md' } })).toBe(false)
    expect(v.is(imported, { ...ids, name: 'A', source: { chosen: '/home/a/marke.md' } })).toBe(true)
    expect(v.is(imported, { ...ids, name: 'A', source: { chosen: '' } })).toBe(false)
    expect(v.is(imported, { ...ids, name: 'A', source: { chosen: 'x'.repeat(5000) } })).toBe(false)
  })

  it('dupliziert nur ein Designsystem; Ergebnisse mit Gründen aus geschlossener Menge', () => {
    expect(v.is(studioDesignSystems.duplicate.input, { ...ids, name: 'A', from: 'pr-01m9kz00000000000a' })).toBe(false)
    expect(v.is(studioDesignSystems.create.output, { reason: 'exists' })).toBe(true)
    expect(v.is(studioDesignSystems.create.output, { reason: 'irgendwas' })).toBe(false)
    expect(v.is(studioDesignSystems.chooseFile.output, { reason: 'cancelled' })).toBe(true)
    expect(v.is(studioDesignSystems.chooseFile.output, { path: '/a/DESIGN.md', name: 'A' })).toBe(true)
  })
})
