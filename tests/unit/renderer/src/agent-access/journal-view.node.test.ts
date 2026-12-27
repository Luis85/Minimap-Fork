/** Aus Einträgen des Journals der Erteilungen werden Sätze (agenten-zugriff/45): was geschah, wem und auf welchem Weg. */
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { journalRows } from '@src/renderer/src/agent-access/journal-view'
import { clientIdSchema } from '@src/shared/agent-api/caller'
import { grantEntrySchema } from '@src/shared/agent-api/grant-journal'

const entry = (kind: string, fields: object = {}) =>
  v.parse(grantEntrySchema, { kind, seq: 1, at: 5, holder: 'client:c1', environment: '/u', ...fields })
const clients = [{ clientId: v.parse(clientIdSchema, 'c1'), name: 'Codex' }]
const see = { level: 'see', term: 'stored', way: 'settings' }

it.each([
  ['began', {}, 'Journal begonnen', ''],
  ['resumed', {}, 'Abgleich nach einer neueren Fassung von Minimap', ''],
  ['granted', see, '„Sehen“ erteilt', 'Einstellungen · vorab erteilt'],
  [
    'raised',
    { level: 'control', before: 'see', term: '1h', way: 'window-card' },
    'von „Sehen“ auf „Steuern“ gehoben',
    'Anfrage im Fenster · 1 Std.'
  ],
  [
    'lowered',
    { ...see, level: 'view', before: 'see' },
    'von „Sehen“ auf „Ansicht“ gesenkt',
    'Einstellungen · vorab erteilt'
  ],
  ['ended', { ...see, way: 'expired' }, '„Sehen“ beendet', 'Frist abgelaufen'],
  ['blocked', { term: 'stored' }, 'auf „Aus“ gestellt', ''],
  ['unblocked', { term: 'stored', way: 'token-revoked' }, '„Aus“ aufgehoben', 'Client-Token widerrufen'],
  ['declined', { level: 'control', way: 'window-card' }, 'Anfrage nach „Steuern“ abgelehnt', 'Anfrage im Fenster'],
  ['token-revoked', { way: 'cli-revoke' }, 'Client-Token widerrufen', 'Terminal, minimap token revoke']
])('%s', (kind, fields, what, how) => {
  expect(journalRows([entry(kind, fields)], clients)).toEqual([
    { seq: 1, at: 5, name: ['began', 'resumed'].includes(kind) ? undefined : 'Codex', what, how, foreign: false }
  ])
})

it('was nicht aus Minimap kam, steht als Wort da und ist hervorgehoben', () => {
  expect(journalRows([entry('granted', { ...see, way: 'outside' })], clients)).toMatchObject([
    { how: 'außerhalb von Minimap geändert · vorab erteilt', foreign: true }
  ])
})

it('was vor dem Journal galt oder eine neuere Fassung hinterließ, steht als Wort da, nicht hervorgehoben (E303, E304)', () => {
  expect(journalRows([entry('granted', { ...see, way: 'before-journal' })], clients)).toMatchObject([
    { how: 'vor dem Journal erteilt · vorab erteilt', foreign: false }
  ])
  expect(journalRows([entry('ended', { ...see, way: 'after-newer' })], clients)).toMatchObject([
    { how: 'vorgefunden, eine neuere Fassung schrieb das Journal', foreign: false }
  ])
})

it('nennt einen widerrufenen Client beim Namen, solange sein Anlegen zu sehen ist, sonst die Kennung', () => {
  const revoked = entry('token-revoked', { holder: 'client:alt' })
  const made = entry('token-created', { holder: 'client:alt', name: 'Skript' })
  expect(journalRows([revoked, made], clients).map(({ name }) => name)).toEqual(['Skript', 'Skript'])
  expect(journalRows([revoked], clients)[0]!.name).toBe('alt')
  expect(journalRows([entry('ended', { ...see, holder: 'agent:reviewer' })], clients)[0]!.name).toBe('reviewer')
})

it('zeigt Zeichen im Namen, die die Schreibrichtung drehen oder nicht zu sehen sind, statt ihnen zu folgen', () => {
  const made = entry('token-created', { name: 'Bot\u202e' })
  expect(journalRows([made], [])[0]).toMatchObject({ name: 'Bot\ufffd', what: 'Client-Token angelegt' })
})

it.each([
  ['granted', { level: 'see' }, '„Sehen“ steht noch in den Einstellungen'],
  ['raised', { level: 'control', before: 'see' }, '„Steuern“ steht noch in den Einstellungen'],
  ['lowered', { level: 'view', before: 'see' }, '„Ansicht“ steht noch in den Einstellungen'],
  ['blocked', {}, '„Aus“ steht noch in den Einstellungen'],
  ['ended', { level: 'see' }, '„Sehen“ steht nicht in den Einstellungen'],
  ['unblocked', {}, '„Aus“ steht nicht in den Einstellungen']
])('%s ohne Speichern sagt, was in den Einstellungen steht, nicht was gilt', (kind, fields, what) => {
  const unsaved = entry(kind, { ...fields, term: 'stored', way: 'not-saved' })
  expect(journalRows([unsaved], clients)).toMatchObject([{ what, how: 'Änderung nicht gespeichert' }])
})

it('ein Ende, für das beim Start die Zeile fehlte, gilt nicht als fremd', () => {
  expect(journalRows([entry('ended', { ...see, way: 'unexplained' })], clients)).toMatchObject([
    { how: 'beim Start so vorgefunden, Weg unbekannt', foreign: false }
  ])
})

it.each([
  ['device-paired', {}, 'gekoppelt'],
  ['device-removed', {}, 'entfernt'],
  ['device-right-granted', { right: 'control' }, 'Recht „Freigaben und Terminaleingaben“ erteilt'],
  ['device-right-withdrawn', { right: 'start' }, 'Recht „Sessions starten“ entzogen']
])('%s nennt das Gerät mit dem Anfang seiner Kennung, nie seinen Hash (agenten-zugriff/59)', (kind, fields, what) => {
  const device = 'abcdef12-0000-4000-8000-000000000001'
  const line = v.parse(grantEntrySchema, { kind, seq: 1, at: 5, device, hash: 'a'.repeat(64), ...fields })
  expect(journalRows([line], [])).toEqual([{ seq: 1, at: 5, name: 'Gerät abcdef', what, how: '', foreign: false }])
})

it.each([
  ['certificate-confirmed', 'im Fenster bestätigt'],
  ['certificate-renewed', 'von Minimap erneuert']
])('%s nennt das Zertifikat mit dem Anfang seines Fingerabdrucks (agenten-zugriff/63)', (kind, what) => {
  const line = v.parse(grantEntrySchema, { kind, seq: 1, at: 5, fingerprint: '0A:1B:2C:3D' + ':FF'.repeat(28) })
  const name = 'Zertifikat 0A:1B:2C:3D'
  expect(journalRows([line], [])).toEqual([{ seq: 1, at: 5, name, what, how: '', foreign: false }])
})
