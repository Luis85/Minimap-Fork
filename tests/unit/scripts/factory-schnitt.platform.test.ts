// `npm run factory -- schnitt` als Prozess: `gh` ist ein Programm auf dem Pfad, das wie die REST-Schnittstelle antwortet.
// Ein solches Programm ohne Endung startet nur unter POSIX, ebenso das Signal, das eine Prüfung wegnimmt.
import { describe, expect, it } from 'vitest'
import { type Shop, shop } from './factory.testutil.ts'

const REPOSITORY = 'repos/acme/kasse'
const OLD_RUN = '2026-01-05T10:00:00Z'
const NEW_RUN = '2026-01-05T11:00:00Z'

const run = (commit: string, part: object = {}) => ({
  id: 7,
  path: '.github/workflows/checks.yml',
  head_sha: commit,
  status: 'completed',
  conclusion: 'success',
  created_at: OLD_RUN,
  ...part
})
const job = (name: string, conclusion: string | null = 'success') => ({
  name,
  status: conclusion ? 'completed' : 'in_progress',
  conclusion
})

interface Ci {
  runs: (commit: string) => object[]
  jobs?: object[]
}

/** Ein Stand auf `main` mit Remote auf GitHub, dessen Läufe `ci` beschreibt. */
function cutWith(ci: Ci, files: Record<string, string> = { 'src/kasse.ts': 'export const x = 2\n' }) {
  const at = shop()
  at.git('remote', 'add', 'fork', 'https://github.com/acme/kasse.git')
  at.git('switch', '-q', '-c', 'pr-12/stand')
  const commit = at.commit(files)
  at.gh({
    [`${REPOSITORY}/actions/runs?head_sha=${commit}`]: { workflow_runs: ci.runs(commit) },
    [`${REPOSITORY}/actions/runs/7/jobs`]: { jobs: ci.jobs ?? [job('CI grün')] }
  })
  return { at, commit }
}
const GREEN: Ci = { runs: (commit) => [run(commit)] }

function look(at: Shop, commit: string, more: string[] = []) {
  const { exit, json } = at.factory(['schnitt', commit, '--basis', 'main', '--json', ...more])
  const cut: { result: string; checks: { name: string; state: string; text: string }[] } = json()
  return { exit, result: cut.result, of: (name: string) => cut.checks.filter((one) => one.name === name) }
}

/** Die Laufdatei der Leitung auf ihrem Branch; `git switch` führt danach zurück auf den Stand. */
function lead(at: Shop, content: object) {
  at.git('switch', '-q', '-c', 'factory/kasse/art-director', 'main')
  at.commit({ '.scratch/kasse/factory/lauf.json': JSON.stringify({ title: 'Kasse', ...content }) })
  at.git('switch', '-q', 'pr-12/stand')
}

/** Der grüne Lauf aus `GREEN`, auf einem späteren Commit. */
const greenOn = (at: Shop, commit: string) =>
  at.gh({
    [`${REPOSITORY}/actions/runs?head_sha=${commit}`]: { workflow_runs: [run(commit)] },
    [`${REPOSITORY}/actions/runs/7/jobs`]: { jobs: [job('CI grün')] }
  })

/** Ein freies Paket mit diesem Commit und daneben `pack` mit einem offenen P0. */
const withFree = (commit: string, pack: { id: string; [field: string]: unknown }) => ({
  packages: [{ id: 'offline', commit, review: { verdict: 'frei', commit } }, pack],
  findings: [{ id: 'K2', package: pack.id, severity: 'P0', title: 'Bon weg', state: 'offen' }]
})

describe.skipIf(process.platform === 'win32')('npm run factory -- schnitt', { timeout: 60_000 }, () => {
  it('besteht mit main, grünem Lauf auf genau diesem Commit und freiem Paket mit vollem Hash', () => {
    const { at, commit } = cutWith(GREEN)
    lead(at, {
      packages: [
        {
          id: 'offline',
          commit: commit.slice(0, 9),
          tickets: [{ id: 'kasse/04', merges: [commit] }],
          review: { verdict: 'frei', commit }
        },
        { id: 'spaeter', started: true, tickets: ['kasse/05'] }
      ],
      findings: [
        { id: 'K1', package: 'offline', severity: 'P2', title: 'Kleinigkeit', state: 'offen' },
        { id: 'K2', package: 'spaeter', severity: 'P0', title: 'Fehlt noch', state: 'offen' }
      ]
    })
    const { exit, result, of } = look(at, 'pr-12/stand', ['--laufdateien'])
    expect([exit, result]).toEqual([0, 'bestanden'])
    expect(of('CI-Lauf')).toEqual([{ name: 'CI-Lauf', state: 'bestanden', text: 'Lauf 7 in acme/kasse: „CI grün“' }])
    expect(of('Paket offline')[0]?.state).toBe('bestanden')
    expect(of('Paket spaeter')).toEqual([])
    expect(of('Nicht in diesem Commit')).toEqual([
      { name: 'Nicht in diesem Commit', state: 'Hinweis', text: 'spaeter (1 P0 oder P1 offen)' }
    ])
  })

  it.each<[string, Record<string, string>, string]>([
    ['als Merge seines Branches', { 'src/fuenf.ts': 'export {}\n' }, "Merge branch 'pr-12/kasse-05' into pr-12/stand"],
    ['als einzelner Commit', { 'src/fuenf.ts': 'export {}\n' }, 'kasse/05-bon: gebaut'],
    [
      'als Textticket mit einem Merge, der nur Text ändert',
      { '.scratch/kasse/issues/05-adr.md': '# ADR zum Bon\n', 'docs/bon.md': '# Bon\n' },
      'kasse/05 gemergt'
    ],
    [
      'laut Stufe im Ticket',
      { '.scratch/kasse/issues/05-bon.md': '---\nstage: build\n---\n\n# Bon drucken\n' },
      'Board nachgetragen'
    ]
  ])('findet ein Paket ohne eingetragenen Commit in Git: %s', (_, files, message) => {
    const { at } = cutWith(GREEN)
    const commit = at.commit(files, message)
    greenOn(at, commit)
    lead(at, withFree(commit, { id: 'drucker', started: true, tickets: ['kasse/05'] }))
    const { exit, result, of } = look(at, commit, ['--laufdateien'])
    expect([exit, result]).toEqual([1, 'nicht bestanden'])
    expect(of('Paket drucker')[0]).toMatchObject({
      state: 'nicht bestanden',
      text: 'kasse/05 steckt im Schnitt, die Laufdatei nennt keinen Commit des Pakets'
    })
    expect(of('Offene P0 und P1')[0]).toMatchObject({ state: 'nicht bestanden', text: 'P0 K2 Bon weg' })
  })

  it('findet das Ticket auch in einem Merge, der über einen anderen Stand hineinkam', () => {
    const { at } = cutWith(GREEN)
    at.git('switch', '-q', '-c', 'pr-12/kasse-05')
    at.commit({ 'src/fuenf.ts': 'export {}\n' }, 'Bon')
    at.git('switch', '-q', '-c', 'pr-12/stand-m2', 'pr-12/stand')
    at.commit({ 'src/zwei.ts': 'export {}\n' }, 'zwei')
    const say = (from: string, message: string) =>
      at.git('-c', 'user.name=t', '-c', 'user.email=t@t', 'merge', '-q', '--no-ff', '-m', message, from)
    say('pr-12/kasse-05', 'kasse/05 gemergt')
    at.git('switch', '-q', 'pr-12/stand')
    say('pr-12/stand-m2', 'Stand m2 dazu')
    const commit = at.git('rev-parse', 'HEAD')
    greenOn(at, commit)
    lead(at, withFree(commit, { id: 'drucker', tickets: [{ id: 'kasse/5', merges: [] }] }))
    expect(look(at, commit, ['--laufdateien']).of('Paket drucker')[0]?.state).toBe('nicht bestanden')
  })

  it('sagt „nicht geprüft“ zu einem Paket ohne Commit und Ticket, und zählt nachgetragenen Tickettext nicht als gebaut', () => {
    const { at } = cutWith(GREEN)
    const commit = at.commit({ '.scratch/kasse/issues/05-bon.md': '# Bon drucken\n' }, 'kasse/05: Ticket')
    greenOn(at, commit)
    lead(at, withFree(commit, { id: 'drucker', started: true, tickets: ['kasse/05'] }))
    const later = look(at, commit, ['--laufdateien'])
    expect([later.result, later.of('Nicht in diesem Commit')[0]?.text]).toEqual([
      'bestanden',
      'drucker (1 P0 oder P1 offen)'
    ])
    at.git('branch', '-D', 'factory/kasse/art-director')
    lead(at, { ...withFree(commit, { id: 'drucker', started: true }), findings: [] })
    const { exit, result, of } = look(at, commit, ['--laufdateien'])
    expect([exit, result, of('Paket drucker')[0]?.state]).toEqual([1, 'unvollständig', 'nicht geprüft'])
  })

  it('sagt ohne die Datei eines Fachbereichs nicht, es gebe keinen offenen P0 oder P1', () => {
    const { at, commit } = cutWith(GREEN)
    const departments = [{ id: 'review', title: 'Review', branch: 'fork/pr-12/reviews', file: 'review.json' }]
    lead(at, { departments, packages: [{ id: 'offline', commit, review: { verdict: 'frei', commit } }] })
    expect(look(at, commit, ['--laufdateien']).of('Offene P0 und P1')[0]).toMatchObject({
      state: 'nicht geprüft',
      text: expect.stringContaining('nicht jede Laufdatei')
    })
  })

  it('hält Befunde unter einem falschen Feldnamen in lauf.json für ungelesen', () => {
    const { at, commit } = cutWith(GREEN)
    const packages = [{ id: 'offline', commit, review: { verdict: 'frei', commit } }]
    lead(at, { packages, befunde: [{ id: 'K1', package: 'offline', severity: 'P0', title: 'Weg' }] })
    const { result, of } = look(at, commit, ['--laufdateien'])
    expect([result, of('Laufdateien')[0]?.state]).toEqual(['unvollständig', 'nicht geprüft'])
  })

  it('nennt nach einem Entwurf, welche Regeltests liefen, und behauptet es nur nach „CI grün“ von allen', () => {
    const { at, commit } = cutWith({ runs: (c) => [run(c)], jobs: [job('Entwurf grün')] })
    const draft = look(at, commit)
    expect(draft.of('Regeltests')[0]?.text).toMatch(/nur feste-texte, .*adr-nummern$/)
    expect(draft.of('Übrige Regeltests')).toMatchObject([
      { state: 'Hinweis', text: expect.stringContaining('nicht gefahren') }
    ])
    const full = cutWith(GREEN)
    const ready = look(full.at, full.commit)
    expect(ready.of('Regeltests')[0]?.text).toMatch(/: alle$/)
    expect(ready.of('Übrige Regeltests')).toEqual([])
  })

  it('ist ohne --laufdateien nie bestanden, sondern unvollständig', () => {
    const { at, commit } = cutWith(GREEN)
    const { exit, result, of } = look(at, commit)
    expect([exit, result, of('Urteile und Befunde')[0]?.state]).toEqual([1, 'unvollständig', 'nicht geprüft'])
  })

  it.each<[string, Ci, string, RegExp]>([
    [
      'einem Lauf auf einem anderen Commit',
      { runs: () => [run('f'.repeat(40))] },
      'nicht bestanden',
      /kein Lauf .* auf genau diesem Commit/
    ],
    ['keinem Lauf', { runs: () => [] }, 'nicht bestanden', /kein Lauf/],
    [
      'einem Lauf eines anderen Workflows',
      { runs: (c) => [run(c, { path: '.github/workflows/code-doku.yml' })] },
      'nicht bestanden',
      /kein Lauf/
    ],
    [
      'einem übersprungenen Tor',
      { runs: (c) => [run(c)], jobs: [job('CI grün', 'skipped')] },
      'nicht bestanden',
      /endete mit skipped/
    ],
    [
      'einem roten Tor',
      { runs: (c) => [run(c)], jobs: [job('CI grün', 'failure')] },
      'nicht bestanden',
      /endete mit failure/
    ],
    [
      'einem laufenden Lauf',
      { runs: (c) => [run(c, { status: 'in_progress', conclusion: null })], jobs: [job('Umfang')] },
      'nicht geprüft',
      /läuft noch/
    ],
    ['einem fertigen Lauf ohne Tor', { runs: (c) => [run(c)], jobs: [job('Umfang')] }, 'nicht geprüft', /hat kein Tor/],
    [
      'einem jüngeren Lauf, der noch nicht fertig ist',
      {
        runs: (c) => [run(c, { id: 6 }), run(c, { status: 'queued', conclusion: null, created_at: NEW_RUN })],
        jobs: []
      },
      'nicht geprüft',
      /Lauf 7 .* läuft noch/
    ]
  ])('nennt die CI bei %s nicht grün', (_, ci, state, text) => {
    const { at, commit } = cutWith(ci)
    const { exit, of } = look(at, commit)
    expect(of('CI-Lauf')).toEqual([{ name: 'CI-Lauf', state, text: expect.stringMatching(text) }])
    expect(exit).toBe(1)
  })

  it('lässt einen grünen Entwurf nicht das Rot des vollen Laufs auf demselben Commit verdecken', () => {
    const { at, commit } = cutWith({
      runs: (c) => [run(c), run(c, { id: 8, created_at: NEW_RUN })]
    })
    const answer = (gate: string, conclusion: string) => {
      at.gh({
        [`${REPOSITORY}/actions/runs?head_sha=${commit}`]: {
          workflow_runs: [run(commit), run(commit, { id: 8, created_at: NEW_RUN })]
        },
        [`${REPOSITORY}/actions/runs/8/jobs`]: { jobs: [job('Entwurf grün')] },
        [`${REPOSITORY}/actions/runs/7/jobs`]: { jobs: [job(gate, conclusion)] }
      })
      return look(at, commit).of('CI-Lauf')[0]
    }
    expect(answer('CI grün', 'failure')).toMatchObject({
      state: 'nicht bestanden',
      text: 'Lauf 7 in acme/kasse: „CI grün“ endete mit failure'
    })
    expect(answer('CI grün', 'cancelled')?.text).toContain('Lauf 8')
    expect(answer('Entwurf grün', 'failure')).toMatchObject({ state: 'bestanden' })
  })

  it('verdeckt mit einem grünen Entwurf keinen Lauf davor, der sich nicht nachsehen lässt oder noch läuft', () => {
    const { at, commit } = cutWith(GREEN)
    const behind = (older: object, jobs?: object[]) => {
      at.gh({
        [`${REPOSITORY}/actions/runs?head_sha=${commit}`]: {
          workflow_runs: [run(commit, older), run(commit, { id: 8, created_at: NEW_RUN })]
        },
        [`${REPOSITORY}/actions/runs/8/jobs`]: { jobs: [job('Entwurf grün')] },
        ...(jobs && { [`${REPOSITORY}/actions/runs/7/jobs`]: { jobs } })
      })
      return look(at, commit).of('CI-Lauf')[0]
    }
    expect(behind({ conclusion: 'failure' })).toMatchObject({
      state: 'nicht geprüft',
      text: 'Lauf 7 in acme/kasse: seine Jobs lassen sich nicht lesen'
    })
    expect(behind({ status: 'in_progress', conclusion: null }, [job('Umfang')])?.state).toBe('nicht geprüft')
    expect(behind({ conclusion: 'cancelled' })?.state).toBe('bestanden')
  })

  it('nennt rote und laufende Jobs, die das Tor nicht zählt', () => {
    const jobs = [job('CI grün'), job('Plattform (macos)', 'failure'), job('Plattform (windows)', null)]
    const { at, commit } = cutWith({ runs: (c) => [run(c)], jobs })
    expect(look(at, commit).of('CI-Lauf')[0]?.text).toMatch(
      /rot, ohne das Tor aufzuhalten: Plattform \(macos\); läuft noch: Plattform \(windows\)$/
    )
  })

  it('hält einen Lauf, der nur Dokumente prüfte, bei Code für keinen Beleg', () => {
    const ci: Ci = { runs: (c) => [run(c)], jobs: [job('CI grün'), job('Schnellprüfung', 'skipped')] }
    const code = cutWith(ci)
    expect(look(code.at, code.commit).of('CI-Lauf')[0]).toMatchObject({
      state: 'nicht geprüft',
      text: expect.stringContaining('prüfte nur Dokumente')
    })
    const text = cutWith(ci, { 'docs/kasse.md': '# Kasse\n' })
    expect(look(text.at, text.commit).of('CI-Lauf')[0]?.state).toBe('bestanden')
  })

  it('nimmt als Basis nur einen Stand von main', () => {
    const { at, commit } = cutWith(GREEN)
    const { exit, json } = at.factory(['schnitt', commit, '--basis', 'pr-12/stand', '--json'])
    expect(json().checks[0]).toMatchObject({ name: 'main enthalten', state: 'nicht geprüft' })
    expect(exit).toBe(1)
  })

  it('nennt beim grünen Entwurf, was nicht lief und dass er keinen Merge freigibt', () => {
    const { at, commit } = cutWith({
      runs: (c) => [run(c)],
      jobs: [job('Entwurf grün'), job('ESLint (Linux)', 'skipped')]
    })
    expect(look(at, commit).of('CI-Lauf')[0]).toMatchObject({
      state: 'bestanden',
      text: expect.stringMatching(/gibt keinen Merge frei.*nicht gefahren: ESLint \(Linux\)/)
    })
  })

  it('sagt ohne Zugriff „nicht geprüft“, nie grün, und fährt die Regeltests dann hier', () => {
    const { at, commit } = cutWith(GREEN)
    at.gh({})
    const { exit, of } = look(at, commit)
    expect(of('CI-Lauf')[0]).toMatchObject({
      state: 'nicht geprüft',
      text: expect.stringContaining('kein Zugriff über gh')
    })
    expect(of('Regeltests')[0]).toMatchObject({ state: 'bestanden', text: 'hier gefahren' })
    expect(at.calls()[0]).toEqual(
      expect.arrayContaining(['vitest', '--project', 'lint', 'tests/lint/adr-nummern.test.ts'])
    )
    expect(exit).toBe(1)
  })

  it('meldet eine Laufdatei im Baum und eine, die nur noch in der Geschichte steht', () => {
    const file = '.scratch/kasse/factory/lauf.json'
    const { at, commit } = cutWith(GREEN, { [file]: '{}' })
    expect(look(at, commit).of('Keine Laufdatei')[0]).toMatchObject({
      state: 'nicht bestanden',
      text: `im Baum: ${file}`
    })
    at.git('rm', '-q', file)
    const later = look(at, at.commit({}))
    expect(later.of('Keine Laufdatei')[0]?.state).toBe('bestanden')
    expect(later.of('Laufdatei in der Geschichte')[0]).toMatchObject({
      state: 'Hinweis',
      text: expect.stringContaining(commit.slice(0, 10))
    })
  })

  it('verlangt main und nennt einen Konflikt, auch wenn main erst nach dem Schnitt weiterlief', () => {
    const { at, commit } = cutWith(GREEN)
    at.git('switch', '-q', 'main')
    const moved = at.commit({ 'src/kasse.ts': 'export const x = 3\n' })
    expect(look(at, commit).of('main enthalten')[0]).toMatchObject({
      state: 'nicht bestanden',
      text: expect.stringMatching(/es fehlen 1 Commits .*Konflikt in src\/kasse\.ts/)
    })
    at.git('update-ref', 'refs/remotes/fork/main', moved)
    at.git('reset', '-q', '--hard', at.base)
    const { of } = look(at, commit)
    expect(of('main enthalten')[0]?.state).toBe('bestanden')
    expect(of('Merge-Probe')[0]).toMatchObject({
      state: 'nicht bestanden',
      text: expect.stringContaining('src/kasse.ts')
    })
  })

  it.each<[string, (commit: string, base: string) => object, RegExp]>([
    ['ohne Urteil', () => ({}), /ohne Urteil/],
    ['mit „hält“', (commit) => ({ review: { verdict: 'hält', commit } }), /das Review hält es/],
    ['mit kurzem Hash', (commit) => ({ review: { verdict: 'frei', commit: commit.slice(0, 9) } }), /ohne vollen Hash/],
    [
      'frei für einen älteren Commit',
      (_, base) => ({ review: { verdict: 'frei', commit: base } }),
      /der letzte Merge ist/
    ]
  ])('lässt ein Paket %s nicht durch', (_, review, text) => {
    const { at, commit } = cutWith(GREEN)
    lead(at, { packages: [{ id: 'offline', commit, ...review(commit, at.base) }] })
    const { exit, of } = look(at, commit, ['--laufdateien'])
    expect(of('Paket offline')[0]).toMatchObject({ state: 'nicht bestanden', text: expect.stringMatching(text) })
    expect(exit).toBe(1)
  })

  it('lässt ein Paket nicht durch, das nur zum Teil im Schnitt steckt, und eines mit unbekanntem Commit ungeprüft', () => {
    const { at, commit } = cutWith(GREEN)
    const later = at.commit({ 'src/spaeter.ts': 'export {}\n' })
    const review = { verdict: 'frei', commit: later }
    lead(at, {
      packages: [
        { id: 'offline', commit: later, tickets: [{ id: 'kasse/04', merges: [commit, later] }], review },
        { id: 'fremd', commit: 'abcdef1' }
      ]
    })
    const { of } = look(at, commit, ['--laufdateien'])
    expect(of('Paket offline')[0]).toMatchObject({ state: 'nicht bestanden', text: 'steckt nur zum Teil im Schnitt' })
    expect(of('Paket fremd')[0]?.state).toBe('nicht geprüft')
  })

  it('erkennt ein Paket in altem Stand am Commit seines Urteils und nennt seine offenen Befunde', () => {
    const { at, commit } = cutWith(GREEN)
    const later = at.commit({ 'src/spaeter.ts': 'export {}\n' })
    const finding = { id: 'K1', package: 'offline', severity: 'P1', title: 'Drucker', state: 'offen' }
    lead(at, { packages: [{ id: 'offline', commit: later, review: { verdict: 'frei', commit } }], findings: [finding] })
    const { of } = look(at, commit, ['--laufdateien'])
    expect(of('Paket offline')[0]).toMatchObject({ state: 'nicht bestanden', text: 'steckt nur zum Teil im Schnitt' })
    expect(of('Offene P0 und P1')[0]).toMatchObject({ state: 'nicht bestanden', text: 'P1 K1 Drucker' })
  })

  it('sagt ohne ein Paket im Schnitt nicht, es gebe keinen offenen P0 oder P1', () => {
    const { at, commit } = cutWith(GREEN)
    lead(at, { packages: [{ id: 'offline', started: true }] })
    expect(look(at, commit, ['--laufdateien']).of('Offene P0 und P1')[0]?.state).toBe('nicht geprüft')
  })

  it('hält bei offenem P0 oder P1 im Schnitt auf und sagt es, wenn eine Laufdatei nicht zu lesen ist', () => {
    const { at, commit } = cutWith(GREEN)
    lead(at, {
      departments: [{ id: 'review', title: 'Review', branch: 'fork/pr-12/reviews', file: 'review.json' }],
      packages: [{ id: 'offline', commit, review: { verdict: 'frei', commit } }],
      findings: [{ id: 'K1', package: 'offline', severity: 'P1', title: 'Drucker', state: 'geliefert' }]
    })
    const { of } = look(at, commit, ['--laufdateien'])
    expect(of('Offene P0 und P1')[0]).toMatchObject({ state: 'nicht bestanden', text: 'P1 K1 Drucker' })
    expect(of('Laufdateien')[0]).toMatchObject({ state: 'nicht geprüft', text: expect.stringContaining('Review') })
  })

  it('kennt einen unbekannten Commit nicht', () => {
    const { at } = cutWith(GREEN)
    expect(at.factory(['schnitt', 'abcdef1234', '--basis', 'main'])).toMatchObject({
      exit: 1,
      err: expect.stringContaining('Den Commit „abcdef1234“ kennt Git hier nicht')
    })
  })
})

describe.skipIf(process.platform === 'win32')('npm run factory -- liefern', { timeout: 60_000 }, () => {
  it('nennt eine Prüfung, die das System beendet, „abgebrochen“ mit ihrem Signal', () => {
    const at = shop()
    at.git('switch', '-q', '-c', 'pr-12/kasse-04')
    at.commit({ 'src/kasse.ts': 'export const x = 2\n' })
    const args = ['liefern', 'pr-12/kasse-04', '--basis', 'main', '--json']
    const { exit, json } = at.factory(args, { oxlint: { killed: true } })
    expect(json().result).toBe('abgebrochen')
    expect(json().checks).toContainEqual(
      expect.objectContaining({ name: 'oxlint', state: 'abgebrochen', why: 'vom System beendet (SIGKILL)' })
    )
    expect(exit).toBe(1)
  })
})
