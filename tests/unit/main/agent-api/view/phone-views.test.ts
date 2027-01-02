/** Was ein Agent über die am Handy offene Session erfährt (remote-control/252). */
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { viewHandlers } from '@src/main/agent-api/view/handlers'
import { createPhoneViews, type ReportingDevice } from '@src/main/agent-api/view/phone-views'
import type { CallerInEnvironment } from '@src/shared/agent-api/caller'
import { viewSnapshotSchema, type ViewSnapshot } from '@src/shared/agent-api/view'
import { absolutePath } from '@src/shared/brands'
import { de } from '@src/shared/i18n/de'
import type { RemoteRow } from '@src/shared/remote'
import { agentId } from '@tests/support/agent-api-example'
import { fakeViewWindows } from '@tests/fakes/views'
import { fakeWindowCapture } from '@tests/fakes/window-capture'

const HERE = absolutePath('/hier')
const THERE = absolutePath('/dort')
/** Kurz nach der festen Uhr der Fenster (10:12:03). */
const START = Date.parse('2026-12-20T10:20:00.000Z')

function phone(id: string, state: { revoked?: boolean; hidden?: boolean } = {}): ReportingDevice {
  const rows = [
    { id: 'handy-1', title: 'CSV-Export', status: 'running' },
    { id: 'handy-2', title: 'Geheimes Vorhaben', status: 'free' }
  ] as RemoteRow[]
  return {
    caller: { kind: 'device', id, control: false, start: false, environment: undefined },
    recheck: () => (state.revoked ? 'access-revoked' : undefined),
    targets: {
      session: (session) =>
        new Map([
          ['handy-1', HERE],
          ['handy-2', THERE]
        ]).get(session),
      sessionId: (session) =>
        new Map([
          ['handy-1', 'echt-1'],
          ['handy-2', 'echt-2']
        ]).get(session),
      project: () => undefined,
      hasWindow: () => true,
      allowed: async () => !state.hidden,
      sessions: { list: async () => rows } as unknown as NonNullable<ReportingDevice['targets']['sessions']>
    }
  }
}

function setup() {
  const time = { at: START }
  const phones = createPhoneViews(() => new Date(time.at))
  const { views, open } = fakeViewWindows()
  const { 'view.show': show } = viewHandlers({
    views,
    phones,
    capture: fakeWindowCapture().capture,
    words: () => ({ page: de.sidebar.pageContext, status: de.status })
  })
  async function seen(window?: string): Promise<ViewSnapshot> {
    const caller: CallerInEnvironment = { kind: 'minimap-agent', agentId, environment: HERE }
    const input = window === undefined ? {} : { window }
    const request = { caller, input, signal: new AbortController().signal }
    const scope = await show.scope(request)
    if ('reason' in scope) throw new Error(scope.reason)
    const reply = await show.run({ ...request, scope })
    if ('reason' in reply) throw new Error(reply.reason)
    return v.parse(viewSnapshotSchema, reply.value)
  }
  const subjects = async () => (await phones.phonesFor(HERE)).map(({ subject }) => subject)
  views.changed(open(1, HERE), { subject: { kind: 'page', page: 'archive' }, included: true })
  return { time, phones, seen, subjects, open, views }
}
const chat = { shown: true, session: 'handy-1', step: 1 }

describe('Die am Handy offene Session', () => {
  it('nennt Kennung, Titel, Status, Ort und seit wann, vor dem älteren Fenster', async () => {
    const { phones, seen, time } = setup()
    phones.report(phone('a'), chat)
    time.at += 20_000
    phones.report(phone('a'), { ...chat, step: 2 })
    const value = await seen()
    expect(value.phones).toEqual([
      {
        place: 'phone',
        since: '2026-12-20T10:20:00.000Z',
        observedAt: '2026-12-20T10:20:20.000Z',
        subject: { kind: 'session', sessionId: 'echt-1', title: 'CSV-Export', status: 'running' }
      }
    ])
    expect(value.latest).toBe('phone')
    expect(value.text).toMatch(
      /^Am Handy offen:\nSession · CSV-Export\nStatus: läuft\nSeit: .*\n\nWas ich gerade sehe:/
    )
  })

  it('sagt, wenn Fenster und Handy beide vor dem Nutzer sind', async () => {
    const { phones, seen, views, open } = setup()
    phones.report(phone('a'), chat)
    expect(await seen()).not.toHaveProperty('ambiguous')
    const focused = open(2, HERE, { focused: true })
    views.changed(focused, { subject: { kind: 'page', page: 'costs' }, included: true })
    expect(await seen()).toMatchObject({ ambiguous: true })
  })

  it('ohne Handy, und für ein genanntes Fenster, bleibt die Antwort, wie sie war', async () => {
    const { phones, seen } = setup()
    const before = await seen()
    expect(Object.keys(before).toSorted()).toEqual([
      'environment',
      'observedAt',
      'subject',
      'text',
      'visibility',
      'window'
    ])
    phones.report(phone('a'), chat)
    expect(await seen('window-1')).toEqual(before)
  })

  it('gilt nicht mehr, wenn das Handy es sagt, still bleibt oder seinen Zugang verliert', async () => {
    const { phones, subjects, time } = setup()
    phones.report(phone('a'), chat)
    phones.report(phone('a'), { shown: false, step: 2 })
    expect(await subjects()).toEqual([])
    phones.report(phone('a'), { ...chat, step: 3 })
    expect(await subjects()).toHaveLength(1)
    time.at += 50_000
    expect(await subjects()).toEqual([])

    const state = { revoked: false }
    phones.report(phone('b', state), chat)
    expect(await subjects()).toHaveLength(1)
    state.revoked = true
    expect(await subjects()).toEqual([])
  })

  it('lässt eine überholte Meldung liegen: „offen“ kommt erst nach dem Sperren an', async () => {
    const { phones, subjects } = setup()
    phones.report(phone('a'), { shown: false, step: 5 })
    phones.report(phone('a'), { ...chat, step: 4 })
    expect(await subjects()).toEqual([])
  })

  it('rät keine Session, wenn das Handy etwas anderes zeigt oder sie verborgen ist', async () => {
    const { phones, subjects } = setup()
    phones.report(phone('a'), { shown: true, step: 1 })
    expect(await subjects()).toEqual([{ kind: 'other-page' }])
    phones.report(phone('a'), { shown: true, session: 'unbekannt', step: 2 })
    expect(await subjects()).toEqual([{ kind: 'other-project' }])
    phones.report(phone('a', { hidden: true }), { ...chat, step: 3 })
    expect(await subjects()).toEqual([{ kind: 'other-project' }])
  })

  it('verrät von einem anderen Projekt weder Namen noch Kennung', async () => {
    const { phones, seen } = setup()
    phones.report(phone('a'), { shown: true, session: 'handy-2', step: 1 })
    const value = await seen()
    expect(value.phones?.[0]?.subject).toEqual({ kind: 'other-project' })
    expect(JSON.stringify(value)).not.toMatch(/Geheimes|echt-2|handy-2|dort/)
  })
})
