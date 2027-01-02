import { describe, expect, it } from 'vitest'
import { filesNamed, readChecks } from '@src/shared/checks/definitions'

const scripts = new Set(['a.mjs', 'FERTIG.md', '.minimap/checks/lint.mjs'])
const read = (files: Record<string, string>) =>
  readChecks(
    Object.entries(files).map(([file, text]) => ({ file, text })),
    scripts
  )

describe('Checkdefinitionen', () => {
  it('liest einen Check und eine Gruppe mit ihren Vorgaben', () => {
    const lint = 'title: Lint\nrun: .minimap/checks/lint.mjs\ntimeout: 5m\n'
    const group = 'checks: [lint, kurz]\non: [opened, ready-for-review]\nrequired: true\n'
    expect(read({ 'lint.yaml': lint, 'kurz.yaml': 'run: a.mjs', 'vor-dem-merge.yaml': group })).toEqual({
      ...{ problems: [], remotes: [], groups: [] },
      checks: [
        { name: 'lint', title: 'Lint', on: [], required: false, run: '.minimap/checks/lint.mjs', timeoutMs: 300_000 },
        { name: 'kurz', title: 'kurz', on: [], required: false, run: 'a.mjs', timeoutMs: 60_000 },
        {
          ...{ name: 'vor-dem-merge', title: 'vor-dem-merge', checks: ['lint', 'kurz'] },
          ...{ on: ['opened', 'ready-for-review'], required: true }
        }
      ]
    })
  })

  it('liest einen Befehl statt eines Skripts, mit Zeitgrenze und ohne eine Datei zu verlangen', () => {
    const files = { 'lint.yaml': 'command: npm run lint -- --quiet\ntimeout: 5m\n', 'typ.yaml': 'command: npx tsc' }
    const base = { on: [], required: false }
    expect(read(files)).toEqual({
      ...{ problems: [], remotes: [], groups: [] },
      checks: [
        { ...base, name: 'lint', title: 'lint', command: 'npm run lint -- --quiet', timeoutMs: 300_000 },
        { ...base, name: 'typ', title: 'typ', command: 'npx tsc', timeoutMs: 60_000 }
      ]
    })
  })

  it('liest eine Sichtprüfung: was ein Mensch ansehen soll, ohne Skript und ohne Zeitgrenze', () => {
    expect(read({ 'sicht.yaml': 'title: Sicht\nconfirm: |\n  Passt das Bild?\nrequired: true\n' })).toEqual({
      ...{ problems: [], remotes: [], groups: [] },
      checks: [{ name: 'sicht', title: 'Sicht', on: [], required: true, confirm: 'Passt das Bild?' }]
    })
  })

  it('liest ein Dokument, das ein Mensch annimmt; in einer Gruppe steht es nicht', () => {
    const files = { 'fertig.yaml': 'document: FERTIG.md\nrequired: true\n', 'alle.yaml': 'checks: [fertig]' }
    expect(read(files)).toEqual({
      ...{ problems: [{ file: 'alle.yaml', field: 'checks', reason: 'check' }], remotes: [], groups: [] },
      checks: [{ name: 'fertig', title: 'fertig', on: [], required: true, document: 'FERTIG.md' }]
    })
  })

  describe('offene Gruppen (checks/25)', () => {
    const KRITERIEN = 'title: Kriterien\nchecks: []\nrequired: true\n'
    const open = { name: 'kriterien', title: 'Kriterien', required: true, open: true }
    const own = (text: string) => ({ file: 'umlaute.yaml', pull: 'pr-1', text })
    const project = { file: 'kriterien.yaml', text: KRITERIEN }
    const none = { has: () => false }

    it('eine leere Gruppe ist kein Check, der läuft; ein eigener Check tritt ihr bei', () => {
      const { groups, checks, problems } = readChecks([project, own('confirm: Stimmt es?\ngroup: kriterien')], none)
      expect(groups).toEqual([open])
      expect(checks).toMatchObject([{ name: 'umlaute', pull: 'pr-1', group: 'kriterien' }])
      expect(problems).toEqual([])
    })

    it.each([
      ['eine Gruppe, die es nicht gibt', 'fehlt'],
      ['eine, die nicht offen ist', 'fest']
    ])('nennt ein Check %s, steht das da, und er gilt für sich weiter', (_, group) => {
      const fixed = [
        { file: 'fest.yaml', text: 'checks: [lint]' },
        { file: 'lint.yaml', text: 'command: npm run lint' }
      ]
      const { checks, problems } = readChecks([...fixed, own(`command: node -v\ngroup: ${group}`)], none)
      expect(checks.map(({ name }) => name)).toContain('umlaute')
      expect(problems).toEqual([{ file: 'umlaute.yaml', pull: 'pr-1', field: 'group', reason: 'group' }])
    })

    it('offen ist nur eine des Projekts, sie startet nicht, und beitreten kann nur ein eigener Check', () => {
      expect(readChecks([own('checks: []')], none).problems).toMatchObject([{ field: 'checks', reason: 'value' }])
      expect(read({ 'a.yaml': 'checks: []\non: [opened]' }).problems).toMatchObject([{ field: 'on', reason: 'field' }])
      expect(read({ 'a.yaml': 'command: node -v\ngroup: b', 'b.yaml': 'checks: []' }).problems).toMatchObject([
        { file: 'a.yaml', field: 'group', reason: 'field' }
      ])
      expect(read({ 'a.yaml': 'checks: [b]', 'b.yaml': 'checks: []' }).problems).toMatchObject([
        { file: 'a.yaml', field: 'checks', reason: 'check' }
      ])
    })
  })

  it('liest Kategorie, Labels und Quelldateien, und einen Check, der woanders läuft', () => {
    const tags = 'category: test\nlabels: [handy, langsam]\ncovers: [src/phone/**, "src/*.ts", a.mjs]\n'
    const read18 = { category: 'test', labels: ['handy', 'langsam'], covers: ['src/phone/**', 'src/*.ts', 'a.mjs'] }
    const { checks, remotes, problems } = read({
      'e2e.yaml': `remote: E2E (Linux) / Electron (1/3)\nrequired: true\n${tags}`,
      'unit.yaml': `run: a.mjs\n${tags}`
    })
    expect(problems).toEqual([])
    expect(checks).toMatchObject([{ name: 'unit', ...read18 }])
    expect(remotes).toEqual([
      { name: 'e2e', title: 'e2e', required: true, remote: 'E2E (Linux) / Electron (1/3)', ...read18 }
    ])
  })

  it('eine Gruppe am Pull Request darf Checks des Projekts nennen, umgekehrt nicht', () => {
    const files = [
      { file: 'lint.yaml', text: 'run: a.mjs' },
      { file: 'projekt.yaml', text: 'checks: [lint, eigen]' },
      { file: 'eigen.yaml', text: 'command: npm test', pull: 'pr-1' },
      { file: 'alle.yaml', text: 'checks: [lint, eigen]', pull: 'pr-1' },
      { file: 'lint.yaml', text: 'command: "true"', pull: 'pr-1' }
    ]
    const { checks, problems } = readChecks(files, scripts)
    expect(checks.map(({ name, pull }) => [name, pull])).toEqual([
      ['lint', undefined],
      ['eigen', 'pr-1'],
      ['alle', 'pr-1']
    ])
    expect(problems).toEqual([
      { file: 'lint.yaml', pull: 'pr-1', reason: 'project' },
      { file: 'projekt.yaml', field: 'checks', reason: 'check' }
    ])
  })

  it('eine Gruppe kann keinen Check enthalten, der woanders läuft', () => {
    const { checks, problems } = read({ 'ci.yaml': 'remote: CI', 'alle.yaml': 'checks: [ci]' })
    expect(checks).toEqual([])
    expect(problems).toEqual([{ file: 'alle.yaml', field: 'checks', reason: 'check' }])
  })

  it.each([
    ['Remote und Befehl', 'remote: CI\ncommand: npm test', undefined, 'choice'],
    ['eine Zeitgrenze an einem Remote-Check', 'remote: CI\ntimeout: 5m', 'timeout', 'field'],
    ['ein Ereignis an einem Remote-Check', 'remote: CI\non: [opened]', 'on', 'field'],
    ['ein Muster nach draußen', 'run: a.mjs\ncovers: [../x/**]', 'covers', 'value'],
    ['ein absolutes Muster', 'run: a.mjs\ncovers: [/etc/*]', 'covers', 'value'],
    ['eine leere Kategorie', 'run: a.mjs\ncategory: " "', 'category', 'value'],
    ['doppelte Labels', 'run: a.mjs\nlabels: [a, a]', 'labels', 'value'],
    ['Skript und Sichtprüfung', 'run: a.mjs\nconfirm: Passt es?', undefined, 'choice'],
    ['eine leere Sichtprüfung', 'confirm: " "', 'confirm', 'value'],
    ['eine Zeitgrenze an einer Sichtprüfung', 'confirm: Passt es?\ntimeout: 5m', 'timeout', 'field'],
    ['Sichtprüfung und Dokument', 'confirm: Passt es?\ndocument: FERTIG.md', undefined, 'choice'],
    ['ein fehlendes Dokument', 'document: docs/fehlt.md', 'document', 'document'],
    ['ein Dokument draußen', 'document: ../FERTIG.md', 'document', 'outside'],
    ['ein Dokument, das kein Markdown ist', 'document: a.mjs', 'document', 'value'],
    ['ein Dokument mit Ereignissen', 'document: FERTIG.md\non: [opened]', 'on', 'field'],
    ['ein Dokument mit Zeitgrenze', 'document: FERTIG.md\ntimeout: 5m', 'timeout', 'field'],
    ['Skript und Befehl', 'run: a.mjs\ncommand: npm test', undefined, 'choice'],
    ['einen leeren Befehl', 'command: " "', 'command', 'value'],
    ['einen Befehl über mehrere Zeilen', 'command: |\n  npm ci\n  npm test', 'command', 'value'],
    ['einen Befehl mit Platzhalter', 'command: "echo {{x}}"', 'command', 'value'],
    ['beides', 'run: a.mjs\nchecks: [ok]', undefined, 'choice'],
    ['keines', 'title: Leer', undefined, 'choice'],
    ['ein unbekanntes Feld', 'run: a.mjs\nruns: 2', 'runs', 'field'],
    ['ein unbekanntes Ereignis', 'run: a.mjs\non: [push]', 'on', 'event'],
    ['ein fehlendes Skript', 'run: fehlt.mjs', 'run', 'script'],
    ['einen Pfad nach draußen', 'run: ../a.mjs', 'run', 'outside'],
    ['einen absoluten Pfad', 'run: /tmp/a.mjs', 'run', 'outside'],
    ['eine andere Dateiart', 'run: a.sh', 'run', 'value'],
    ['eine falsche Zeit', 'run: a.mjs\ntimeout: 5', 'timeout', 'value'],
    ['eine zu lange Zeit', 'run: a.mjs\ntimeout: 25h', 'timeout', 'value'],
    ['eine Zeitgrenze an einer Gruppe', 'checks: [ok]\ntimeout: 5m', 'timeout', 'field'],
    ['kein YAML', 'run: [', undefined, 'yaml'],
    ['doppelte Felder', 'run: a.mjs\nrun: a.mjs', undefined, 'yaml'],
    ['Verweise in YAML', 'title: &t A\nrun: *t', undefined, 'yaml']
  ])('nennt %s mit Datei und Feld, und der andere Check bleibt nutzbar', (_what, text, field, reason) => {
    const { checks, problems } = read({ 'schlecht.yaml': text, 'ok.yaml': 'run: a.mjs' })
    expect(problems).toEqual([{ file: 'schlecht.yaml', ...(field && { field }), reason }])
    expect(checks.map(({ name }) => name)).toEqual(['ok'])
  })

  it('verlangt einen Dateinamen, der als Name taugt', () => {
    for (const file of ['Lint.yaml', 'lint.yml', 'ein check.yaml'])
      expect(read({ [file]: 'run: a.mjs' }).problems).toEqual([{ file, reason: 'name' }])
  })

  it('meldet Kreise und unbekannte Checks und lässt weg, was davon abhängt', () => {
    const { checks, problems } = read({
      'a.yaml': 'checks: [b]',
      'b.yaml': 'checks: [a]',
      'c.yaml': 'checks: [ok, a]',
      'd.yaml': 'checks: [fehlt]',
      'selbst.yaml': 'checks: [selbst]',
      'gut.yaml': 'checks: [ok]',
      'ok.yaml': 'run: a.mjs'
    })
    expect(checks.map(({ name }) => name)).toEqual(['gut', 'ok'])
    const found = problems.map(({ file, reason }) => `${file} ${reason}`)
    expect(found.toSorted()).toEqual([
      'a.yaml cycle',
      'b.yaml cycle',
      'c.yaml check',
      'd.yaml check',
      'selbst.yaml cycle'
    ])
  })

  it('nennt nur Skripte und Dokumente, die in einer lesbaren Definition stehen', () => {
    const files = [
      { file: 'a.yaml', text: 'run: a.mjs' },
      { file: 'b.yaml', text: 'run: ../b.mjs' },
      { file: 'c.yaml', text: 'document: FERTIG.md' }
    ]
    expect(filesNamed(files)).toEqual(['a.mjs', 'FERTIG.md'])
  })
})
