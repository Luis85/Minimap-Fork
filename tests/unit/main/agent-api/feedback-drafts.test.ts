/** Lokales Sichern, erneutes Öffnen und der Abgleich zwischen Fenstern (release/08). */
import { readFileSync, writeFileSync } from 'node:fs'
import * as v from 'valibot'
import { expect, it } from 'vitest'
import { jsonFeedbackDrafts } from '@src/main/adapters/app-data/feedback-profile'
import { createFeedbackDrafts } from '@src/main/agent-api/feedback-drafts'
import { feedbackEdit, refOf } from '@src/shared/feedback'
import { feedbackProfile, fields, issue, post, valueOf } from './feedback.testutil'

const attemptedAt = Date.parse('2026-12-29T05:10:15Z')

function windows() {
  const { open, path } = feedbackProfile()
  const active = new Set<string>()
  const start = () => createFeedbackDrafts(open(), active)
  return { first: start(), second: start(), active, start, path }
}

it('speichert auch eine leere Idee, jeden Zwischenschritt und einen zweiten Entwurf getrennt im Profil', () => {
  const { first, start, path } = windows()
  expect(first.list()).toEqual({ value: [] })
  const blank = { ...fields, kind: 'idea' as const, title: '', description: '', steps: '' }
  const a = valueOf(first.save({ fields: blank }))
  expect(valueOf(start().read(a.id)).fields).toEqual(blank)
  const b = valueOf(first.save({ fields }))
  const next = valueOf(first.save({ ref: refOf(a), fields: { ...blank, title: 'Ä' } }))
  expect(start().read(a.id)).toEqual({ value: next })
  expect(start().read(b.id)).toEqual({ value: b })
  expect(next.revision).toBe(a.revision + 1)
  expect(valueOf(start().list())).toHaveLength(2)
  expect(readFileSync(path, 'utf8')).toMatch(/"version":\s*1/)
})

it('schützt die neuere Eingabe vor verspätetem Schreiben, Löschen und Wiederanlegen', () => {
  const { first, second, start } = windows()
  const old = valueOf(first.save({ fields }))
  const current = valueOf(second.save({ ref: refOf(old), fields: { ...fields, description: 'Zweite Fassung' } }))
  expect(first.save({ ref: refOf(old), fields })).toEqual({ reason: 'feedback-changed' })
  expect(first.remove(old)).toEqual({ reason: 'feedback-changed' })
  expect(start().read(old.id)).toEqual({ value: current })
  expect(second.remove(current)).toEqual({ value: true })
  expect(first.save({ ref: refOf(current), fields })).toEqual({ reason: 'feedback-missing' })
  expect(first.remove(current)).toEqual({ reason: 'feedback-missing' })
  expect(start().list()).toEqual({ value: [] })
})

it('behält nach Neustart den offenen Versuch und später den Link, ohne das Konto in der Liste zu zeigen', () => {
  const { first, second, active, start } = windows()
  const draft = valueOf(first.save({ fields }))
  const sent = valueOf(first.transition(draft, { kind: 'unclear', attemptedAt, post }))
  active.add(draft.id)
  expect(second.remove(sent)).toEqual({ reason: 'feedback-busy' })
  expect(second.save({ ref: refOf(sent), fields })).toEqual({ reason: 'feedback-locked' })
  expect(start().read(draft.id)).toEqual({ value: sent })
  active.clear()
  const done = valueOf(second.transition(sent, { kind: 'published', issue }))
  expect(start().read(done.id)).toEqual({ value: done })
  expect(first.save({ ref: refOf(done), fields })).toEqual({ reason: 'feedback-locked' })
  expect(first.transition(done, { kind: 'unclear', attemptedAt, post })).toEqual({ reason: 'feedback-locked' })
  expect(valueOf(start().list())).toEqual([
    { ...refOf(done), updatedAt: done.updatedAt, title: fields.title, state: 'published' }
  ])
})

it('nimmt vom Fenster weder Versanddaten noch fremde Felder für die Sicherung an', () => {
  expect(v.is(feedbackEdit, { fields })).toBe(true)
  for (const extra of [{ status: { kind: 'published', issue } }, { author: post.author }, { url: issue.url }]) {
    expect(v.is(feedbackEdit, { fields, ...extra })).toBe(false)
    expect(v.is(feedbackEdit, { fields: { ...fields, ...extra } })).toBe(false)
  }
})

it.each([
  ['{kaputt', 'feedback-corrupt'],
  ['{"version":2,"drafts":[]}', 'feedback-newer'],
  ['{"version":1,"drafts":[{}]}', 'feedback-corrupt'],
  ['{"version":null,"drafts":[]}', 'feedback-corrupt'],
  ['{"version":0,"drafts":[]}', 'feedback-corrupt'],
  ['{"version":-1,"drafts":[]}', 'feedback-corrupt'],
  ['{"version":2.5,"drafts":[]}', 'feedback-corrupt']
])('benennt den Grund und lässt den Bestand stehen (Fall %#)', (raw, reason) => {
  const { path, first } = windows()
  writeFileSync(path, raw)
  expect(first.list()).toEqual({ reason })
  expect(first.save({ fields })).toEqual({ reason })
  expect(readFileSync(path, 'utf8')).toBe(raw)
})

it('schützt den Versandbeleg mit einem ungültigen UTF-8-Byte vor Überschreiben', () => {
  const { path, first } = windows()
  const draft = valueOf(first.save({ fields }))
  const sent = valueOf(first.transition(draft, { kind: 'unclear', attemptedAt, post }))
  const done = valueOf(first.transition(sent, { kind: 'published', issue }))
  const [before, after] = JSON.stringify({ version: 1, drafts: [done] }).split(`"body":"${post.body}"`)
  const raw = Buffer.concat([Buffer.from(`${before}"body":"`), Buffer.from([0xff]), Buffer.from(`"${after}`)])
  writeFileSync(path, raw)
  expect({
    read: first.read(done.id),
    write: first.save({ fields }),
    preserved: readFileSync(path).equals(raw)
  }).toEqual({
    read: { reason: 'feedback-corrupt' },
    write: { reason: 'feedback-corrupt' },
    preserved: true
  })
})

it('meldet eine Versionsnummer in Anführungszeichen als beschädigt und lässt die Datei stehen', () => {
  const { path, first } = windows()
  const raw = '{"version":"2","drafts":[]}'
  writeFileSync(path, raw)
  expect({ read: first.list(), write: first.save({ fields }), preserved: readFileSync(path, 'utf8') === raw }).toEqual({
    read: { reason: 'feedback-corrupt' },
    write: { reason: 'feedback-corrupt' },
    preserved: true
  })
})

it('liest und sichert gültigen Unicode trotz BOM und fehlender Versionsangabe', () => {
  const { path, first, start } = windows()
  const unicodeFields = { ...fields, description: 'Grüße aus 東京 📝 �' }
  const draft = valueOf(first.save({ fields: unicodeFields }))
  writeFileSync(path, `\uFEFF${JSON.stringify({ drafts: [draft] })}`)
  expect(first.read(draft.id)).toEqual({ value: draft })
  valueOf(first.save({ fields }))
  expect(start().read(draft.id)).toEqual({ value: draft })
})

it('der Beleg enthält auch bei einer verspäteten Antwort den Wortlaut der bestätigten Vorschau', () => {
  const { first, start } = windows()
  const draft = valueOf(first.save({ fields }))
  const sent = valueOf(first.transition(draft, { kind: 'unclear', attemptedAt, post }))
  const answer = { kind: 'published' as const, post: { ...post, title: 'Neuer Text' }, issue }
  const done = valueOf(first.transition(sent, answer))
  expect(valueOf(start().read(done.id)).status).toEqual({ kind: 'published', post, issue })
})

it('merkt sich nach einer Löschung nur die noch offenen Versuche, auch bei inzwischen geändertem Wortlaut', () => {
  const { first, start, path } = windows()
  function attempt(body: string) {
    const row = valueOf(first.save({ fields: { ...fields, description: body } }))
    return valueOf(first.transition(row, { kind: 'unclear', attemptedAt, post: { ...post, body } }))
  }
  const sent = valueOf(first.transition(attempt('A\r\nB'), { kind: 'published', issue }))
  const b = attempt('A\nB')
  const c = attempt('A\nB')
  const other = attempt('C')
  expect(first.remove(sent)).toEqual({ value: true })
  expect(JSON.parse(readFileSync(path, 'utf8'))).toEqual({
    version: 1,
    drafts: [b, c, other],
    ambiguous: [b.id, c.id, other.id]
  })
  const reopened = start()
  expect(reopened.uniqueMatch(b, issue.number)).toEqual({ value: false })
  expect(reopened.uniqueMatch(other, issue.number)).toEqual({ value: false })
  expect(reopened.uniqueMatch(other, issue.number, true)).toEqual({ value: true })
  expect(reopened.remove(b)).toEqual({ value: true })
  expect(reopened.uniqueMatch(c, issue.number)).toEqual({ value: false })
  const saved = valueOf(reopened.transition(c, { kind: 'published', issue }))
  expect(JSON.parse(readFileSync(path, 'utf8'))).toEqual({ version: 1, drafts: [saved, other], ambiguous: [other.id] })
  expect(reopened.uniqueMatch(other, issue.number, true)).toEqual({ value: false })
  const ready = valueOf(reopened.transition(other, { kind: 'draft' }))
  expect(JSON.parse(readFileSync(path, 'utf8'))).toEqual({ version: 1, drafts: [saved, ready] })
})

it('lehnt doppelte oder verwaiste Verweise und Verweise auf bearbeitbare Entwürfe ohne Überschreiben ab', () => {
  const { first, start, path } = windows()
  const draft = valueOf(first.save({ fields }))
  const pending = valueOf(first.transition(valueOf(first.save({ fields })), { kind: 'unclear', attemptedAt, post }))
  const gone = valueOf(first.save({ fields }))
  for (const ambiguous of [[pending.id, pending.id], [gone.id], [draft.id]]) {
    const raw = JSON.stringify({ version: 1, drafts: [draft, pending], ambiguous })
    writeFileSync(path, raw)
    expect(start().list()).toEqual({ reason: 'feedback-corrupt' })
    expect(first.save({ fields })).toEqual({ reason: 'feedback-corrupt' })
    expect(readFileSync(path, 'utf8')).toBe(raw)
  }
})

it('hält ungültige Kalenderdaten von der Entwurfsliste fern', () => {
  const { first, path } = windows()
  const draft = valueOf(first.save({ fields }))
  const raw = JSON.stringify({ version: 1, drafts: [{ ...draft, updatedAt: 8_640_000_000_000_001 }] })
  writeFileSync(path, raw)
  expect(first.list()).toEqual({ reason: 'feedback-corrupt' })
  expect(readFileSync(path, 'utf8')).toBe(raw)
})

it('verweigert mehrdeutige IDs und den falschen Link aus einer veränderten Profildatei', () => {
  const { first, path } = windows()
  const draft = valueOf(first.save({ fields }))
  const foreign = { ...draft, status: { kind: 'published', post, issue: { ...issue, number: 13 } } }
  for (const drafts of [[draft, draft], [foreign]]) {
    const raw = JSON.stringify({ version: 1, drafts })
    writeFileSync(path, raw)
    expect(first.list()).toEqual({ reason: 'feedback-corrupt' })
    expect(first.remove(draft)).toEqual({ reason: 'feedback-corrupt' })
    expect(readFileSync(path, 'utf8')).toBe(raw)
  }
})

it('trennt Profile und speichert einen abweichenden bestätigten Autor nur beim Beleg', () => {
  const { first, start } = windows()
  const other = windows().first
  const draft = valueOf(first.save({ fields }))
  const sent = valueOf(first.transition(draft, { kind: 'unclear', attemptedAt, post }))
  const postedBy = { id: 9, login: 'Lin' }
  const done = valueOf(first.transition(sent, { kind: 'published', issue, postedBy }))
  expect(valueOf(start().read(done.id)).status).toEqual({ kind: 'published', post, issue, postedBy })
  expect(other.read(done.id)).toEqual({ reason: 'feedback-missing' })
  expect(other.list()).toEqual({ value: [] })
  expect(valueOf(first.list())[0]).not.toHaveProperty('postedBy')
})

it('bestätigt eine Änderung erst nach dem Schreiben und verwechselt Lesefehler nicht mit einem leeren Profil', () => {
  const refused = { ok: false, reason: 'io' } as const
  const changed: unknown[] = []
  const store = jsonFeedbackDrafts({
    read: () => refused,
    update: (_file, apply) => {
      changed.push(apply(undefined))
      return refused
    }
  })
  const drafts = createFeedbackDrafts(store, new Set())
  expect(drafts.list()).toEqual({ reason: 'feedback-storage' })
  expect(drafts.save({ fields })).toEqual({ reason: 'feedback-storage' })
  expect(changed).toEqual([{ drafts: [expect.objectContaining({ fields })] }])
})
