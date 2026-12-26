import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import fixture from '@fixtures/app-settings/rights-definitions.json'
import { coreSettings } from '@src/shared/setting-definitions/core'
import type { SettingDefinition, SettingDefinitions } from '@src/shared/setting-definitions/definition'
import { settingKeyParts } from '@src/shared/setting-definitions/key'
import { settingSchema } from '@src/shared/setting-definitions/schema'
import { SETTINGS } from '@src/shared/settings'
import { strayFields } from '@tests/support/setting-fields'
import { RIGHTS } from './rights-list'

/** Alle Definitionen, die die App mitbringt. Die der Kern-Erweiterungen kommen mit erweiterungen/94 dazu. */
const shipped: SettingDefinitions = coreSettings

const nameOf = (key: string) => settingKeyParts(key)?.name

/** Was einer Definition fehlt, deren Schlüssel auf der Liste steht. Prüft auch, was der Typ schon verbietet: Daten kommen auch an ihm vorbei. */
function missing(definition: SettingDefinition, expected?: { readonly strictest?: unknown }): string[] {
  if (!definition.rights) return ['rights']
  const { strictest, scope, local } = definition
  const isStrictest =
    v.is(settingSchema(definition), strictest) &&
    (expected?.strictest === undefined || JSON.stringify(expected.strictest) === JSON.stringify(strictest))
  return [...(isStrictest ? [] : ['strictest']), ...(scope === 'folder' && !local ? ['project'] : [])]
}

/** Verstöße gegen die Liste, in beide Richtungen: Was Rechte trägt, steht auch darauf. */
function problems(definitions: SettingDefinitions, list: typeof RIGHTS): string[] {
  return Object.entries(definitions).flatMap(([key, definition]) => {
    const entry = list.find(({ name }) => name !== undefined && name === nameOf(key))
    const listed = entry ? missing(definition, entry) : definition.rights ? ['list'] : []
    // Rechte an einem Feld wirkten nicht: Der Wert läge ohne Schutz da, auch wenn der Schlüssel nicht auf der Liste steht.
    return [...listed, ...strayFields(definition)].map((problem) => `${key}: ${problem}`)
  })
}

describe('Die Liste der Einstellungen, die Rechte tragen (E88, E132)', () => {
  it('hält jede Definition der App ein', () => {
    expect(problems(shipped, RIGHTS)).toEqual([])
  })

  it.each(fixture.good)('nimmt eine richtige Definition: $form', ({ key, definition }) => {
    const definitions = { [key]: definition } as SettingDefinitions
    expect(problems(definitions, [{ name: nameOf(key)!, ticket: '', strictest: definition.strictest }])).toEqual([])
    expect(problems(definitions, [])).toEqual([`${key}: list`])
  })

  it.each(fixture.bad)('erkennt eine falsche: $problem, $definition', ({ key, definition, problem, inList }) => {
    const definitions = { [key]: definition } as unknown as SettingDefinitions
    expect(problems(definitions, [{ name: nameOf(key)!, ticket: '', strictest: inList }])).toEqual([
      `${key}: ${problem}`
    ])
  })

  it('erkennt Rechte an einem Feld einer Gruppe, auch ohne Eintrag auf der Liste', () => {
    const on = { kind: 'toggle', title: 'menu.file.autoSave', rights: true, strictest: false }
    const group = { kind: 'group', scope: 'folder', default: { on: true }, title: 'menu.file.autoSave', fields: { on } }
    expect(problems({ 'core.exampleGroup': group } as unknown as SettingDefinitions, [])).toEqual([
      'core.exampleGroup: fields.on.rights',
      'core.exampleGroup: fields.on.strictest'
    ])
  })

  it('erkennt jeden Schlüssel mit Namen, dessen Definition das Merkmal nicht trägt', () => {
    const names = RIGHTS.flatMap(({ name }) => name ?? [])
    const plain = { kind: 'toggle', scope: 'app', default: false, title: 'x' } as const
    const definitions = Object.fromEntries(names.map((name) => [`core.${name}`, plain]))
    expect(problems(definitions, RIGHTS)).toEqual(names.map((name) => `core.${name}: rights`))
  })

  it('nennt nur Namen, die es gibt: noch in `SETTINGS` oder schon als Definition', () => {
    const defined = new Set(Object.keys(shipped).map(nameOf))
    const unknown = RIGHTS.flatMap(({ name }) => name ?? []).filter(
      (name) => !Object.hasOwn(SETTINGS, name) && !defined.has(name)
    )
    expect(unknown).toEqual([])
  })

  it('sagt zu jedem Eintrag, wo er liegt', () => {
    expect(RIGHTS.filter(({ name, file }) => !name && !file)).toEqual([])
  })
})
