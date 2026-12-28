/**
 * Die Liste „Dateien mit Zugangsdaten“ im Profil (agenten-zugriff/73, E331): Nur der Mensch im Fenster ändert sie, eine
 * Änderung gilt ab der nächsten Frage auch in einem zweiten Minimap, und unlesbar heißt Vorgabe, nie leer.
 */
import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { credentialFilesAt } from '@src/main/adapters/app-data/setting-values'
import { CREDENTIAL_FILES, type CredentialFiles } from '@src/shared/credential-files'
import type { SettingCaller } from '@src/main/ports/settings-store'
import { credentialFilesSetting } from '@src/shared/setting-definitions/credential-files'
import { readSetting } from '@src/shared/setting-definitions/read'
import type { SettingChange } from '@src/shared/settings'
import { ownWindow, settingsProfile } from '@tests/unit/main/settings/settings-profile.testutil'

const FILE = 'setting-values.json'
const KEY = 'core.credentialFiles'
const own = { patterns: ['*.geheim'], exceptions: [] }

let profile: ReturnType<typeof settingsProfile>
/** Wie jeder Prozess die Liste liest: bei jeder Frage neu. */
let listed: () => CredentialFiles
beforeEach(() => {
  profile = settingsProfile()
  listed = credentialFilesAt(profile.at)
})
type Started = ReturnType<typeof profile.start>
const choose = (settings: Started, value: CredentialFiles) =>
  settings.fromWindow({ key: 'credentialFiles', value } as SettingChange, ownWindow, undefined)

describe('wer sie ändert', () => {
  it.each<SettingCaller>([
    { kind: 'minimap-agent' },
    { kind: 'external' },
    { kind: 'device' },
    { kind: 'plugin' },
    { kind: 'core' },
    { kind: 'gate' }
  ])('$kind nicht: `set` antwortet mit `not-allowed`, und nichts ist geschrieben', async (caller) => {
    const { layer, change, get } = profile.start()
    expect(await layer.set(KEY, own, { caller })).toEqual({ reason: 'not-allowed' })
    expect(layer.setNow(KEY, own, { caller })).toEqual({ reason: 'not-allowed' })
    change({ key: 'credentialFiles', value: own }, caller)
    expect(get('credentialFiles')).toEqual(CREDENTIAL_FILES)
    expect(listed()).toEqual(CREDENTIAL_FILES)
    expect(profile.files()).toEqual({})
  })

  it('der Mensch im Fenster, auch eine leere Liste: Das ist seine Wahl', () => {
    const settings = profile.start()
    choose(settings, own)
    expect(listed()).toEqual(own)
    choose(settings, { patterns: [], exceptions: [] })
    expect(listed()).toEqual({ patterns: [], exceptions: [] })
  })

  it.each([
    { patterns: ['/config/.env'], exceptions: [] },
    { patterns: ['*'], exceptions: [] },
    { patterns: ['.env'], exceptions: ['*'] },
    { patterns: '.env', exceptions: [] },
    { patterns: ['.env'] }
  ])('ein ungültiger Wert wird auch vom Besitzer nicht gespeichert: %j', async (value) => {
    const { layer } = profile.start()
    expect(await layer.set(KEY, value, { caller: { kind: 'owner' } })).toEqual({ reason: 'invalid' })
    expect(listed()).toEqual(CREDENTIAL_FILES)
  })
})

it('ein geänderter Eintrag bleibt an seiner Stelle, und die Vorgabe steht danach in ihrer Folge', () => {
  const settings = profile.start()
  const { patterns, exceptions } = CREDENTIAL_FILES
  const changed = ['*.env', ...patterns.slice(1, 10), 'geheim.txt']
  choose(settings, { patterns: changed, exceptions: ['a.pem', ...exceptions] })
  expect(listed()).toEqual({ patterns: changed, exceptions: ['a.pem', ...exceptions] })
  choose(settings, CREDENTIAL_FILES)
  expect(listed()).toEqual(CREDENTIAL_FILES)
})

describe('zwei Minimap mit demselben Profil', () => {
  it('eine Änderung gilt im anderen ab der nächsten Frage', () => {
    const [one, other] = [profile.start(), profile.start()]
    expect(other.get('credentialFiles')).toEqual(CREDENTIAL_FILES)
    choose(one, own)
    expect(other.get('credentialFiles')).toEqual(own)
    expect(listed()).toEqual(own)
  })

  it('ein Fenster mit altem Stand nimmt ein neues Muster des anderen nicht wieder weg', () => {
    const [one, other] = [profile.start(), profile.start()]
    const seen = other.all().credentialFiles
    choose(one, { ...CREDENTIAL_FILES, patterns: [...CREDENTIAL_FILES.patterns, 'neu-*'] })
    choose(other, { patterns: [...seen.patterns, '*.kdbx'], exceptions: seen.exceptions.slice(1) })
    expect(listed().patterns).toEqual([...CREDENTIAL_FILES.patterns, 'neu-*', '*.kdbx'])
    expect(listed().exceptions).toEqual(CREDENTIAL_FILES.exceptions.slice(1))
  })
})

describe('eine Wahl, die sich nicht speichern ließ', () => {
  it('überschreibt danach nichts Strengeres, das inzwischen jemand anders speicherte', () => {
    let isBusy = false
    const settings = profile.start((data) => ({
      ...data,
      update: (...args) => (isBusy ? { ok: false, reason: 'io' } : data.update(...args))
    }))
    choose(settings, { patterns: ['.env', 'a-*'], exceptions: ['.env.example'] })
    isBusy = true
    // Beides lockert: ein Muster weg, eine Ausnahme dazu.
    choose(settings, { patterns: ['.env'], exceptions: ['.env.example', '*.txt'] })
    profile.write(FILE, { [KEY]: { patterns: ['.env', 'a-*', 'b-*'], exceptions: [] } })
    isBusy = false
    void settings.shutdown()
    expect(listed().patterns).toEqual(expect.arrayContaining(['.env', 'b-*']))
    expect(listed().exceptions).not.toContain('.env.example')
  })
})

describe('Ordner und Pfade (E360)', () => {
  const withFolders = { patterns: ['.env', 'secrets/', '.aws\\credentials'], exceptions: ['secrets/beispiel.json'] }

  it('speichert sie wie Namen, und sie gelten in jedem Prozess ab der nächsten Frage', () => {
    choose(profile.start(), withFolders)
    expect(listed()).toEqual(withFolders)
  })

  it('eine ältere App hält eine solche Liste für unlesbar, und es gilt dort die Vorgabe', () => {
    // Das Muster von vor E360, ohne Schrägstrich.
    const item = { ...credentialFilesSetting.fields.patterns.item, pattern: '^(?=.*[^*?. ])(?! )[^/\\\\:\\r\\n]*[^/\\\\:. \\r\\n]$' } // prettier-ignore
    const { patterns, exceptions } = credentialFilesSetting.fields
    const older = { ...credentialFilesSetting, fields: { patterns: { ...patterns, item }, exceptions: { ...exceptions, item } } } // prettier-ignore
    expect(readSetting(older, { value: own })).toEqual({ value: own, source: 'stored' })
    expect(readSetting(older, { value: withFolders })).toMatchObject({ value: CREDENTIAL_FILES, invalid: true })
  })

  it('eine unlesbare Liste bleibt stehen, wenn sich eine andere Einstellung ändert', () => {
    // Für diese App unlesbar, wie ein Ordner für eine ältere.
    const newer = { patterns: ['.env', '{neu}//x'], exceptions: [] }
    profile.write(FILE, { [KEY]: newer })
    const settings = profile.start()
    expect(settings.get('credentialFiles')).toEqual(CREDENTIAL_FILES)
    settings.fromWindow({ key: 'autoSave', value: true } as SettingChange, ownWindow, undefined)
    void settings.shutdown()
    expect(JSON.parse(readFileSync(profile.at(FILE), 'utf8'))).toMatchObject({ [KEY]: newer, 'core.autoSave': true })
  })
})

describe('unlesbar', () => {
  it.each<[string, unknown]>([
    ['die Datei ist kaputt', '{ kaputt'],
    ['die Datei ist neuer', { version: 99, [KEY]: own }],
    ['der Wert ist keine Gruppe', { [KEY]: [] }],
    ['ein Muster ist ungültig', { [KEY]: { patterns: ['.env', 'a//b'], exceptions: [] } }],
    ['eine Liste fehlt', { [KEY]: { patterns: [] } }],
    ['ein fremdes Feld steht darin', { [KEY]: { ...own, dazu: true } }],
    ['`null`', { [KEY]: null }]
  ])('%s: Es gilt die Vorgabe, nie eine leere Liste', (_what, content) => {
    profile.write(FILE, content)
    expect(listed()).toEqual(CREDENTIAL_FILES)
    const settings = profile.start()
    expect(settings.get('credentialFiles')).toEqual(CREDENTIAL_FILES)
    expect(settings.standing().unreadable).toContainEqual({ key: 'credentialFiles' })
  })

  it('wird sie im Lauf unlesbar, gilt sofort die Vorgabe, bis der Nutzer neu wählt', () => {
    const settings = profile.start()
    choose(settings, { patterns: [], exceptions: [] })
    profile.write(FILE, '{')
    expect(listed()).toEqual(CREDENTIAL_FILES)
    expect(settings.get('credentialFiles')).toEqual(CREDENTIAL_FILES)
    choose(settings, own)
    expect(listed()).toEqual(own)
    expect(settings.standing().unreadable).not.toContainEqual({ key: 'credentialFiles' })
  })

  it.each([
    { known: { patterns: [], exceptions: [] }, patterns: [], exceptions: [] },
    {
      known: { patterns: ['*.geheim', '.env'], exceptions: ['a.pem', '*.pub'] },
      patterns: ['*.geheim'],
      exceptions: ['*.pub']
    }
  ])('lässt sie sich im Lauf nur vorübergehend nicht lesen, gilt mindestens die Vorgabe: %j', (row) => {
    let isBusy = false
    const settings = profile.start((data) => ({
      ...data,
      read: (...args) => (isBusy ? { ok: false, reason: 'io' } : data.read(...args))
    }))
    choose(settings, row.known)
    expect(settings.credentialFiles()).toEqual(row.known)
    isBusy = true
    // Das Fenster zeigt weiter den bekannten Wert; gesperrt wird strenger.
    expect(settings.get('credentialFiles')).toEqual(row.known)
    const { patterns, exceptions } = settings.credentialFiles()
    expect([...patterns].sort()).toEqual([...CREDENTIAL_FILES.patterns, ...row.patterns].sort())
    expect(exceptions).toEqual(row.exceptions)
    isBusy = false
    expect(settings.credentialFiles()).toEqual(row.known)
  })

  it('ohne Datei und mit einer kaputten alten `settings.json` gilt die Vorgabe, ohne Hinweis: Es gab nie eine Wahl', () => {
    profile.write('settings.json', '{')
    const settings = profile.start()
    expect(settings.get('credentialFiles')).toEqual(CREDENTIAL_FILES)
    expect(settings.standing().unreadable).not.toContainEqual({ key: 'credentialFiles' })
  })

  it('was unter dem Namen in der alten `settings.json` steht, zählt nicht', () => {
    profile.write('settings.json', { credentialFiles: { patterns: [], exceptions: [] } })
    expect(profile.start().get('credentialFiles')).toEqual(CREDENTIAL_FILES)
    expect(listed()).toEqual(CREDENTIAL_FILES)
  })
})
