import { expect, it } from 'vitest'
import * as v from 'valibot'
import { settings } from '@src/shared/contract/settings'
import { noWorktrees } from '@src/main/settings'
import { absolutePath } from '@src/shared/brands'
import { harnessChange } from '@src/shared/sessions/harness-settings'
import { ownWindow, settingsProfile } from './settings-profile.testutil'

const here = absolutePath('/repo')
const other = absolutePath('/other')
const patterns = ['[wörtlich]', 'x'.repeat(256)]

it('liest vor dem ersten Speichern offene Grenzen und nimmt nach Neustart je Maß den strengeren Wert', () => {
  const profile = settingsProfile()
  const { harness } = profile.start()
  const rules = harness.rules
  expect(rules(here)).toEqual({ limits: {}, patterns: [] })
  const all = { steps: 4, timeMs: 2000 }
  const folder = { steps: 6, timeMs: 1000, costUSD: 0.125 }
  expect(harness.save({ scope: 'all', value: all, seen: {} }, ownWindow)).toEqual({ ok: true })
  expect(harness.save({ scope: 'folder', value: folder, seen: {} }, ownWindow, here)).toEqual({ ok: true })
  expect(harness.save({ scope: 'patterns', value: patterns, seen: [] }, ownWindow)).toEqual({ ok: true })
  const next = profile.start().harness.rules
  expect(next(here)).toEqual({ limits: { steps: 4, timeMs: 1000, costUSD: 0.125 }, patterns })
  expect(next(other)).toEqual({ limits: all, patterns })
  expect(profile.files()).not.toHaveProperty('settings.json')
})

it('erlaubt die Muster nur dem Besitzer und lässt eine ältere Ansicht keine neuere Liste überschreiben', async () => {
  const { layer, harness } = settingsProfile().start()
  for (const kind of ['core', 'gate', 'external', 'minimap-agent', 'device'] as const) {
    expect(await layer.set('core.harnessPatterns', patterns, { caller: { kind } })).toEqual({ reason: 'not-allowed' })
  }
  expect(await layer.set('core.harnessPatterns', patterns, { caller: { kind: 'owner' } })).toEqual({ value: patterns })
  expect(harness.save({ scope: 'patterns', value: [], seen: [] }, ownWindow)).toEqual({ reason: 'stale' })
  expect(harness.rules(here).patterns).toEqual(patterns)
  expect(harness.save({ scope: 'folder', value: { steps: 3 }, seen: {} }, ownWindow)).toEqual({ reason: 'no-folder' })
})

it('lehnt ungültige Einträge ab und nimmt keinen Ordner aus der Eingabe', () => {
  const { layer } = settingsProfile().start()
  for (const value of [[''], ['z'.repeat(257)], Array<string>(65).fill('a')]) {
    expect(v.is(harnessChange, { scope: 'patterns', value, seen: [] })).toBe(false)
    expect(layer.setNow('core.harnessPatterns', value, { caller: ownWindow })).toEqual({ reason: 'invalid' })
  }
  expect(v.is(harnessChange, { scope: 'folder', value: { steps: 1 }, seen: {}, folder: other })).toBe(false)
  expect(v.is(harnessChange, { scope: 'all', value: { costUSD: 0 }, seen: {} })).toBe(false)
})

it.each(['setting-values.json', 'folder-settings.json'])(
  'sperrt bei defekter Datei %s auch nach einem gültigen Lesen',
  (file) => {
    const profile = settingsProfile()
    const { rules } = profile.start().harness
    expect(rules(here).patterns).toEqual([])
    profile.write(file, '{')
    expect(rules(here).patterns).toBeUndefined()
  }
)

it('lässt einen Worktree die Grenze des Hauptordners nur einengen', () => {
  const worktrees = {
    ...noWorktrees,
    linkOf: (path: string) =>
      path === other ? ({ kind: 'worktree', folder: other, counterpart: here } as const) : ({ kind: 'own' } as const)
  }
  const { harness } = settingsProfile({ worktrees }).start()
  harness.save({ scope: 'folder', value: { steps: 2 }, seen: {} }, ownWindow, here)
  expect(
    harness.save({ scope: 'folder', value: { steps: 5, timeMs: 12 }, seen: { steps: 2 } }, ownWindow, other)
  ).toEqual({ ok: true })
  expect(harness.rules(other).limits).toEqual({ steps: 2, timeMs: 12 })
})

it('sperrt bei einem Fehler während der Ordnerprüfung', () => {
  const worktrees = {
    ...noWorktrees,
    linkOf: () => {
      throw new Error('IO')
    }
  }
  expect(settingsProfile({ worktrees }).start().harness.rules(here).patterns).toBeUndefined()
})

it('meldet den Hinweis am Lauf über den vorhandenen Fensterstatus, ohne Muster zu veröffentlichen', () => {
  const profile = settingsProfile()
  const first = profile.start()
  expect(first.standing()).not.toHaveProperty('redactionActive')
  first.harness.save({ scope: 'patterns', value: patterns, seen: [] }, ownWindow)
  expect(first.standing()).toMatchObject({ redactionActive: true })
  expect(profile.broadcast).toHaveBeenCalledWith(settings.standingChanged, first.standing())
  const enabled = JSON.stringify([first.standing(), profile.broadcast.mock.calls])
  for (const secret of patterns) expect(enabled).not.toContain(secret)
  const next = profile.start()
  expect(next.standing()).toMatchObject({ redactionActive: true })
  profile.broadcast.mockClear()
  next.harness.save({ scope: 'patterns', value: [], seen: patterns }, ownWindow)
  expect(next.standing()).not.toHaveProperty('redactionActive')
  expect(profile.broadcast).toHaveBeenCalledWith(settings.standingChanged, next.standing())
  const publicData = JSON.stringify([first.standing(), profile.broadcast.mock.calls, profile.published.mock.calls])
  for (const secret of patterns) expect(publicData).not.toContain(secret)
})
