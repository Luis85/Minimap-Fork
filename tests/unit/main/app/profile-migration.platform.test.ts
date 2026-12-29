/**
 * Umzugsprobe (release/09): Ein älteres Profil geht durch den echten Zusammenbau der App, und danach ist alles noch da.
 * Die Profile unter `fixtures/profile-migration/` sind erfunden; geschrieben und vorher gelesen hat sie der Code der
 * jeweiligen Fassung (`gelesen.json`, Herkunft im README daneben). Ersetzt sind hier nur Hülle, Fenster, CLIs und Geräte.
 *
 * Eine weitere Ausgangsform: ein Ordner unter `fixtures/profile-migration/` und ein Eintrag in `FORMS`.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { jsonProfile } from '@src/main/adapters/app-data/profile'
import type { AppParts } from '@src/main/app/app-parts'
import { compose } from '@src/main/app/compose'
import type { AppData, AppFile } from '@src/main/ports/app-data'
import type { StoredWrite } from '@src/main/ports/stored-content'
import type { PlatformId } from '@src/main/ports/host-platform'
import { asObject } from '@src/shared/util/as-object'
import { fakeShell, parts, run, settle, useComposeFolder } from './compose-fakes'
import { settingsLayerOn, workContextsAt } from './profile-inventory-later.testutil'
import { inventoryOf } from './profile-inventory.testutil'
import {
  A,
  B,
  bytesIn,
  FIXTURES,
  folder,
  layOut,
  paths,
  resolved,
  type Entries,
  type Inventory
} from './profile-migration.testutil'

useComposeFolder()
const NOW = Date.UTC(2026, 11, 29, 9)
beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'], now: NOW }))
afterEach(() => void vi.useRealTimers())

/** Eine gewollte Abweichung: was aus dem alten Eintrag wird und warum. */
interface Deviation {
  why: string
  now(old: unknown, name: string): unknown
}
interface Form {
  name: string
  /** Bestände, die sich anders lesen als in der älteren Fassung. */
  deviations: Readonly<Record<string, Deviation>>
  /** Vorhandene Dateien, die der erste Start ändert. */
  changed: readonly string[]
  /** Dateien, die er neu anlegt. */
  added: readonly string[]
}

const PROFILES: Readonly<Record<string, string>> = {
  plan: 'read-only',
  acceptEdits: 'workspace',
  'accept-edits': 'workspace'
}
/** `permissionMode` oder `mode` als Kennung des Profilmodells (cli-aufrufe/28, 31). */
function withProfile(old: unknown): Entries {
  const { permissionMode, mode, ...rest } = asObject(old)
  return { ...rest, profile: PROFILES[String(permissionMode ?? mode)] }
}

/** Seit remote-control/294 merkt sich Minimap, ab wann es „gelesen“ führt. */
const CHAT_READS = 'chat-reads.json'
const approvals: Deviation = {
  why: 'zu einem Ordner gibt es mehrere erlaubte Listen; die bisherige ist die erste',
  now: (old) => [old]
}

const FORMS: readonly Form[] = [
  {
    name: 'beta-9',
    deviations: {
      neueSession: { why: 'Profilmodell statt der Wörter der CLIs (cli-aufrufe/31)', now: withProfile },
      autopilot: {
        why: 'Profilmodell statt der Wörter der CLIs (cli-aufrufe/31)',
        now: (old) => ({ ...asObject(old), config: withProfile(asObject(old)['config']) })
      },
      anordnungen: {
        why: 'Tabs statt einer Anordnung: die alte wird ein Workspace-Tab hinter dem Raster (app-rahmen/95)',
        now: (layout) => ({
          legacy: true,
          tabs: {
            version: 2,
            tabs: [
              { kind: 'loose', view: { kind: 'page', page: { kind: 'grid' } } },
              { kind: 'workspace', layout }
            ],
            front: 0,
            workspace: 1
          }
        })
      },
      anbieter: {
        why: 'kein Schalter mehr für Codex im Terminal (mehrere-konten/15), sein Programmpfad steht in `cliAufrufe`',
        now(old) {
          const { direct: _direct, ...rest } = asObject(old)
          return { ...rest, file: null }
        }
      },
      vorbereitung: approvals,
      inboxAnsicht: {
        why: 'die Einstellungen der Inbox haben keinen gemerkten Abschnitt mehr',
        now(old) {
          const { section: _section, ...preferences } = asObject(asObject(old)['preferences'])
          return { ...asObject(old), preferences }
        }
      },
      inboxZustellungen: {
        why: 'neue Grenze mit ihrer Vorgabe',
        now: (old) => ({ ...asObject(old), settings: { ...asObject(asObject(old)['settings']), stuckMinutes: 15 } })
      },
      einstellungen: {
        why: 'der Ribbon-Bereich Sessions ist im Workspace aufgegangen (`src/shared/ribbon-areas.ts`)',
        now: (old, name) => (name === 'ribbonOrder' ? ['features'] : old)
      }
    },
    // Der Programmpfad von Codex zieht nach `cli-calls.json` (cli-aufrufe/07).
    changed: ['provider-settings.json'],
    added: [
      CHAT_READS,
      'cli-calls.json',
      'folder-settings.json',
      'session-register.json',
      'setting-values.json',
      'settings-before-1.json',
      'settings-before-3.json'
    ]
  },
  { name: 'main-90a4', deviations: { vorbereitung: approvals }, changed: [], added: [CHAT_READS] }
]

const readBefore = (form: Form): Inventory =>
  resolved(JSON.parse(readFileSync(join(FIXTURES, form.name, 'gelesen.json'), 'utf8'))) as Inventory

/** Was von `form` nach dem Umzug zu lesen sein muss. */
function expected(form: Form): Inventory {
  return Object.fromEntries(
    Object.entries(readBefore(form)).map(([stock, entries]) => {
      const deviation = form.deviations[stock]
      if (!deviation) return [stock, entries]
      return [stock, Object.fromEntries(Object.entries(entries).map(([name, old]) => [name, deviation.now(old, name)]))]
    })
  )
}

/** Startet die App auf dem Profil und beendet sie wieder. `wrap` legt sich zwischen App und Dateien. */
async function start(wrap: (data: AppData) => AppData = (data) => data): Promise<void> {
  const app = compose(
    {
      ...parts(process.platform as PlatformId),
      profile: (file, log, system) => jsonProfile(wrap(createAppData(file, log)), log, system),
      workContexts: (file) => workContextsAt(file('work-contexts.sqlite')),
      settingsLayer: settingsLayerOn((file, log) => wrap(createAppData(file, log)))
    } satisfies AppParts,
    fakeShell().shell
  )
  // Der Schlüsselbund und die Sessions melden sich erst nach „bereit“.
  for (let turn = 0; turn < 20; turn++) await settle()
  app.dispose()
  await settle()
}

/** Nur die Einträge, die es schon vorher gab: Neue Bestände und Vorgaben kommen dazu, ohne dass etwas fehlt. */
function known(now: Inventory, before: Inventory): Inventory {
  return Object.fromEntries(
    Object.entries(before).map(([stock, entries]) => {
      const rows = stock === 'einstellungen' ? Object.keys(entries) : Object.keys(now[stock] ?? {})
      return [stock, Object.fromEntries(rows.map((name) => [name, now[stock]?.[name]]))]
    })
  )
}

const countOf = (inventory: Inventory) =>
  Object.fromEntries(Object.entries(inventory).map(([stock, entries]) => [stock, Object.keys(entries).length]))

const names = (files: Record<string, string>, others: Record<string, string>): string[] =>
  Object.keys(files).filter((name) => files[name] !== others[name])

describe.each(FORMS)('Umzug eines Profils: $name', (form) => {
  beforeEach(() => layOut(form.name, run.folder))

  it('zählt und liest nach dem ersten Start jeden Bestand wie die ältere Fassung', async () => {
    await start()
    const target = expected(form)
    const now = known(await inventoryOf(run.folder), target)
    expect(countOf(now)).toEqual(countOf(readBefore(form)))
    expect(now).toEqual(target)
  })

  it('ändert nur die genannten Dateien; alle übrigen bleiben Byte für Byte', async () => {
    const before = bytesIn(run.folder)
    await start()
    const after = bytesIn(run.folder)
    expect(names(before, after)).toEqual(form.changed)
    expect(
      Object.keys(after)
        .filter((name) => !(name in before))
        .toSorted()
    ).toEqual([...form.added].toSorted())
  })

  it('lässt beim zweiten Start alles, wie es ist', async () => {
    await start()
    const first = bytesIn(run.folder)
    vi.setSystemTime(NOW + 86_400_000)
    await start()
    expect(bytesIn(run.folder)).toEqual(first)
  })

  it('verliert auch nach dem ersten vollständigen Sichern der Chats keinen', async () => {
    await start()
    const { history } = jsonProfile(
      createAppData((name) => join(run.folder, name)),
      { error: vi.fn() },
      paths
    )
    const stored = history.load()
    if ('reason' in stored) throw new Error(stored.reason)
    expect(history.replace(stored.value)).toEqual({ value: true })
    expect((await inventoryOf(run.folder))['chats']).toEqual(readBefore(form)['chats'])
  })
})

/** Ab der Änderung `left` erreicht nichts mehr die Platte, wie nach einem harten Ende; davon bleibt ein halber Entwurf. */
function endsAfter(left: number) {
  const writes = { done: 0 }
  function dying(write: (data: AppData) => StoredWrite, data: AppData, file: AppFile): StoredWrite {
    if (writes.done >= left) {
      if (writes.done === left) writeFileSync(join(run.folder, `${file}.1.1.tmp`), '{ "version": 1, "ha')
      writes.done = Infinity
      return { ok: false, reason: 'io' }
    }
    const written = write(data)
    if (written.ok) writes.done += 1
    return written
  }
  const wrap = (data: AppData): AppData => ({
    ...data,
    setKey: (file, key, value) => dying((own) => own.setKey(file, key, value), data, file),
    update: (file, change, options) => dying((own) => own.update(file, change, options), data, file)
  })
  return { wrap, writes }
}

const withoutDrafts = (files: Record<string, string>) =>
  Object.fromEntries(Object.entries(files).filter(([name]) => !name.endsWith('.tmp')))

describe('Abbruch während des Umzugs', () => {
  const [form] = FORMS as [Form]

  it(
    'verliert nach keinem Schreiben etwas, und der nächste Start führt den Umzug zu Ende',
    { timeout: 30_000 },
    async () => {
      layOut(form.name, run.folder)
      const counted = endsAfter(Infinity)
      await start(counted.wrap)
      const whole = bytesIn(run.folder)
      // Mindestens einmal je Datei, die der Umzug anfasst.
      expect(counted.writes.done).toBeGreaterThanOrEqual(form.added.length + form.changed.length)

      for (let left = 0; left < counted.writes.done; left++) {
        layOut(form.name, run.folder)
        const before = bytesIn(run.folder)
        const cut = endsAfter(left)
        await start(cut.wrap)
        const broken = bytesIn(run.folder)
        expect(
          names(before, broken).filter((name) => !form.changed.includes(name)),
          `Abbruch nach ${left}`
        ).toEqual([])
        expect(broken, `Abbruch nach ${left}`).not.toEqual(whole)
        await start()
        expect(withoutDrafts(bytesIn(run.folder)), `Abbruch nach ${left}`).toEqual(whole)
      }
    }
  )
})

it('kennt die zwei Ordner und das Programm der Beispiele unter dem Pfad dieses Systems', () => {
  layOut('beta-9', run.folder)
  const files = bytesIn(run.folder)
  expect(Object.values(files).join('')).not.toMatch(/\{\{(?:ordner|schluessel|pruefwert|kurzwert):/)
  expect(JSON.parse(files['environments.json']!)).toMatchObject({ entries: [{ path: A }, { path: B }] })
  expect(JSON.parse(files['provider-settings.json']!)).toMatchObject({ file: folder('Programme/codex neu/codex') })
})
