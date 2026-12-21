/**
 * Der Prompt der Inbox (cli-aufrufe/18): Rahmen und Abschnittsnamen aus dem Katalog, Inhalte des Nutzers über
 * Platzhalter, Kürzen je Abschnitt mit Kopf, `[…]` und Ende. Den ganzen Wortlaut prüfen die Aufzeichnungen unter
 * `tests/unit/main/prompts/recordings/inbox-*.test.ts`.
 */
import { describe, expect, it } from 'vitest'
import { PROMPT_CATALOGUE } from '@src/shared/prompts/catalogue'
import { CLIP_MARK, measure } from '@src/shared/prompts/clip'
import {
  assignmentInput,
  legacyInboxPrompt,
  managedInboxPrompt,
  type InboxPrompt,
  type ManagedInboxPrompt
} from '@src/shared/prompts/inbox'
import type { PromptTextId } from '@src/shared/prompts/texts/ids'

const de = (id: PromptTextId) => PROMPT_CATALOGUE.texts.de[id]
const en = (id: PromptTextId) => PROMPT_CATALOGUE.texts.en[id]
const bytes = (text: string) => measure(text, 'bytes')

const base: InboxPrompt = {
  role: 'Arbeite an der gestellten Frage.',
  recipients: ['human:owner', 'agent:tester'],
  from: 'human:owner',
  assignment: assignmentInput('Prüfe die Anmeldung.', [
    { kind: 'ticket', path: '.scratch/a/issues/01.md' },
    { kind: 'epic', id: 'konto' }
  ]),
  history: [{ from: 'human:owner', body: 'Erste Frage.' }]
}

const managed: ManagedInboxPrompt = {
  ...base,
  thread: 'faden',
  message: 'nachricht',
  actor: 'agent:architekt',
  delegation: true,
  requirements: '{"kind":"assignment"}',
  parent: { id: 'eltern', body: 'Elternfrage' }
}

describe('Verweise als PromptInput', () => {
  it('nimmt Pfad oder Kennung, ohne Inhalt: Pfade werden für den Turn nicht gelesen', () => {
    expect(base.assignment).toEqual({
      text: 'Prüfe die Anmeldung.',
      references: [
        { path: '.scratch/a/issues/01.md', content: '' },
        { path: 'konto', content: '' }
      ],
      images: [],
      skills: []
    })
  })
})

describe('Abschnitte aus dem Katalog', () => {
  it('der alte Weg setzt jeden Abschnittsnamen der Sprache ein', () => {
    const prompt = legacyInboxPrompt(base, de)
    expect(prompt).toBe(
      'Rolle:\nArbeite an der gestellten Frage.\n\nErlaubte Empfänger: human:owner, agent:tester\n\n' +
        'Auftrag von human:owner:\nPrüfe die Anmeldung.\nVerweise: .scratch/a/issues/01.md, konto\n\n' +
        'Verlauf:\nhuman:owner\nErste Frage.'
    )
  })

  it('der verwaltete Weg nimmt Rahmen, Delegation und Abschnitte der Sprache', () => {
    const prompt = managedInboxPrompt(managed, de)
    expect(prompt.split('\n\n')).toEqual([
      'Rolle: Arbeite an der gestellten Frage.',
      'Erlaubte Empfänger: human:owner, agent:tester',
      de('inbox.delegation'),
      'Gespräch: faden · Nachricht: nachricht · Akteur: agent:architekt',
      de('inbox.frame'),
      'Auftrag von human:owner:\nPrüfe die Anmeldung.',
      'Anforderungen und Verweise: {"kind":"assignment"}',
      'Elternnachricht eltern:\nElternfrage',
      'Jüngster Verlauf:\nhuman:owner\nErste Frage.'
    ])
  })

  it('Rolle und Vorlage sind Inhalte des Nutzers: ein Platzhalter darin bleibt stehen', () => {
    const own = { ...managed, role: 'Rolle {{from}} $& {{thread}}', template: 'Vorlage {{actor}}' }
    expect(managedInboxPrompt(own, en)).toContain('Role: Rolle {{from}} $& {{thread}}\nVorlage {{actor}}\n\n')
    expect(legacyInboxPrompt(own, en)).toContain('Role:\nRolle {{from}} $& {{thread}}\n\nVorlage {{actor}}\n\n')
  })

  it('ein überschriebener Abschnitt wirkt mit seinen Platzhaltern', () => {
    const text = (id: PromptTextId) => (id === 'inbox.section.assignment' ? 'Von {{from}}, bitte:' : en(id))
    expect(managedInboxPrompt(managed, text)).toContain('\n\nVon human:owner, bitte:\nPrüfe die Anmeldung.\n\n')
  })
})

describe('Kürzen je Abschnitt (Kopf, […], Ende)', () => {
  const long = 'ä'.repeat(20_000) + '🙂 Ende des Auftrags'

  it('der verwaltete Auftrag behält Kopf und Ende an Zeichengrenzen', () => {
    const prompt = managedInboxPrompt({ ...managed, assignment: assignmentInput(long, []) }, en)
    const section = prompt.split('\n\n').find((part) => part.startsWith('Assignment from'))!
    const body = section.slice(section.indexOf('\n') + 1)
    expect(body).toContain(CLIP_MARK)
    expect(body.endsWith('🙂 Ende des Auftrags')).toBe(true)
    expect(body.startsWith('ää')).toBe(true)
    expect(body).not.toContain('\uFFFD')
    expect(bytes(body)).toBeLessThanOrEqual(24_576)
  })

  it('der alte Verlauf behält jetzt auch den Kopf, nicht nur das Ende', () => {
    const history = [
      { from: 'human:owner', body: 'Erste Frage ' + 'ö'.repeat(40_000) },
      { from: 'agent:tester', body: 'Letzte Antwort' }
    ]
    const prompt = legacyInboxPrompt({ ...base, history }, en)
    const kept = prompt.slice(prompt.indexOf('History:\n') + 'History:\n'.length)
    expect(kept.startsWith('human:owner\nErste Frage ')).toBe(true)
    expect(kept.endsWith('agent:tester\nLetzte Antwort')).toBe(true)
    expect(kept).toContain(CLIP_MARK)
    expect(prompt).not.toContain('\uFFFD')
    expect(prompt).not.toContain('History truncated')
    expect(bytes(prompt)).toBeLessThanOrEqual(64 * 1024)
  })

  it('die alte Rolle behält die erlaubten Empfänger am Ende', () => {
    const prompt = legacyInboxPrompt({ ...base, role: 'ü'.repeat(20_000) }, en)
    const role = prompt.slice(0, prompt.indexOf('\n\nAssignment from'))
    expect(role).toContain(CLIP_MARK)
    expect(role.endsWith('Allowed recipients: human:owner, agent:tester')).toBe(true)
    expect(bytes(role)).toBeLessThanOrEqual(16 * 1024 + bytes('Role:\n'))
  })
})
