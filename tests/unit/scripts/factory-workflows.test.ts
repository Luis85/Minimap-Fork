// Die Workflows des Skills factory mit Attrappen für `agent`, `parallel`, `pipeline`, `log`, `phase` und `args`: was sie am Aufruf ablehnen,
// welchen Auftrag ein Agent bekommt und was sie aus seinen Antworten machen.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

interface Asked {
  prompt: string
  label: string
  schema: { properties: Record<string, unknown> }
}
type Answer = object | null

/** Fährt einen Workflow, wie es das Werkzeug tut: Der Text nach `meta` ist der Rumpf einer asynchronen Funktion. */
async function play(name: string, args: unknown, answer: (asked: Asked) => Answer | Promise<Answer> = () => null) {
  const source = readFileSync(join('.claude', 'workflows', `${name}.js`), 'utf8').replace(
    /^export const meta/m,
    'const meta'
  )
  const asked: Asked[] = []
  const logged: string[] = []
  const agent = async (prompt: string, { label = '', schema = { properties: {} } }: Partial<Asked> = {}) => {
    const one = { prompt, label, schema }
    asked.push(one)
    return answer(one)
  }
  const parallel = (tasks: (() => Promise<unknown>)[]) => Promise.all(tasks.map((task) => task().catch(() => null)))
  const pipeline = () => Promise.reject(new Error('nicht erwartet'))
  const names = ['agent', 'parallel', 'pipeline', 'log', 'phase', 'args']
  const values = [agent, parallel, pipeline, (text: string) => logged.push(text), () => {}, args]
  const result = await new Function(...names, `return (async () => {\n${source}\n})()`)(...values)
  return { result, asked, logged }
}

const TICKET = { id: 'kasse/04', file: '.scratch/kasse/issues/04-offline.md' }
const BUILD = {
  ...{ name: 'Offline', slots: 2, rules: '/skill/writer-rules.md', main: '/klon', base: 'origin/pr-12/stand', pr: 12 },
  attribution: 'Co-Authored-By: X',
  tickets: [TICKET]
}
const built = ({ label }: Asked) => ({
  branch: `pr-12/${label.replace('/', '-')}`,
  ...{ commit: 'a'.repeat(40), built: true, report: 'fertig', questions: [], surprises: [] }
})
const failure = (name: string, args: unknown) =>
  play(name, args).then(
    () => 'kein Fehler',
    (error: Error) => error.message
  )

describe('factory-build', () => {
  it('nennt alles, was am Aufruf fehlt, statt mit null Schreibern ewig zu warten', async () => {
    expect(await failure('factory-build', undefined)).toBe(
      'factory-build, args stimmen nicht: name fehlt; rules fehlt; main fehlt; base fehlt; attribution fehlt; ' +
        'slots muss eine ganze Zahl ab 1 sein; tickets fehlt oder ist leer'
    )
  })

  it.each([
    [{ slots: 0 }, 'slots muss eine ganze Zahl ab 1 sein'],
    [{ pr: undefined }, 'pr muss die Nummer des Pull Requests sein'],
    [{ tickets: [] }, 'tickets fehlt oder ist leer'],
    [{ tickets: [{ id: 'kasse/04' }] }, 'kasse/04: file fehlt'],
    [{ tickets: [{ file: 'x.md' }] }, 'tickets[0]: id fehlt'],
    [{ tickets: [TICKET, { ...TICKET, id: 'kasse-04' }] }, 'kasse-04 steht doppelt in tickets'],
    [{ base: 'main; rm -rf ~' }, 'base ist kein Name für einen Branch'],
    [{ tickets: [{ ...TICKET, id: 'kasse/04$(x)' }] }, 'tickets[0].id ist kein Name für einen Branch'],
    [{ tickets: [{ ...TICKET, branch: '--force' }] }, 'tickets[0].branch ist kein Name für einen Branch'],
    [{ tickets: [{ ...TICKET, deps: ['kasse/03'] }] }, 'kasse/04: Vorgänger kasse/03 steht nicht davor in tickets']
  ])('lehnt %j ab', async (part, message) => {
    expect(await failure('factory-build', { ...BUILD, ...part })).toBe(`factory-build, args stimmen nicht: ${message}`)
  })

  it.each(['kasse/04', 'kasse-04'])('bildet aus der Kennung %s denselben Branch', async (id) => {
    const { asked, result } = await play('factory-build', { ...BUILD, tickets: [{ ...TICKET, id }] }, built)
    expect(asked[0]?.prompt).toContain('Branch: pr-12/kasse-04\n')
    expect(result).toEqual([expect.objectContaining({ id, built: true })])
  })

  it('sagt einem neu gestarteten Schreiber, wie er weitermacht, ohne in fremde Arbeitsbäume zu greifen', async () => {
    const { asked } = await play('factory-build', BUILD, built)
    expect(asked[0]?.prompt).toMatch(/Gibt es pr-12\/kasse-04 schon.*liest seinen Diff.*pr-12\/kasse-04-2 davon ab/s)
    expect(asked[0]?.prompt).toContain('In fremde Arbeitsbäume greifst du nicht ein.')
    expect(asked[0]?.prompt).toContain('falls sie weiterlief: `git merge --no-edit origin/pr-12/stand`')
    const resumed = await play('factory-build', { ...BUILD, tickets: [{ ...TICKET, resume: true }] }, built)
    expect(resumed.asked[0]?.prompt).toContain('`git switch pr-12/kasse-04` statt `switch -c`')
  })

  it('hält die Zahl der Schreiber ein, wartet auf Vorgänger und gibt deren wirklichen Branch weiter', async () => {
    let [running, most] = [0, 0]
    const tickets = [TICKET, { ...TICKET, id: 'kasse/05', deps: ['kasse/04'] }, { ...TICKET, id: 'lager/01' }]
    const { asked, logged } = await play('factory-build', { ...BUILD, slots: 1, tickets }, async (one) => {
      running += 1
      most = Math.max(most, running)
      await Promise.resolve()
      running -= 1
      return { ...built(one), ...(one.label === 'kasse/04' && { branch: 'pr-12/kasse-04-2' }) }
    })
    expect(most).toBe(1)
    expect(asked.find(({ label }) => label === 'kasse/05')?.prompt).toContain('git merge --no-edit pr-12/kasse-04-2')
    expect(logged[0]).toMatch(/^2 unabhängige Ketten in einem Lauf/)
  })

  it('sagt zu einem Aufruf, dessen args ein Text sind, genau das', async () => {
    const message = 'args stimmen nicht: args ist ein Text, erwartet wird das Objekt selbst'
    expect(await failure('factory-build', JSON.stringify(BUILD))).toBe(`factory-build, ${message}`)
    expect(await failure('factory-review', JSON.stringify(REVIEW))).toBe(`factory-review, ${message}`)
  })

  it.each([
    ['GRÜN, ausgelassen: quality:change', 'a', 'grün'],
    ['ROT', 'a', 'rot'],
    ['ABGEBROCHEN', 'a', 'abgebrochen'],
    ['GRÜN', 'b', 'anderer Commit']
  ])('liest aus dem Zettel „%s“ zu Commit %s…: %s', async (head, commit, checked) => {
    const delivery = `> npm\n\n${head}\nBranch pr-12/kasse-04, Commit ${commit.repeat(40)}, Basis main (x)\n\nPrüfungen: 1\n`
    const { result, logged } = await play('factory-build', BUILD, (one) => ({ ...built(one), delivery }))
    expect(result[0]).toMatchObject({ built: true, checked })
    expect(logged).toEqual([`kasse/04: gebaut, liefern: ${checked}`])
  })

  it('hält ein gebautes Ticket ohne Zettel nicht für geprüft', async () => {
    expect((await play('factory-build', BUILD, built)).result[0].checked).toBe('nicht geprüft')
  })

  it('nennt das Repository, das im Aufruf steht, sonst Minimap', async () => {
    expect((await play('factory-build', BUILD, built)).asked[0]?.prompt).toContain('im Repository Minimap (')
    expect((await play('factory-build', { ...BUILD, repo: 'Kasse' }, built)).asked[0]?.prompt).toContain(
      'im Repository Kasse ('
    )
  })
})

const REVIEW = {
  ...{ name: 'Offline', repo: '/klon', tree: '/baum', scratch: '/probe' },
  tickets: [{ ...TICKET, merges: ['abc1234'] }]
}
const criterion = (part: object = {}) => ({
  ticket: 'kasse/04',
  criterion: 'A1',
  verdict: 'belegt',
  evidence: 'Test',
  ...part
})
const finding = (part: object = {}) => ({
  ticket: 'kasse/04',
  severity: 'P2',
  place: 'a.ts:1',
  problem: 'P',
  fix: 'F',
  ...part
})
/** Antwortet je Prüfer; wer nicht genannt ist, fand nichts. */
const reviewers =
  (answers: Record<string, Answer>) =>
  ({ label }: Asked): Answer =>
    label in answers ? (answers[label] ?? null) : { findings: [], criteria: [], verdicts: [], checked: [] }

describe('factory-review', () => {
  it.each([
    [undefined, 'name fehlt; repo fehlt; scratch fehlt; tickets fehlt oder ist leer'],
    [{ ...REVIEW, tickets: [TICKET] }, 'kasse/04: merges fehlt oder ist leer'],
    [{ ...REVIEW, tickets: [{ ...TICKET, merges: [] }] }, 'kasse/04: merges fehlt oder ist leer'],
    [{ ...REVIEW, tickets: [{ ...TICKET, merges: ['abc; x'] }] }, 'kasse/04: merges nennt etwas, das kein Commit ist'],
    [{ ...REVIEW, tree: undefined, use: 'Bestellen' }, 'use braucht einen Satz und dazu tree']
  ])('lehnt %j ab', async (args, message) => {
    expect(await failure('factory-review', args)).toBe(`factory-review, args stimmen nicht: ${message}`)
  })

  it('gibt jedes nicht belegte Kriterium und jedes unbeurteilte Ticket als offen zurück', async () => {
    const tickets = ['kasse/04', 'kasse/05', 'kasse/0'].map((id) => ({ ...REVIEW.tickets[0], id }))
    const criteria = [
      criterion(),
      criterion({ criterion: 'A2', verdict: 'teilweise' }),
      criterion({ ticket: 'kasse-05 Drucker' })
    ]
    const { result, logged } = await play(
      'factory-review',
      { ...REVIEW, tickets },
      reviewers({ waechter: { findings: [], criteria } })
    )
    expect(result.open).toEqual([
      expect.objectContaining({ criterion: 'A2', verdict: 'teilweise' }),
      expect.objectContaining({ ticket: 'kasse/0', verdict: 'nicht belegt' })
    ])
    expect(logged).toEqual(['2 Kriterien offen: Das Paket ist nicht frei.'])
  })

  it('prüft ohne Befund die schwächsten Belege gegen; ein widerlegter Beleg macht das Kriterium wieder offen', async () => {
    const criteria = [criterion({ criterion: 'A0', verdict: 'teilweise' }), criterion(), criterion({ criterion: 'A2' })]
    const answers = {
      waechter: { findings: [], criteria },
      gegenprüfung: { checked: [{ index: 1, holds: false, why: 'nur Attrappe' }] }
    }
    const { result, asked } = await play('factory-review', REVIEW, reviewers(answers))
    expect(asked.at(-1)).toMatchObject({ label: 'gegenprüfung', prompt: expect.stringContaining('schwächsten Beleg') })
    expect(result.open).toEqual([
      expect.objectContaining({ criterion: 'A0' }),
      expect.objectContaining({ criterion: 'A2', verdict: 'nicht belegt', evidence: 'Beleg trägt nicht: nur Attrappe' })
    ])
  })

  it('nennt eine ausgefallene Prüfung und eine ausgefallene Gegenprüfung in failed', async () => {
    const lost = await play('factory-review', REVIEW, reviewers({ waechter: null, gegenprüfung: null }))
    expect(lost.result.failed).toEqual(['waechter', 'gegenprüfung'])
    expect(lost.result.open).toHaveLength(1)
    expect((await play('factory-review', REVIEW)).result.failed).toEqual(['waechter', 'verhalten'])
  })

  it('hält eine Gegenprüfung, die keinen Beleg nachsah, und eine Benutzung ohne Beleg für ausgefallen', async () => {
    const waechter = { findings: [], criteria: [criterion()] }
    const answers = { waechter, gegenprüfung: { checked: [{ index: 9, holds: true, why: '' }] } }
    const { result } = await play('factory-review', { ...REVIEW, use: 'Bestellen' }, reviewers(answers))
    expect(result.failed).toEqual(['benutzung', 'gegenprüfung'])
  })

  it('gibt jeden bestätigten Befund mit gegengeprüfter Stufe zurück, auch mehr als fünf P2', async () => {
    const findings = [
      finding({ severity: 'P0', place: 'p0' }),
      ...Array.from({ length: 7 }, (_, at) => finding({ place: `p2-${at}` }))
    ]
    const verdicts = findings.map((one, index) => ({
      index,
      real: index !== 1,
      reproduced: false,
      severity: index === 7 ? 'P1' : one.severity,
      why: ''
    }))
    const answers = { verhalten: { findings, criteria: [criterion()] }, gegenprüfung: { verdicts } }
    const { result, logged } = await play('factory-review', REVIEW, reviewers(answers))
    const places = (list: { place: string }[]) => list.map(({ place }) => place)
    expect(places(result.confirmed)).toEqual(['p0', 'p2-1', 'p2-2', 'p2-3', 'p2-4', 'p2-5', 'p2-6'])
    expect(places(result.refuted)).toEqual(['p2-0'])
    const more = {
      ...answers,
      gegenprüfung: { verdicts: verdicts.map((one) => ({ ...one, real: true, severity: 'P2' })) }
    }
    const second = await play('factory-review', REVIEW, reviewers(more))
    expect(second.result.confirmed).toHaveLength(8)
    expect(second.logged[0]).toMatch(/^8 P2: alle gehören in die Datei/)
    expect(logged).toEqual([])
  })

  it('schickt nur mit `use` jemanden, der das Paket benutzt, und gibt seinen Beleg zurück', async () => {
    const criteria = { findings: [], criteria: [criterion()] }
    const without = await play('factory-review', REVIEW, reviewers({ waechter: criteria }))
    expect(without.asked.map(({ label }) => label)).toEqual(['waechter', 'verhalten', 'gegenprüfung'])
    const answers = { waechter: criteria, benutzung: { findings: [], criteria: [], used: '/probe/bild.png' } }
    const used = await play('factory-review', { ...REVIEW, use: 'Er bestellt ohne Netz.' }, reviewers(answers))
    expect(used.asked[2]).toMatchObject({
      label: 'benutzung',
      prompt: expect.stringContaining('Er bestellt ohne Netz.')
    })
    expect(used.result.used).toBe('/probe/bild.png')
  })
})

it('hält jedes Schema unter 4.096 Zeichen, sonst startet der Agent im Auto-Modus nicht', async () => {
  const findings = { findings: [finding()], criteria: [] }
  const runs = [
    await play('factory-build', BUILD, built),
    await play('factory-review', { ...REVIEW, use: 'Bestellen' }),
    await play('factory-review', REVIEW, reviewers({})),
    await play('factory-review', REVIEW, reviewers({ waechter: findings }))
  ]
  const schemas = runs.flatMap(({ asked }) => asked.map(({ schema }) => JSON.stringify(schema)))
  expect(new Set(schemas).size).toBe(4)
  for (const schema of schemas) expect(schema.length).toBeLessThan(4096)
})
