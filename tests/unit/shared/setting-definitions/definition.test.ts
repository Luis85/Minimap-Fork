import * as v from 'valibot'
import { describe, expect, expectTypeOf, it } from 'vitest'
import { de } from '@src/shared/i18n/de'
import { en } from '@src/shared/i18n/en'
import { isRecord } from '@src/shared/util/as-object'
import { coreSettings, defineSettings } from '@src/shared/setting-definitions/core'
import {
  storageOf,
  type DefinedValue,
  type SettingDefinition,
  type SettingDefinitions
} from '@src/shared/setting-definitions/definition'
import { settingKeySchema } from '@src/shared/setting-definitions/key'
import { settingSchema } from '@src/shared/setting-definitions/schema'
import { catalogText } from '@src/shared/setting-definitions/texts'
import { exampleSettings } from '@tests/support/example-settings'
import { strayFields } from '@tests/support/setting-fields'

type Examples = typeof exampleSettings
type ExampleValue<K extends keyof Examples> = DefinedValue<Examples[K]>

const title = 'menu.file.autoSave'

/** Je Beispiel gültige und ungültige Werte. */
const CASES: Record<keyof Examples, { valid: unknown[]; invalid: unknown[] }> = {
  'core.exampleToggle': { valid: [true, false], invalid: ['true', 1, null, undefined] },
  'core.exampleText': { valid: ['a', null], invalid: ['', 'a\nb', 'x'.repeat(1001), 3] },
  'core.exampleMultiline': { valid: ['', 'a\nb'], invalid: ['x'.repeat(21), null] },
  'core.exampleNumber': { valid: [1024, 65535], invalid: [1023, 65536, 2000.5, '4100', Number.NaN] },
  'core.exampleSlider': { valid: [13, 14.5, 22], invalid: [12, 23, Infinity] },
  'core.exampleChoice': { valid: ['tray', 'quit'], invalid: ['close', '', null] },
  'core.exampleFile': { valid: ['/tmp/a.md', null], invalid: ['', 'a\nb', 1] },
  'core.exampleFolder': { valid: ['docs'], invalid: ['', null] },
  'core.exampleColor': { valid: ['#336699', '#ABCDEF'], invalid: ['#369', 'red', '#3366990'] },
  'core.exampleSecret': { valid: ['s3cret'], invalid: ['', null, 5] },
  'core.exampleLocalSecret': { valid: ['s3cret'], invalid: ['', null] },
  'core.exampleGroup': {
    valid: [
      { enabled: false, days: 1 },
      { enabled: true, days: 2, note: 'x' }
    ],
    invalid: [{ enabled: true }, { enabled: 'ja', days: 1 }, { enabled: true, days: 0 }, []]
  },
  'core.examplePage': { valid: [{ wide: true }], invalid: [{}, { wide: 1 }, null] },
  'core.exampleList': { valid: [[], ['board', 'whiteboards.all']], invalid: [['fremd'], 'board', {}] },
  'core.exampleThresholds': {
    valid: [[1, 2, 99]],
    invalid: [
      [1, 2],
      [2, 2, 3],
      [3, 2, 1],
      [0, 1, 2]
    ]
  },
  'core.exampleNamed': { valid: [{}, { 'qwen3:8b': 4096 }], invalid: [{ a: 0 }, { '': 1 }, [1]] },
  'core.exampleLocal': { valid: ['work'], invalid: [null] },
  'core.exampleServer': { valid: [true, false], invalid: ['an'] },
  'core.exampleAccess': { valid: [{ client: 'off' }], invalid: [{ client: 'control' }] }
}

describe('Schema aus der Definition, je Art', () => {
  it.each(Object.entries(CASES))('%s', (key, { valid, invalid }) => {
    const schema = settingSchema(exampleSettings[key as keyof Examples])
    for (const value of valid) expect(v.safeParse(schema, value).output, JSON.stringify(value)).toEqual(value)
    for (const value of invalid) expect(v.is(schema, value), JSON.stringify(value)).toBe(false)
  })

  // `v.record` lässt diese Namen ohne Befund fallen; der Eintrag wäre weg, und der Rest gälte als gültig.
  it.each(['constructor', 'prototype', '__proto__'])('lehnt eine Liste mit dem Namen %s ab', (name) => {
    const named = (value: string) => JSON.parse(`{"client":${value},"${name}":${value}}`) as unknown
    expect(v.is(settingSchema(exampleSettings['core.exampleAccess']), named('"off"'))).toBe(false)
    expect(v.is(settingSchema(exampleSettings['core.exampleNamed']), named('1'))).toBe(false)
    const nested = { kind: 'group', fields: { inner: { ...exampleSettings['core.exampleNamed'] } } } as const
    expect(v.is(settingSchema(nested), { inner: named('1') })).toBe(false)
  })

  it('kennt genau die Arten aus dem Ticket', () => {
    const kinds = new Set<string>(Object.values(exampleSettings).map(({ kind }) => kind))
    expect([...kinds].sort()).toEqual(
      ['choice', 'color', 'file', 'folder', 'group', 'list', 'multiline', 'number', 'page', 'secret', 'slider', 'text', 'toggle'] // prettier-ignore
    )
  })

  it('leitet den Typ des Werts ab', () => {
    expectTypeOf<ExampleValue<'core.exampleToggle'>>().toEqualTypeOf<boolean>()
    expectTypeOf<ExampleValue<'core.exampleText'>>().toEqualTypeOf<string | null>()
    expectTypeOf<ExampleValue<'core.exampleChoice'>>().toEqualTypeOf<'tray' | 'quit'>()
    expectTypeOf<ExampleValue<'core.exampleThresholds'>>().toEqualTypeOf<readonly number[]>()
    expectTypeOf<ExampleValue<'core.exampleNamed'>>().toEqualTypeOf<Readonly<Record<string, number>>>()
    expectTypeOf<ExampleValue<'core.exampleGroup'>['days']>().toEqualTypeOf<number>()
    expectTypeOf<ExampleValue<'core.exampleGroup'>['note']>().toEqualTypeOf<string | undefined>()
  })
})

describe('Die Definition ist Daten', () => {
  it('übersteht JSON ohne Verlust', () => {
    expect(JSON.parse(JSON.stringify(exampleSettings))).toEqual(exampleSettings)
  })

  it('lässt keine Funktion, kein unbekanntes Feld und keine Vorgabe anderer Art zu', () => {
    // @ts-expect-error eine Funktion als Vorgabe übersetzt nicht
    defineSettings({ 'core.a': { kind: 'toggle', scope: 'app', title, default: () => true } })
    // @ts-expect-error eine Funktion in einem unbekannten Feld übersetzt nicht
    defineSettings({ 'core.b': { kind: 'toggle', scope: 'app', title, default: true, validate: () => true } })
    // @ts-expect-error eine Bedingung ist Daten, keine Funktion
    defineSettings({ 'core.c': { kind: 'toggle', scope: 'app', title, default: true, visible: { when: () => true } } })
    // @ts-expect-error die Vorgabe steht nicht in der Auswahl
    defineSettings({ 'core.d': { kind: 'choice', scope: 'app', title, default: 'c', options: [{ value: 'a' }] } })
    // @ts-expect-error ein Titel ohne Eintrag im Katalog übersetzt nicht
    defineSettings({ 'core.e': { kind: 'toggle', scope: 'app', title: 'settingsPage.gibtEsNicht', default: true } })
    expect(true).toBe(true)
  })
})

describe('Merkmale, die nicht zur Art passen', () => {
  it('lässt der Typ nirgends zu, auch nicht in Feldern, Einträgen und Auswahlen', () => {
    const group = { kind: 'group', scope: 'folder', title } as const
    const list = { kind: 'list', scope: 'app', title, default: [] } as const
    const on = { kind: 'toggle', title } as const
    defineSettings({ 'core.richtig': { ...group, default: { on: true }, fields: { on: { ...on, nullable: true } } } })
    // @ts-expect-error Rechte trägt nur die ganze Einstellung, nie ein Feld
    defineSettings({ 'core.a': { ...group, default: { on: true }, fields: { on: { ...on, rights: true } } } })
    // @ts-expect-error ein strengster Wert an einem Feld ebenso
    defineSettings({ 'core.b': { ...group, default: { on: true }, fields: { on: { ...on, strictest: false } } } })
    // @ts-expect-error ein Schalter hat kein `max`
    defineSettings({ 'core.c': { ...on, scope: 'app', default: true, max: 5 } })
    // @ts-expect-error eine Zahl in einer Liste heißt ihre Grenze `max`, nicht `maximum`
    defineSettings({ 'core.d': { ...list, item: { kind: 'number', maximum: 5 } } })
    // @ts-expect-error Rechte in der weiteren Form einer Auswahl
    defineSettings({ 'core.e': { ...list, item: { kind: 'choice', options: [{ value: 'a' }], other: { ...on, rights: true } } } }) // prettier-ignore
    // @ts-expect-error eine Auswahl kennt je Wert nur `value` und `title`
    defineSettings({ 'core.f': { ...on, kind: 'choice', scope: 'app', default: 'a', options: [{ value: 'a', rights: true }] } }) // prettier-ignore
    // @ts-expect-error eine Bedingung kennt nur `key` und `equals`
    defineSettings({ 'core.g': { ...on, scope: 'app', default: true, visible: { when: { key: 'core.a', equals: 1, not: 2 } } } }) // prettier-ignore
    expect(true).toBe(true)
  })

  it('hält ein Feld, das wie ein Merkmal heißt, für ein Feld', () => {
    const text = { kind: 'text', title } as const
    const page = { kind: 'page', scope: 'app', title } as const
    const names = { title: text, keywords: text, description: text, kind: text, default: text } as const
    const value = { title: 'a', keywords: 'b', description: 'c', kind: 'd', default: 'e' }
    const named = defineSettings({
      'core.a': { ...page, default: value, fields: names },
      'core.b': { ...page, default: { title: { title: 'a' } }, fields: { title: { kind: 'group', title, fields: { title: text } } } } // prettier-ignore
    })
    expectTypeOf<DefinedValue<(typeof named)['core.a']>['title']>().toEqualTypeOf<string>()
    expect(v.is(settingSchema(named['core.a']), value)).toBe(true)
    expect(strayFields(named['core.a'])).toEqual([])
    // @ts-expect-error auch ein Feld namens `title` braucht einen Titel aus dem Katalog
    defineSettings({ 'core.c': { ...page, default: { title: 'a' }, fields: { title: { kind: 'text', title: 'x.y' } } } }) // prettier-ignore
    // @ts-expect-error und trägt keine Rechte
    defineSettings({ 'core.d': { ...page, default: { title: 'a' }, fields: { title: { ...text, rights: true } } } })
  })

  it.each([
    [{ kind: 'group', fields: { on: { kind: 'toggle', title, rights: true, strictest: false } } }, ['fields.on.rights', 'fields.on.strictest']], // prettier-ignore
    [{ kind: 'page', fields: { in: { kind: 'list', title, item: { kind: 'toggle', rights: true } } } }, ['fields.in.item.rights']], // prettier-ignore
    [{ kind: 'toggle', max: 5 }, ['max']],
    [{ kind: 'toggle', strictest: false }, ['strictest']],
    [{ kind: 'toggle', local: true }, ['local']],
    [{ kind: 'secret', rights: true }, ['rights']],
    [{ kind: 'list', keys: { minLength: 1 }, item: { kind: 'number', maximum: 5 } }, ['keys.minLength', 'item.maximum']], // prettier-ignore
    [{ kind: 'choice', options: [{ value: 'a', rights: true }], other: { kind: 'text', max: 1 } }, ['options.0.rights', 'other.max']], // prettier-ignore
    [{ kind: 'toggle', visible: { when: { key: 'core.a', equals: 1, not: 2 }, or: 1 } }, ['visible.or', 'visible.when.not']] // prettier-ignore
  ])('findet die Prüfung zur Laufzeit an Daten am Typ vorbei: %j', (part, stray) => {
    expect(strayFields({ scope: 'app', title, ...part } as unknown as SettingDefinition)).toEqual(stray)
  })
})

describe('Geltung und Rechte', () => {
  it('nennt je Definition genau eine Ablage', () => {
    expect(storageOf(exampleSettings['core.exampleToggle'])).toBe('app')
    expect(storageOf(exampleSettings['core.exampleFolder'])).toBe('project')
    expect(storageOf(exampleSettings['core.exampleLocal'])).toBe('local')
    expect(storageOf(exampleSettings['core.exampleAccess'])).toBe('local')
  })

  it('legt einen Wert mit Rechten nie ins Projekt, auch wenn Daten am Typ vorbei das sagen', () => {
    const foreign = JSON.parse('{"scope":"folder","rights":true}') as { scope: 'folder'; rights: true }
    expect(storageOf(foreign)).toBe('local')
  })

  it('legt auch den Verweis eines Geheimnisses nie ins Projekt', () => {
    expect(storageOf(exampleSettings['core.exampleLocalSecret'])).toBe('local')
    const foreign = JSON.parse('{"kind":"secret","scope":"folder"}') as { kind: 'secret'; scope: 'folder' }
    expect(storageOf(foreign)).toBe('local')
    // @ts-expect-error ein Geheimnis je Ordner ist immer lokal
    defineSettings({ 'core.a': { kind: 'secret', scope: 'folder', title } })
  })

  it('lässt der Typ Rechte nur mit strengstem Wert und nie im Projektordner zu', () => {
    const rights = { kind: 'toggle', title, default: false, rights: true } as const
    defineSettings({ 'core.richtig': { ...rights, scope: 'folder', local: true, strictest: false } })
    // @ts-expect-error mit Rechten gilt `folder` nur zusammen mit `local`
    defineSettings({ 'core.a': { ...rights, scope: 'folder', strictest: false } })
    // @ts-expect-error mit Rechten fehlt der strengste Wert
    defineSettings({ 'core.b': { ...rights, scope: 'app' } })
    // @ts-expect-error der strengste Wert ist von einer anderen Art
    defineSettings({ 'core.c': { ...rights, scope: 'app', strictest: 'aus' } })
    // @ts-expect-error `app` ist nie lokal
    defineSettings({ 'core.d': { kind: 'toggle', scope: 'app', local: true, title, default: false } })
    // @ts-expect-error jede Definition nennt ihre Geltung
    defineSettings({ 'core.e': { kind: 'toggle', title, default: false } })
    // @ts-expect-error ein Geheimnis hat keine Vorgabe
    defineSettings({ 'core.f': { kind: 'secret', scope: 'app', title, default: 'geheim' } })
    expect(true).toBe(true)
  })
})

/** Jeder Weg in den Katalog, den eine Definition nennt, auch in Feldern und Auswahlen. */
function textsOf(part: unknown): string[] {
  if (Array.isArray(part)) return part.flatMap(textsOf)
  if (!isRecord(part)) return []
  return Object.entries(part).flatMap(([field, value]) =>
    ['title', 'keywords', 'description'].includes(field) && typeof value === 'string' ? [value] : textsOf(value)
  )
}

/** Was an den Definitionen erst zur Laufzeit auffällt, als Schlüssel mit der Stelle. */
function problems(definitions: SettingDefinitions): string[] {
  return Object.entries(definitions).flatMap(([key, definition]) => {
    const fits = (value: unknown) => v.is(settingSchema(definition), value)
    return [
      ...(v.is(settingKeySchema, key) ? [] : [`${key}: Schlüssel`]),
      ...(definition.kind === 'secret' || fits(definition.default) ? [] : [`${key}: default`]),
      ...(definition.rights && !fits(definition.strictest) ? [`${key}: strictest`] : []),
      ...strayFields(definition).map((name) => `${key}: fremd ${name}`),
      ...textsOf(definition)
        .filter((text) => !catalogText(de, text) || !catalogText(en, text))
        .map((text) => `${key}: ${text}`)
    ]
  })
}

describe('Jede Definition des Kerns', () => {
  it('hat Schlüssel, Vorgabe, strengsten Wert und Texte in beiden Sprachen', () => {
    expect(problems(coreSettings)).toEqual([])
    expect(problems(exampleSettings)).toEqual([])
  })

  it('die Prüfung erkennt fehlende Texte, Vorgaben außerhalb der Grenzen und falsche Schlüssel', () => {
    const wrong = {
      'Kern.x': { kind: 'toggle', scope: 'app', default: true, title: 'settingsPage.fehlt' },
      'core.y': { kind: 'number', scope: 'app', max: 1, default: 2, rights: true, strictest: 3, title },
      'core.z': { kind: 'toggle', scope: 'app', default: true, max: 5, title }
    } as const
    expect(problems(wrong)).toEqual([
      'Kern.x: Schlüssel',
      'Kern.x: settingsPage.fehlt',
      'core.y: default',
      'core.y: strictest',
      'core.z: fremd max'
    ])
  })
})
