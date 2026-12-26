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
  ['granted', see, 'Codex: „Sehen“ erteilt', 'Einstellungen · vorab erteilt'],
  [
    'raised',
    { level: 'control', before: 'see', term: '1h', way: 'window-card' },
    'Codex: von „Sehen“ auf „Steuern“ gehoben',
    'Anfrage im Fenster · 1 Std.'
  ],
  [
    'lowered',
    { ...see, level: 'view', before: 'see' },
    'Codex: von „Sehen“ auf „Ansicht“ gesenkt',
    'Einstellungen · vorab erteilt'
  ],
  ['ended', { ...see, way: 'expired' }, 'Codex: „Sehen“ beendet', 'Frist abgelaufen'],
  ['blocked', { term: 'stored' }, 'Codex: auf „Aus“ gestellt', ''],
  ['unblocked', { term: 'stored', way: 'token-revoked' }, 'Codex: „Aus“ aufgehoben', 'Client-Token widerrufen'],
  [
    'declined',
    { level: 'control', way: 'window-card' },
    'Codex: Anfrage nach „Steuern“ abgelehnt',
    'Anfrage im Fenster'
  ],
  ['token-revoked', { way: 'cli-revoke' }, 'Codex: Client-Token widerrufen', 'Terminal, minimap token revoke']
])('%s', (kind, fields, what, how) => {
  expect(journalRows([entry(kind, fields)], clients)).toEqual([{ seq: 1, at: 5, what, how, foreign: false }])
})

it('was nicht aus Minimap kam, steht als Wort da und ist hervorgehoben', () => {
  expect(journalRows([entry('granted', { ...see, way: 'outside' })], clients)).toMatchObject([
    { how: 'außerhalb von Minimap geändert · vorab erteilt', foreign: true }
  ])
  expect(journalRows([entry('ended', { ...see, way: 'after-newer' })], clients)).toMatchObject([{ foreign: true }])
})

it('nennt einen widerrufenen Client beim Namen, solange sein Anlegen zu sehen ist, sonst die Kennung', () => {
  const revoked = entry('token-revoked', { holder: 'client:alt' })
  const made = entry('token-created', { holder: 'client:alt', name: 'Skript' })
  expect(journalRows([revoked, made], clients).map(({ what }) => what)).toEqual([
    'Skript: Client-Token widerrufen',
    'Skript: Client-Token angelegt'
  ])
  expect(journalRows([revoked], clients)[0]!.what).toBe('alt: Client-Token widerrufen')
  expect(journalRows([entry('ended', { ...see, holder: 'agent:reviewer' })], clients)[0]!.what).toContain('reviewer: ')
})
