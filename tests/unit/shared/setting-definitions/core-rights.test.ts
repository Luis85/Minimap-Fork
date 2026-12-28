/** Die neun Einstellungen des Kerns mit Rechten (app-rahmen/133) und die Liste der Zugangsdaten (agenten-zugriff/73): Merkmal, strengster Wert, Geltung und dieselben Grenzen. */
import { CREDENTIAL_FILES } from '@src/shared/credential-files'
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { coreSettings } from '@src/shared/setting-definitions/core'
import { storageOf, type SettingDefinition } from '@src/shared/setting-definitions/definition'
import { settingSchema } from '@src/shared/setting-definitions/schema'
import { settingDefaults, SETTINGS, type SettingKey } from '@src/shared/settings'

const ref = { secret: '0b0e7a3c-6f0e-4d0b-9f43-2f6f1c1f0a11' }
const stdio = (env?: unknown) => ({ name: 'a', transport: { type: 'stdio', command: 'x', args: ['-y'], ...(env !== undefined && { env }) } }) // prettier-ignore
const holder = (key: string) => ({ [key]: 'see' })
const flag = { yes: [true, false], no: ['true', 1, null] }

/** Je Schlüssel der strengste Wert und Werte an den Grenzen; je Ordner der Wert eines Ordners. */
const CASES: Partial<Record<SettingKey, { strictest: unknown; yes: unknown[]; no: unknown[]; folder?: true }>> = {
  mcpServerExtensions: { ...flag, strictest: false },
  mcpServerInbox: { ...flag, strictest: false },
  mcpServerMinimap: { ...flag, strictest: false },
  mcpEndpointAutoStart: { ...flag, strictest: false },
  pluginSwitches: {
    strictest: { '*': 'off' },
    yes: [{}, { canvas: 'on', 'design-studio': 'off', '*': 'off' }],
    no: [{ canvas: 'aus' }, { Canvas: 'on' }, { '**': 'off' }, { ['a'.repeat(101)]: 'on' }, 5]
  },
  markdownImageAccess: {
    folder: true,
    strictest: {},
    yes: [{}, { 'x.example.org': 'allow', 'y.example.org': 'block' }],
    no: [{ 'x.example.org': 'ask' }, { ['a'.repeat(254)]: 'allow' }, 5]
  },
  agentApiAccess: {
    folder: true,
    strictest: {},
    yes: [
      {},
      holder('agent:reviewer'),
      holder(`agent:${'a'.repeat(100)}`),
      holder('client:A_b-1'),
      { 'client:a': 'off' }
    ],
    no: [holder('agent:Reviewer'), holder('agent:a-'), holder(`agent:${'a'.repeat(101)}`), holder('client:'), holder(`client:${'a'.repeat(65)}`), holder('human:a'), { 'client:a': 'alles' }, 5] // prettier-ignore
  },
  credentialFiles: {
    strictest: CREDENTIAL_FILES,
    yes: [
      { patterns: [], exceptions: [] },
      { patterns: ['.env.*', 'ä ?*.x', 'a'.repeat(100)], exceptions: ['*.pub'] },
      { patterns: ['secrets/', '.aws\\credentials', 'a/b'], exceptions: ['secrets/a.json'] }
    ],
    no: [
      {},
      [],
      ...['', '*', '/a', '\\a', 'C:/a', '~/a', '../a', 'a//b', '*/', 'a:b', ' a', 'a.', 'a\nb', 'a'.repeat(101)].map(
        (one) => ({
          patterns: [one],
          exceptions: []
        })
      ),
      { patterns: Array.from({ length: 201 }, (_, index) => `a${index}`), exceptions: [] }
    ]
  },
  ollamaMcpServers: { strictest: [], yes: [[], [stdio()], [stdio({ KEY: ref })]], no: [[stdio({ KEY: 'geheim' })], [stdio({ '1K': ref })], [{ name: 'a__b', transport: stdio().transport }], {}] }, // prettier-ignore
  ollamaFolderMcpServers: {
    folder: true,
    strictest: [],
    yes: [[], [stdio({ KEY: ref })]],
    no: [[stdio({ KEY: 'geheim' })]]
  }
}

const names = Object.keys(CASES) as SettingKey[]
const definitionOf = (name: string) => coreSettings[`core.${name}` as keyof typeof coreSettings] as Exclude<SettingDefinition, { kind: 'secret' }> // prettier-ignore

it('sind die neun aus app-rahmen/133, die Liste der Zugangsdaten und drei Werte aus agent-harness/17', () => {
  const withRights = Object.entries(coreSettings).flatMap(([key, one]) => ('rights' in one ? [key] : []))
  const harness = ['core.harnessLimits', 'core.harnessFolderLimits', 'core.harnessPatterns']
  expect(withRights.sort()).toEqual([...names.map((name) => `core.${name}`), ...harness].sort())
  expect(names).toHaveLength(10)
})

it('nimmt eine Liste nie als Objekt, anders als das Schema von `SETTINGS`: Sie gälte als leer statt als unlesbar', () => {
  for (const name of ['pluginSwitches', 'markdownImageAccess', 'agentApiAccess'])
    expect(v.is(settingSchema(definitionOf(name)), []), name).toBe(false)
})

describe.each(names)('%s', (name) => {
  const { strictest, yes, no, folder } = CASES[name]!
  const definition = definitionOf(name)
  /** Der Wert, wie ihn die Liste `SETTINGS` kennt: je Ordner ein Objekt. */
  const listed = (value: unknown) => (folder ? { '/a': value } : value)

  it('trägt Rechte, nennt den strengsten Wert und liegt im Profil', () => {
    expect(definition).toMatchObject({ rights: true, strictest })
    expect(storageOf(definition)).toBe(folder ? 'local' : 'app')
    if (folder) expect(definition).toMatchObject({ scope: 'folder', local: true })
    else expect(definition.default).toEqual(settingDefaults()[name])
  })

  it('zieht dieselben Grenzen wie der Vertrag der Fenster', () => {
    for (const value of yes) {
      expect(v.is(SETTINGS[name], listed(value)), JSON.stringify(value)).toBe(true)
      expect(v.safeParse(settingSchema(definition), value).output, JSON.stringify(value)).toEqual(value)
    }
    for (const value of no) {
      expect(v.is(SETTINGS[name], listed(value)), JSON.stringify(value).slice(0, 80)).toBe(false)
      expect(v.is(settingSchema(definition), value), JSON.stringify(value).slice(0, 80)).toBe(false)
    }
  })
})
