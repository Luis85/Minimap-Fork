/** Die 22 Einstellungen ohne Rechte als Definitionen (app-rahmen/120), gegen Tabelle A der Einordnung und `SETTINGS`. */
import { readFileSync } from 'node:fs'
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { coreSettings } from '@src/shared/setting-definitions/core'
import { readSetting } from '@src/shared/setting-definitions/read'
import { settingSchema } from '@src/shared/setting-definitions/schema'
import { readSettings, settingDefaults, SETTINGS, type SettingKey } from '@src/shared/settings'

const CLASSIFICATION = '.scratch/architecture/research/einordnung/d-profildateien.md'

/** Die Zeilen aus Tabelle A: Schlüssel, Typ, Vorgabe, Zweck, Art, Geltung, je Ordner heute, trägt Rechte. */
const rows = readFileSync(CLASSIFICATION, 'utf8')
  .split('\n')
  .map((line) => line.split('|').map((cell) => cell.trim()))
const rowOf = (name: string) => rows.find((cells) => cells[1] === name)

/** Je Schlüssel seine Art und Werte an den Grenzen: angenommen und abgelehnt. */
const flag = { kind: 'toggle', yes: [true, false], no: ['true', 1, null] }
const areas = {
  kind: 'list',
  yes: [[], ['features', 'worktrees', 'notizen.seite']],
  no: ['features', {}, ['unbekannt'], ['Notizen.seite'], Array.from({ length: 200 }, () => 'features')]
}
const port = (min: number) => ({ kind: 'number', yes: [min, 65535], no: [min - 1, 65536, min + 0.5, '5000', null] })
const reader = settingDefaults().markdownReader
const history = { enabled: true, days: 1, perFile: 1, mib: 1 }
const target = { instanceId: 'claude:arbeit', kind: 'native' }

const CASES: Record<string, { kind: string; yes: unknown[]; no: unknown[] }> = {
  markdownSelection: flag,
  markdownLinkPreview: flag,
  markdownShortCode: flag,
  markdownDoubleClick: flag,
  markdownHistory: {
    kind: 'group',
    yes: [history, { enabled: false, days: 3650, perFile: 500, mib: 4096 }],
    no: [{ ...history, days: 0 }, { ...history, days: 3651 }, { ...history, perFile: 501 }, { ...history, mib: 4097 }, { enabled: true }, []] // prettier-ignore
  },
  markdownReader: {
    kind: 'group',
    yes: [{ ...reader, size: 13 }, { ...reader, size: 22, font: 'mono', width: 'narrow', leading: 'compact', theme: 'light' }], // prettier-ignore
    no: [{ ...reader, size: 12 }, { ...reader, size: 23 }, { ...reader, size: 14.5 }, { ...reader, font: 'comic' }, { ...reader, theme: 'dark' }, { ...reader, leading: 1 }, { ...reader, width: 'wide' }, {}] // prettier-ignore
  },
  autoSave: flag,
  language: { kind: 'choice', yes: ['system', 'de', 'en'], no: ['fr', null] },
  ribbonExpanded: flag,
  ribbonOrder: areas,
  ribbonHidden: areas,
  defaultProvider: { kind: 'choice', yes: ['claude', 'gemini'], no: ['codex', null] },
  preferredSessionKind: { kind: 'choice', yes: ['terminal', 'native'], no: ['chat'] },
  providerActions: {
    kind: 'group',
    yes: [{}, { 'provider-first': target, 'provider-second': 'settings', 'provider-third': 'dialog' }],
    no: [{ 'provider-first': 'start' }, { 'provider-second': { ...target, instanceId: '-a' } }, { 'provider-second': { ...target, instanceId: 'a'.repeat(129) } }, { 'provider-third': { instanceId: 'a' } }, 'dialog'] // prettier-ignore
  },
  claudeSafeMode: flag,
  setupAutoOffer: flag,
  contextThresholds: {
    kind: 'list',
    yes: [
      [1, 2, 99],
      [70, 85, 95]
    ],
    no: [[1, 2], [0, 1, 2], [1, 2, 100], [2, 2, 3], [3, 2, 1], [1, 2.5, 3], '70'] // prettier-ignore
  },
  closeButton: { kind: 'choice', yes: ['tray', 'quit'], no: ['close', null] },
  mcpEndpointPort: port(1024),
  ollamaPort: port(1),
  ollamaModel: { kind: 'text', yes: [null, 'a', 'x'.repeat(300)], no: ['', 'x'.repeat(301), 1] },
  ollamaContexts: {
    kind: 'list',
    yes: [{}, { 'qwen3:1.7b': 512, b: 1_048_576 }],
    no: [{ a: 511 }, { a: 1_048_577 }, { '': 600 }, { ['x'.repeat(301)]: 600 }, { a: '600' }, Object.fromEntries(Array.from({ length: 1001 }, (_, n) => [`m${n}`, 600]))] // prettier-ignore
  }
}

const names = Object.keys(CASES) as SettingKey[]
const definitionOf = (name: string) => coreSettings[`core.${name}` as keyof typeof coreSettings]

const updateKeys = ['core.updateAutomatically', 'core.updatePrereleases']

it('ergänzt die zwei Update-Schalter für die ganze App ohne Rechte (updates/03)', () => {
  for (const [key, value] of [
    ['updateAutomatically', true],
    ['updatePrereleases', false]
  ] as const) {
    const definition = definitionOf(key)
    expect(definition).toMatchObject({ scope: 'app', kind: 'toggle', default: value })
    expect(definition).not.toHaveProperty('rights')
    expect(settingDefaults()[key]).toBe(value)
    for (const input of flag.yes) expect(v.is(settingSchema(definition), input)).toBe(true)
    for (const input of flag.no) expect(v.is(settingSchema(definition), input)).toBe(false)
  }
})

it('sind genau die 22 aus dem Ticket, alle mit Geltung app und ohne Rechte wie in Tabelle A', () => {
  const plain = Object.entries(coreSettings).flatMap(([key, one]) => ('rights' in one ? [] : [key]))
  expect(plain.filter((key) => !updateKeys.includes(key)).sort()).toEqual(names.map((name) => `core.${name}`).sort())
  expect(names).toHaveLength(22)
  for (const name of names) {
    expect(definitionOf(name), name).toMatchObject({ scope: 'app', kind: CASES[name]!.kind })
    expect(definitionOf(name), name).not.toHaveProperty('rights')
    // `claudeSafeMode` steht dort als offen (Frage 3); der Plan führt es ohne Rechte.
    expect([rowOf(name)?.[5], rowOf(name)?.[6], rowOf(name)?.[8]], name).toEqual([
      'Einstellung',
      'app',
      name === 'claudeSafeMode' ? 'offen' : 'nein'
    ])
  }
})

describe.each(names)('%s', (name) => {
  const { yes, no } = CASES[name]!
  const definition = definitionOf(name)

  it('hat die Vorgabe aus CORE_SETTINGS', () => {
    expect(definition.default).toEqual(settingDefaults()[name])
  })

  it('zieht dieselben Grenzen wie CORE_SETTINGS', () => {
    for (const value of yes) {
      expect(v.safeParse(SETTINGS[name], value).output, JSON.stringify(value)).toEqual(value)
      expect(v.safeParse(settingSchema(definition), value).output, JSON.stringify(value)).toEqual(value)
    }
    for (const value of no) {
      const shown = JSON.stringify(value).slice(0, 80)
      expect(v.is(SETTINGS[name], value), shown).toBe(false)
      expect(v.is(settingSchema(definition), value), shown).toBe(false)
    }
  })

  it('liest auch Beschädigtes wie bisher', () => {
    for (const value of [...yes, ...no].filter((one) => !(name === 'contextThresholds' && Array.isArray(one)))) {
      const before = readSettings({ [name]: value }).values[name]
      expect(readSetting(definition, { value }).value, JSON.stringify(value).slice(0, 80)).toEqual(before)
    }
  })
})
