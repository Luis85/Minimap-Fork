// Exporte der Cloud und Antworten der Programme werden zu Messungen und Kosten; was nicht dazugehört, wird genannt.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { readQuota } from '@scripts/leitstand/kontingent-lesen.ts'

const AT = Date.parse('2026-01-05T11:45:00Z')
const fixture = (name: string) => ({
  name,
  text: readFileSync(new URL(`../../../../fixtures/leitstand/${name}`, import.meta.url), 'utf8')
})
const read = (value: unknown, options: { account?: string } = {}) =>
  readQuota([{ name: 'x', text: typeof value === 'string' ? value : JSON.stringify(value) }], { at: AT, ...options })
const event = (info: object, created_at: string | null = '2026-01-05T11:30:00Z') => ({
  created_at,
  rate_limit_event: { internal_anthropic_catchall: { rate_limit_info: info } }
})
const seven = (part: object) => event({ unifiedWindows: { seven_day: { resetsAt: 1767718800, ...part } } })
const usage = (response: object) => ({
  type: 'control_response',
  response: { request_id: 'quota', subtype: 'success', response }
})
const week = (at: string, used: number) => ({
  account: 'Claude',
  minutes: 10080,
  at,
  used,
  resets: '2026-01-06T17:00:00Z'
})

describe('Ereignisse der Cloud', () => {
  it('liest die Hülle der Werkzeugantwort und meldet, dass es ältere Ereignisse gibt', () => {
    const found = readQuota([fixture('ereignisse-huelle.txt')], { at: AT })
    expect(found.measurements).toEqual([
      week('2026-01-05T08:00:10Z', 40),
      { account: 'Claude', minutes: 300, at: '2026-01-05T10:00:10Z', used: 10, resets: '2026-01-05T15:00:00Z' },
      week('2026-01-05T10:00:10Z', 48)
    ])
    expect(found.notices).toEqual([])
    expect(found.more).toEqual(['ereignisse-huelle.txt'])
  })

  it('liest reines JSON und Zeilen aus mehreren Dateien und zählt Ereignisse anderer Art', () => {
    const found = readQuota([fixture('ereignisse.json'), fixture('ereignisse.jsonl')], { at: AT })
    expect(found.measurements).toHaveLength(6)
    expect(found.notices).toEqual([{ source: 'ereignisse.json', reason: 'other-kind', count: 1 }])
    expect(found.more).toEqual([])
  })

  it('liest auch die Inhalte einer Werkzeugantwort als Liste von Texten', () => {
    const { text } = fixture('ereignisse-huelle.txt')
    expect(read([{ type: 'text', text }]).measurements).toHaveLength(3)
    expect(read({ content: [{ type: 'text', text }] }).measurements).toHaveLength(3)
  })

  it.each([
    [0.524, 52],
    [0.525, 53],
    [0.57, 57],
    [0.999, 99],
    [1, 100],
    [1.02, 100],
    [0, 0]
  ])('macht aus %d ganze Prozent: %d, und 100 erst, wenn es voll ist', (utilization, used) => {
    expect(read(seven({ utilization })).measurements).toMatchObject([{ used }])
  })

  it('merkt Ablehnung und zusätzlich gekauftes Kontingent und legt das Zurücksetzen auf die Minute', () => {
    const window = { resetsAt: 1767718799, status: 'rejected', utilization: 1 }
    expect(read(event({ isUsingOverage: true, unifiedWindows: { seven_day: window } })).measurements).toEqual([
      { ...week('2026-01-05T11:30:00Z', 100), limited: true, overage: true }
    ])
  })

  it('liest die ältere Form ohne Liste der Fenster und die Fenster einzelner Modelle', () => {
    const info = { rateLimitType: 'five_hour', utilization: 0.3, resetsAt: 1767625200 }
    expect(read({ type: 'rate_limit_event', timestamp: '2026-01-05T11:30:00Z', rate_limit_info: info })).toMatchObject({
      measurements: [{ minutes: 300, used: 30 }],
      notices: []
    })
    const unifiedWindows = { seven_day_opus: { utilization: 0.2 } }
    expect(read(event({ unifiedWindows })).measurements).toEqual([
      { account: 'Claude', minutes: 10080, group: 'Opus', at: '2026-01-05T11:30:00Z', used: 20 }
    ])
  })

  it.each([
    ['eine leere Datei', '', { reason: 'nothing-found' }],
    ['kein JSON', '{"a":\nnichts', { reason: 'no-json', count: 2 }],
    ['ein fremdes Objekt', { a: 1 }, { reason: 'unknown-shape' }],
    ['ein Ereignis ohne Zeit', event({}, null), { reason: 'no-time' }],
    ['eine Zeit ohne Zone', event({}, '2026-01-05T11:30:00'), { reason: 'no-time' }],
    ['ein Ereignis ohne Fenster', event({}), { reason: 'no-windows' }],
    ['ein neues Fenster', event({ unifiedWindows: { ten_day: {} } }), { reason: 'unknown-window', detail: 'ten_day' }],
    [
      'ein Fenster mit fremdem Namen',
      event({ unifiedWindows: { 'a@b <x>': {}, toString: {} } }),
      { reason: 'unknown-window', count: 2 }
    ],
    ['einen Wert unter 0', seven({ utilization: -0.1 }), { reason: 'bad-value', detail: 'seven_day' }],
    ['einen Text als Wert', seven({ utilization: '0.5' }), { reason: 'bad-value', detail: 'seven_day' }],
    ['eine unmögliche Zeit', seven({ utilization: 0.5, resetsAt: 9e15 }), { reason: 'bad-value', detail: 'seven_day' }],
    ['einen neuen Status', seven({ utilization: 0.5, status: 'paused' }), { reason: 'unknown-status' }]
  ])('nennt %s, statt es still auszulassen', (_, value, notice) => {
    expect(read(value).notices).toContainEqual({ source: 'x', count: 1, ...notice })
  })

  it('übernimmt weder Kennungen noch Zugangsdaten', () => {
    const secret = 'sk-ant-geheim'
    const window = { utilization: 0.5, token: secret, [secret]: 1 }
    const info = { accessToken: secret, unifiedWindows: { seven_day: window, [secret]: window } }
    const found = read({ ...event(info), session_id: secret, authorization: secret })
    expect(found.measurements).toHaveLength(1)
    expect(JSON.stringify(found)).not.toContain(secret)
  })
})

describe('Antworten der Programme', () => {
  it('liest get_usage mit der übergebenen Zeit', () => {
    const found = readQuota([fixture('get-usage.jsonl')], { at: AT, account: 'Claude Arbeit' })
    expect(found.measurements).toEqual([
      {
        account: 'Claude Arbeit',
        minutes: 300,
        at: '2026-01-05T11:45:00Z',
        used: 25,
        resets: '2026-01-05T15:00:00Z'
      },
      { ...week('2026-01-05T11:45:00Z', 55), account: 'Claude Arbeit' }
    ])
    expect(found.notices).toEqual([{ source: 'get-usage.jsonl', reason: 'other-kind', count: 1 }])
  })

  it('sagt, wenn die Antwort in der Cloud kein Kontingent nennt', () => {
    const found = readQuota([fixture('get-usage-cloud.jsonl')], { at: AT })
    expect(found.measurements).toEqual([])
    expect(found.notices).toContainEqual({ source: 'get-usage-cloud.jsonl', reason: 'not-available', count: 1 })
  })

  it('nennt Fenster von get_usage, die es nicht liest', () => {
    const rate_limits = { five_hour: { utilization: 'x' }, seven_day: null, seven_day_opus: { utilization: 3 } }
    expect(read(usage({ rate_limits })).notices).toEqual([
      { source: 'x', reason: 'bad-value', detail: 'five_hour', count: 1 },
      { source: 'x', reason: 'unknown-window', detail: 'seven_day_opus', count: 1 }
    ])
    expect(read(usage({})).notices).toEqual([{ source: 'x', reason: 'unknown-shape', count: 1 }])
  })

  it('nimmt über 100 als voll und verwirft ein Zurücksetzen ohne Zone, das am Rechner hinge', () => {
    const rate_limits = {
      five_hour: { utilization: 104, resets_at: '2026-01-05T15:00:00Z' },
      seven_day: { utilization: 5, resets_at: '2026-01-06T17:00:00' }
    }
    const claude = read(usage({ rate_limits }))
    expect(claude.measurements).toMatchObject([{ minutes: 300, used: 100, resets: '2026-01-05T15:00:00Z' }])
    expect(claude.notices).toEqual([{ source: 'x', reason: 'bad-value', detail: 'seven_day', count: 1 }])
    const buckets = [
      { window: '5h', remaining_fraction: -0.1 },
      { window: 'weekly', remaining_fraction: 0.5, reset_time: '2026-01-06 17:00' }
    ]
    const gemini = read({ command: { data: { groups: [{ name: 'Pro', buckets }] } } })
    expect(gemini.measurements).toMatchObject([{ minutes: 300, used: 100 }])
    expect(gemini.notices).toEqual([{ source: 'x', reason: 'bad-value', count: 1 }])
  })

  it('lässt nichts durch, was die Laufdatei danach unlesbar machte', () => {
    const buckets = [{ window: '5h', remaining_fraction: 0.5 }]
    const primary = { usedPercent: 5, windowDurationMins: 1e300 }
    for (const value of [
      { command: { data: { groups: [{ name: 'ich@beispiel.de', buckets }] } } },
      { command: { data: { groups: [{ name: 'x'.repeat(80), buckets }] } } },
      { id: 2, result: { rateLimits: { primary } } }
    ])
      expect(read(value)).toMatchObject({ measurements: [], notices: [{ reason: 'bad-value' }] })
  })

  it('liest Codex unabhängig von der Uhr, auch nach dem Zurücksetzen', () => {
    const primary = { usedPercent: 33, windowDurationMins: 300, resetsAt: 1767625200 }
    const found = read({ id: 2, result: { rateLimits: { primary, secondary: { usedPercent: 'x' } } } })
    expect(found.measurements).toEqual([
      { account: 'Codex', minutes: 300, at: '2026-01-05T11:45:00Z', used: 33, resets: '2026-01-05T15:00:00Z' }
    ])
    expect(found.notices).toEqual([{ source: 'x', reason: 'bad-value', detail: 'secondary', count: 1 }])
    expect(read({ id: 2, result: { rateLimits: {} } }).notices).toMatchObject([{ reason: 'no-windows' }])
    expect(read({ id: 2, result: null }).notices).toMatchObject([{ reason: 'unknown-shape' }])
  })

  it('liest die Modellgruppen von Gemini und nennt, was fehlt', () => {
    const buckets = [
      { window: '5h', remaining_fraction: 0.25 },
      { window: 'neu', remaining_fraction: 1 }
    ]
    const found = read({ command: { data: { groups: [{ name: 'Pro', buckets }] } } })
    expect(found.measurements).toEqual([
      { account: 'Gemini', minutes: 300, group: 'Pro', at: '2026-01-05T11:45:00Z', used: 75 }
    ])
    expect(found.notices).toEqual([{ source: 'x', reason: 'bad-value', count: 1 }])
    expect(read({ command: { data: { groups: [] } } }).notices).toMatchObject([{ reason: 'no-windows' }])
  })
})

describe('Riesige Dateien', () => {
  it('braucht für viele leere Zeilen und viele fremde Fenster keine Minuten', () => {
    expect(read(`${'\n'.repeat(300_000)}x`).notices).toEqual([{ source: 'x', reason: 'no-json', count: 1 }])
    const letters = 'abcdefghijklmnopqrst'.split('')
    const names = letters.flatMap((a) =>
      letters.flatMap((b) => letters.flatMap((c) => letters.map((d) => a + b + c + d)))
    )
    const unifiedWindows = Object.fromEntries(names.map((name) => [name, {}]))
    expect(read(event({ unifiedWindows })).notices).toHaveLength(160_000)
  })
})

describe('Kosten je Sitzung', () => {
  it('liest get_session aus mehreren Hüllen und ersetzt die Kennung der Sitzung', () => {
    const found = readQuota([fixture('sitzungen.txt')], { at: AT })
    expect(found.costs).toEqual([
      { session: expect.stringMatching(/^[0-9a-f]{16}$/), at: '2026-01-05T11:00:00Z', usd: 12.3 },
      { session: expect.stringMatching(/^[0-9a-f]{16}$/), at: '2026-01-05T11:10:00Z', usd: 1000.5 }
    ])
    expect(JSON.stringify(found)).not.toContain('beispiel')
    expect(found.notices).toEqual([])
  })

  it.each(['1e999', '-1', '"viel"'])('nennt %s als Betrag unlesbar', (amount) => {
    const text = `{"id":"a","updated_at":"2026-01-05T11:00:00Z","external_metadata":{"usage":{"cost_usd":${amount}}}}`
    expect(read(text)).toMatchObject({ costs: [], notices: [{ reason: 'bad-value', detail: 'cost_usd' }] })
  })

  it('nennt eine Sitzung ohne Kosten und eine ohne Zeit', () => {
    const external_metadata = { usage: { cost_usd: 1 } }
    expect(read({ id: 'a', updated_at: '2026-01-05T11:00:00Z', external_metadata: {} }).notices).toMatchObject([
      { reason: 'no-cost' }
    ])
    expect(read({ id: 'a', external_metadata }).notices).toMatchObject([{ reason: 'no-time' }])
    expect(read({ external_metadata }).notices).toMatchObject([{ reason: 'unknown-shape' }])
  })
})
