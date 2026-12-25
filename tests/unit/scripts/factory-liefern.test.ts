// `npm run factory -- liefern`: Der Befehl läuft als Prozess in einem echten Repository, die schweren Programme sind Attrappen.
import { describe, expect, it } from 'vitest'
import { judge } from '@scripts/factory/ausfuehren.ts'
import { type Endings, type Shop, shop } from './factory.testutil.ts'

const BRANCH = 'pr-12/kasse-04'
const TEST = 'tests/unit/kasse.test.ts'
/** Zusammengesetzt, damit nicht dieser Test als übersprungen gilt. */
const SKIPPED = `it.${'skip'}('a', () => {`
const deliver = (at: Shop, endings: Endings = {}, more: string[] = [], env = {}) =>
  at.factory(['liefern', BRANCH, '--basis', 'main', '--json', ...more], endings, env)

/** Ein Branch mit einem Commit an Quelltext, der sich liefern lässt. */
function begun(files: Record<string, string> = { 'src/kasse.ts': 'export const x = 2\n' }) {
  const at = shop()
  at.git('switch', '-q', '-c', BRANCH)
  return { at, commit: at.commit(files) }
}
const checksOf = (delivery: { checks: { name: string; state: string }[] }) =>
  Object.fromEntries(delivery.checks.map(({ name, state }) => [name, state]))

describe('npm run factory -- liefern', { timeout: 60_000 }, () => {
  it('fährt die Prüfungen, die es schon gibt, und schreibt den Lieferzettel mit Commit, Basis und Push-Befehl', () => {
    const { at, commit } = begun()
    at.git('remote', 'add', 'fork', 'https://example.invalid/kasse.git')
    const { exit, json } = deliver(at, { liste: ['src/kasse.ts'] })
    expect(json()).toMatchObject({
      result: 'grün',
      branch: BRANCH,
      commit,
      base: { ref: 'main', commit: at.base },
      problems: [],
      push: `git push fork ${commit}:refs/heads/${BRANCH}`
    })
    expect(checksOf(json())).toEqual({
      'ESLint (geänderte Dateien)': 'bestanden',
      'npm run format:check': 'bestanden',
      oxlint: 'bestanden',
      'quality:static': 'bestanden',
      'quality:change': 'ausgelassen',
      'Typen: Hauptprozess und Skripte der Tests': 'bestanden',
      'Typen: E2E': 'bestanden',
      'Typen: Oberfläche (vue-tsc)': 'bestanden',
      'Typen: scripts/': 'bestanden',
      'Betroffene Unit-Tests': 'bestanden',
      Regeltests: 'bestanden',
      'übrige Regeltests, Browser, E2E': 'ausgelassen'
    })
    expect(exit).toBe(0)
    // Vitest bekommt den Hash, nie den Namen: Es gibt ihn an Git weiter.
    expect(at.calls().find((call) => call.includes('--changed'))).toEqual(
      expect.arrayContaining(['--changed', at.base])
    )
  })

  it('lässt eine Typprüfung aus, die keine geänderte Datei liest, und nennt sie „nicht nötig“', () => {
    const { at } = begun()
    const { json } = deliver(at, { liste: ['src/anderes.ts'] })
    expect(checksOf(json())).toMatchObject({
      'Typen: Oberfläche (vue-tsc)': 'nicht nötig',
      'Typen: E2E': 'nicht nötig'
    })
    expect(at.calls().filter(([name, ...args]) => name === 'vue-tsc' && !args.includes('--listFilesOnly'))).toEqual([])
  })

  it('fährt nach einer gelöschten Datei jede Typprüfung, denn sie steht in keiner Liste mehr', () => {
    const { at } = begun({ 'src/neu.ts': 'export const y = 1\n' })
    at.git('rm', '-q', 'src/kasse.ts')
    at.commit({})
    expect(checksOf(deliver(at, { liste: [] }).json())).toMatchObject({ 'Typen: E2E': 'bestanden' })
  })

  it('fährt bei einer Änderung, die fast die ganze Suite trifft, nur die direkt betroffenen Tests und nennt den Rest ausgelassen', () => {
    const at = shop()
    at.commit({
      'tests/unit/direkt.test.ts': "import { x } from '@src/shared/kasse'\n",
      'tests/unit/fern.test.ts': "import { x } from '@src/anderes'\n",
      'tests/unit/liest-doku.test.ts': "readFileSync(join('docs', 'kasse.md'))\n"
    })
    at.git('switch', '-q', '-c', BRANCH)
    at.commit({
      'src/shared/kasse/index.ts': 'export const x = 2\n',
      'package.json': '{ }\n',
      'docs/kasse.md': '# Kasse\n',
      'tests/unit/neu.test.ts': '// neu\n'
    })
    const { json } = deliver(at)
    expect(json().result).toBe('grün')
    expect(checksOf(json())).toMatchObject({
      'Übrige betroffene Unit-Tests': 'ausgelassen',
      'Direkt betroffene Unit-Tests': 'bestanden',
      Regeltests: 'bestanden'
    })
    const ran = at.calls().filter(([name]) => name === 'vitest')
    expect(ran[0]?.filter((one) => one.endsWith('.test.ts'))).toEqual([
      'tests/unit/direkt.test.ts',
      'tests/unit/liest-doku.test.ts',
      'tests/unit/neu.test.ts'
    ])
    expect(ran.flat()).not.toContain('--changed')
  })

  it('sagt auf einem kleinen Rechner, was er ausließ', () => {
    const { at } = begun()
    const small = { MINIMAP_KLEINER_RECHNER: '1' }
    const { exit, out } = at.factory(['liefern', BRANCH, '--basis', 'main'], { liste: ['src/kasse.ts'] }, small)
    expect(out).toMatch(
      /^GRÜN, ausgelassen: quality:change, Typen: Oberfläche \(vue-tsc\), übrige Regeltests, Browser, E2E\n/
    )
    expect(out).toContain(
      'Typen: Oberfläche (vue-tsc): ausgelassen, zu wenig Speicher auf diesem Rechner, prüft die CI'
    )
    expect(exit).toBe(0)
  })

  it('ist rot bei einem roten Dokumenttest, auch wenn sich nur Text geändert hat, und nennt ihn einzeln', () => {
    const { at } = begun({ 'docs/adr/0060-neu.md': '# Neu\n' })
    const red = ' FAIL  |lint| tests/lint/adr-nummern.test.ts > ADR-Nummern > sind eindeutig\n'
    const { exit, json, out } = deliver(at, { regeln: { exit: 1, out: red } })
    expect(json()).toMatchObject({
      result: 'rot',
      checks: [
        { name: 'Betroffene Unit-Tests', state: 'bestanden' },
        {
          name: 'Regeltests',
          state: 'rot',
          failed: ['|lint| tests/lint/adr-nummern.test.ts > ADR-Nummern > sind eindeutig']
        }
      ]
    })
    expect(at.calls().find((call) => call.includes('lint'))).toContain('tests/lint/adr-nummern.test.ts')
    expect(out).not.toContain('git push')
    expect(exit).toBe(1)
  })

  it('nennt entfernte und geänderte Zusicherungen, neue skip und neue Ausnahmen', () => {
    const at = shop()
    at.commit({
      [TEST]: "it('a', () => {\n  expect(a).toBe(1)\n  expect(b).toEqual({\n    c: 2\n  })\n  expect(d).toBe(4)\n})\n",
      'eslint-suppressions.json': '{\n}\n'
    })
    at.git('switch', '-q', '-c', BRANCH)
    at.commit({
      [TEST]: `${SKIPPED}\n  expect(a).toBeDefined()\n  expect(b).toEqual({\n    c: 3\n  })\n})\n`,
      'eslint-suppressions.json': '{\n  "src/kasse.ts": {}\n}\n',
      'src/kasse.ts': '// eslint-disable-next-line no-var\nexport var x = 2\n'
    })
    const { exit, json } = deliver(at)
    expect(json().tests).toEqual({
      expects: [
        { file: TEST, line: 2, text: 'expect(a).toBe(1)', now: 'expect(a).toBeDefined()' },
        { file: TEST, line: 4, text: 'c: 2' },
        { file: TEST, line: 6, text: 'expect(d).toBe(4)' }
      ],
      skips: [{ file: TEST, line: 1, text: SKIPPED }],
      exceptions: [
        { file: 'eslint-suppressions.json', line: 2, text: '"src/kasse.ts": {}' },
        { file: 'src/kasse.ts', line: 1, text: '// eslint-disable-next-line no-var' }
      ]
    })
    // Die Liste ist ein Pflichtpunkt im Zettel, kein Fehler.
    expect(exit).toBe(0)
  })

  it('nennt offene Branches, die dieser enthält, auch in altem Stand, mit ihren offenen Befunden', () => {
    const at = shop()
    const finding = (id: string, part: object) => ({
      id,
      severity: 'P1',
      title: `Fehler ${id}`,
      state: 'offen',
      ...part
    })
    at.git('switch', '-q', '-c', 'factory/kasse/art-director')
    at.commit({
      '.scratch/kasse/factory/lauf.json': JSON.stringify({
        title: 'Kasse',
        packages: [{ id: 'status', tickets: ['agenten/34'] }],
        findings: [
          finding('STATUS-1', { package: 'status' }),
          finding('KIT-1', { branch: 'origin/pr-12/kit-02' }),
          finding('FREMD-1', { package: 'anderes' })
        ]
      })
    })
    at.git('switch', '-q', '-c', 'pr-12/agenten-34', 'main')
    const old = at.commit({ 'src/a.ts': 'export const a = 1\n' })
    at.git('switch', '-q', '-c', 'pr-12/kit-02')
    const kit = at.commit({ 'src/b.ts': 'export const b = 1\n' })
    at.git('switch', '-q', '-c', BRANCH)
    at.commit({ 'src/kasse.ts': 'export const x = 2\n' })
    // Wer hier abzweigt, steckt nicht darin.
    at.git('branch', 'pr-12/baut-darauf-auf')
    at.git('switch', '-q', 'pr-12/agenten-34')
    at.commit({ 'src/a.ts': 'export const a = 2\n' }, 'behoben')
    at.git('switch', '-q', BRANCH)
    const { json } = deliver(at)
    expect(json().contains).toEqual([
      {
        branch: 'pr-12/kit-02',
        commit: kit,
        missing: 0,
        findings: [{ id: 'KIT-1', severity: 'P1', title: 'Fehler KIT-1' }]
      },
      {
        branch: 'pr-12/agenten-34',
        commit: old,
        missing: 1,
        findings: [{ id: 'STATUS-1', severity: 'P1', title: 'Fehler STATUS-1' }]
      }
    ])
  })

  it('sagt ohne Laufdateien, dass Befunde nicht geprüft sind', () => {
    const { at } = begun()
    expect(deliver(at).json().findings).toMatch(/^nicht geprüft: keine lauf\.json/)
  })

  it.each([
    ['einem unsauberen Baum', (at: Shop) => at.write('src/neu.ts', 'export {}\n'), /nicht sauber: \?\? src\/neu\.ts/],
    ['einem anderen ausgecheckten Branch', (at: Shop) => at.git('switch', '-q', 'main'), /nicht die Spitze/],
    ['einer Basis, die nicht enthalten ist', (at: Shop) => moveMain(at), /Basis main .* ist nicht enthalten/],
    ['einem Branch ohne Neues', (at: Shop) => at.git('branch', '-f', 'main', BRANCH), /nichts Neues/]
  ])('prüft bei %s nichts und ist rot', (_, spoil, problem) => {
    const { at } = begun()
    spoil(at)
    const { exit, json } = deliver(at)
    expect(json()).toMatchObject({ result: 'rot', problems: [expect.stringMatching(problem)], checks: [] })
    expect(json()).not.toHaveProperty('push')
    expect([exit, at.calls()]).toEqual([1, []])
  })

  it('ist rot ohne Push-Befehl, wenn sich der Arbeitsbaum während der Prüfungen ändert', () => {
    const { at } = begun()
    at.git('remote', 'add', 'fork', 'https://example.invalid/kasse.git')
    const { exit, json } = deliver(at, { oxlint: { writes: 'src/nebenbei.ts' } })
    expect(json()).toMatchObject({
      result: 'rot',
      problems: [expect.stringContaining('nicht sauber: ?? src/nebenbei.ts')]
    })
    expect(checksOf(json())).toMatchObject({ oxlint: 'bestanden' })
    expect(json()).not.toHaveProperty('push')
    expect(exit).toBe(1)
  })

  describe('Der Push-Befehl nennt nie das Ziel-Repository', () => {
    const TARGET = 'https://github.com/acme/kasse.git'
    const remoteFor = (setUp: (at: Shop) => void) => {
      const { at } = begun({ 'docs/kasse.md': '# Kasse\n' })
      at.git('remote', 'add', 'ziel', TARGET)
      at.git('remote', 'add', 'origin', 'https://github.com/fork/kasse.git')
      setUp(at)
      return /^git push (\S+) /.exec(deliver(at).json().push)?.[1]
    }
    const config = (at: Shop, values: Record<string, string>) => {
      for (const [key, value] of Object.entries(values)) at.git('config', key, value)
    }
    const from = (remote: string, name: string) => ({
      [`branch.${BRANCH}.remote`]: remote,
      [`branch.${BRANCH}.merge`]: `refs/heads/${name}`
    })

    it.each<[string, (at: Shop) => void, string]>([
      ['von ziel/main abgezweigt', (at) => config(at, from('ziel', 'main')), 'origin'],
      [
        'von ziel/main abgezweigt, mit pushDefault',
        (at) => {
          at.git('remote', 'add', 'dritter', 'https://github.com/dritter/kasse.git')
          config(at, { ...from('ziel', 'main'), 'remote.pushDefault': 'dritter' })
        },
        'dritter'
      ],
      [
        'pushRemote geht pushDefault vor',
        (at) => config(at, { [`branch.${BRANCH}.pushRemote`]: 'origin', 'remote.pushDefault': 'ziel' }),
        'origin'
      ],
      ['pushDefault nennt das Ziel selbst', (at) => config(at, { 'remote.pushDefault': 'ziel' }), '<remote>'],
      [
        'ein anderer Name führt auch dorthin',
        (at) => {
          at.git('remote', 'add', 'oben', 'git@github.com:Acme/kasse')
          config(at, from('oben', BRANCH))
        },
        '<remote>'
      ],
      ...[
        'https://GitHub.com/acme/kasse.git',
        'ssh://git@github.com:22/acme/kasse.git',
        'git@ssh.github.com:acme/kasse.git',
        'ssh://git@ssh.github.com:443/acme/kasse.git/',
        'github-arbeit:acme/kasse.git'
      ].map((address): [string, (at: Shop) => void, string] => [
        `die Adresse ist anders geschrieben: ${address}`,
        (at) => {
          at.git('remote', 'add', 'oben', address)
          at.git('remote', 'remove', 'origin')
        },
        '<remote>'
      ]),
      [
        'eine von mehreren Push-Adressen führt dorthin',
        (at) => {
          at.git('remote', 'set-url', '--push', 'origin', 'https://github.com/fork/kasse.git')
          at.git('remote', 'set-url', '--push', '--add', 'origin', TARGET)
        },
        '<remote>'
      ],
      [
        'pushRemote ist eine Adresse mit Kürzel',
        (at) =>
          config(at, { 'url.https://github.com/acme/.insteadOf': 'a:', [`branch.${BRANCH}.pushRemote`]: 'a:kasse' }),
        '<remote>'
      ],
      [
        'mehrere kämen infrage',
        (at) => at.git('remote', 'add', 'dritter', 'https://github.com/dritter/kasse.git'),
        '<remote>'
      ],
      [
        'der Branch liegt dort unter seinem Namen',
        (at) => {
          at.git('remote', 'add', 'dritter', 'https://github.com/dritter/kasse.git')
          config(at, from('dritter', BRANCH))
        },
        'dritter'
      ]
    ])('%s', (_, setUp, remote) => {
      expect(remoteFor(setUp)).toBe(remote)
    })
  })

  it('liest auch eine riesige Ausgabe voller Leerraum schnell', () => {
    const blank = ' '.repeat(200_000)
    const start = performance.now()
    const { failed } = judge({
      code: 1,
      signal: null,
      out: `${'\n'.repeat(200_000)} FAIL  a.test.ts > eins${blank}x\r\n${blank}\n  FAIL b.test.ts  \nFAILED c\n`
    })
    expect(failed).toEqual([`a.test.ts > eins${blank}x`, 'b.test.ts'])
    // Quadratisch gelesen dauerte es ein Vielfaches davon.
    expect(performance.now() - start).toBeLessThan(5000)
  })

  it.each([
    [['liefern', BRANCH, '--basis', 'gibt-es-nicht'], 1, /Die Basis „gibt-es-nicht“ kennt Git hier nicht/],
    [['liefern', 'gibt-es-nicht', '--basis', 'main'], 1, /Den Branch „gibt-es-nicht“ gibt es hier nicht/],
    [['liefern', BRANCH, '--basis=--output=schaden'], 1, /Die Basis „--output=schaden“ kennt Git hier nicht/],
    [['liefern', `${BRANCH}~0`, '--basis', 'main'], 1, /Den Branch „pr-12\/kasse-04~0“ gibt es hier nicht/],
    [['liefern', BRANCH], 2, /Es fehlt --basis/],
    [['liefern', '--basis', 'main'], 2, /Es fehlt, was geprüft werden soll/],
    [['mergen', BRANCH], 2, /„mergen“ gibt es nicht/]
  ])('weist %j mit Exit %i ab', (args, code, message) => {
    const { at } = begun()
    const { exit, err } = at.factory(args)
    expect(err).toMatch(message)
    expect([exit, at.calls(), at.has('schaden')]).toEqual([code, [], false])
  })

  it.each([
    ['ein Signal, das npm oder die Shell meldet', { exit: 137 }, /vom System beendet \(Exit 137\)/],
    ['ein Teil, den das System wegnahm', { exit: 1, out: 'tsgolint: signal: 9 (SIGKILL)' }, /ein Teil wurde vom System/]
  ])('nennt %s „abgebrochen“, nicht rot und nicht grün', (_, oxlint, why) => {
    const { at } = begun()
    const { exit, json } = deliver(at, { oxlint })
    expect(json().result).toBe('abgebrochen')
    expect(json().checks).toContainEqual(
      expect.objectContaining({ name: 'oxlint', state: 'abgebrochen', why: expect.stringMatching(why) })
    )
    expect(json()).not.toHaveProperty('push')
    expect(exit).toBe(1)
  })

  it('nennt einen Lauf ohne einen einzigen Test „ausgelassen“, nicht bestanden', () => {
    const { at } = begun()
    const { json } = deliver(at, { vitest: { out: 'No affected test files found, exiting with code 0\n' } })
    expect(json().checks).toContainEqual(
      expect.objectContaining({ name: 'Betroffene Unit-Tests', state: 'ausgelassen', why: expect.any(String) })
    )
  })

  it('fährt geänderte Regeltests und die, deren Liste sich änderte; was nur die CI fährt, nennt er beim Namen', () => {
    const at = shop()
    at.commit({
      'tests/lint/glieder.test.ts': "import { ALLOWED } from './glieder-erlaubt'\n",
      'tests/lint/anderer.test.ts': '// unberührt\n'
    })
    at.git('switch', '-q', '-c', BRANCH)
    at.commit({
      'tests/lint/glieder-erlaubt.ts': "export const ALLOWED = [\n  { member: 'settings' },\n]\n",
      'tests/lint/neu.test.ts': '// neu\n',
      'tests/e2e/jobs/kasse.e2e.mjs': '// neu\n'
    })
    const { json } = deliver(at, { regeln: { exit: 1, out: ' FAIL  |lint| tests/lint/neu.test.ts > neu\n' } })
    expect(json().checks).toContainEqual(expect.objectContaining({ name: 'Geänderte Regeltests', state: 'rot' }))
    expect(at.calls().find(([name, ...args]) => name === 'vitest' && args.includes('tests/lint/neu.test.ts'))).toEqual([
      'vitest',
      'run',
      '--project',
      'lint',
      'tests/lint/glieder.test.ts',
      'tests/lint/neu.test.ts'
    ])
    expect(json().checks.at(-1).why).toBe('fährt die CI, auch die hier geänderten: tests/e2e/jobs/kasse.e2e.mjs')
    expect(json().tests.exceptions).toEqual([
      { file: 'tests/lint/glieder-erlaubt.ts', line: 2, text: "{ member: 'settings' }," }
    ])
  })

  it('fährt eine Typprüfung, deren Dateiliste nicht zum Projekt passt, statt sie für unnötig zu halten', () => {
    const { at } = begun()
    expect(checksOf(deliver(at, { liste: ['../anderswo/src/kasse.ts'] }).json())).toMatchObject({
      'Typen: scripts/': 'bestanden'
    })
  })

  it('nennt geänderte Fälle einer Tabelle, entfernte Regeln und Tests, die nur ihren Namen verloren', () => {
    const at = shop()
    const body = "import { it } from 'vitest'\nit('b', () => {\n  expect(b).toBe(1)\n})\n"
    at.commit({
      [TEST]: "it.each([\n  [1, 2],\n  [2, 4]\n])('a', (x, y) => {\n  const z = x\n  expect(z).toBe(y)\n})\n",
      'tests/unit/alt.test.ts': body,
      '.oxlintrc.json': '{\n  "no-var": "error",\n  "eqeqeq": "error"\n}\n'
    })
    at.git('switch', '-q', '-c', BRANCH)
    at.git('mv', 'tests/unit/alt.test.ts', 'tests/unit/alt.ts')
    at.commit({
      [TEST]: "it.each([\n  [1, 2]\n])('a', (x, y) => {\n  const z = x + 0\n  expect(z).toBe(y)\n})\n",
      '.oxlintrc.json': '{\n  "eqeqeq": "error"\n}\n'
    })
    expect(deliver(at).json().tests).toEqual({
      expects: [
        { file: TEST, line: 2, text: '[1, 2],' },
        { file: TEST, line: 3, text: '[2, 4]' }
      ],
      skips: [{ file: 'tests/unit/alt.ts', line: 1, text: 'läuft nicht mehr als Test, hieß tests/unit/alt.test.ts' }],
      exceptions: [{ file: '.oxlintrc.json', line: 2, text: 'entfernt: "no-var": "error",' }]
    })
  })

  it('prüft in einem Klon ohne ältere Geschichte nichts', () => {
    const { at } = begun()
    at.write('.git/shallow', `${at.base}\n`)
    expect(at.factory(['liefern', BRANCH, '--basis', 'main'])).toMatchObject({
      exit: 1,
      err: expect.stringContaining('git fetch --unshallow')
    })
  })

  it('bleibt rot, wenn ein Test scheiterte und das System den Lauf danach beendete', () => {
    const { at } = begun()
    const out = ' FAIL  |node| tests/unit/kasse.test.ts > rechnet\n'
    expect(deliver(at, { vitest: { exit: 137, out } }).json().result).toBe('rot')
  })

  it('bleibt rot, wenn neben einem weggenommenen Worker ein Test wirklich scheitert', () => {
    const { at } = begun()
    const out = ' FAIL  |node| tests/unit/kasse.test.ts > rechnet\nError: Worker exited unexpectedly\n'
    expect(deliver(at, { vitest: { exit: 1, out } }).json().result).toBe('rot')
  })

  it('reicht einen Branchnamen mit Sonderzeichen an keine Shell und setzt ihn im Push-Befehl in Anführungszeichen', () => {
    const at = shop()
    const branch = "x;touch${IFS}schaden;$(touch${IFS}schaden)&'y'"
    at.git('switch', '-q', '-c', branch)
    const commit = at.commit({ 'src/kasse.ts': 'export const x = 2\n' })
    at.git('remote', 'add', 'fork', 'https://example.invalid/kasse.git')
    at.git('branch', 'basis;touch${IFS}schaden', 'main')
    const { exit, json } = at.factory(['liefern', branch, '--basis', 'basis;touch${IFS}schaden', '--json'])
    expect([exit, at.has('schaden')]).toEqual([0, false])
    expect(json().push).toBe(
      `git push fork '${commit}:refs/heads/x;touch\${IFS}schaden;$(touch\${IFS}schaden)&'\\''y'\\'''`
    )
    expect(at.calls().flat().join(' ')).not.toContain('schaden')
  })
})

/** `main` läuft weiter, während der Branch gebaut wird. */
function moveMain(at: Shop) {
  at.git('switch', '-q', 'main')
  at.commit({ 'src/anderes.ts': 'export {}\n' })
  at.git('switch', '-q', BRANCH)
}
