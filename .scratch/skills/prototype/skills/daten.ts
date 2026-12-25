/** Erfundene Skills im Format der echten Dateien. Verweise und Ausführung liest modell.ts aus dem Text, wie es die App täte. */

/** Die beiden Ordner im Projekt (ADR 0056) und der persönliche. */
export type Folder = 'claude' | 'agents'

export interface Note {
  id: number
  text: string
  date: string
  session: string
  done: boolean
}

export interface Skill {
  id: string
  name: string
  description: string
  /** Die Anleitung je Ordner; weichen beide voneinander ab, ist der Skill „abweichend“. */
  text: Partial<Record<Folder, string>>
  place: 'project' | 'personal' | 'workflow'
  /** Freigaben aus `allowed-tools`, nur für Claude Code. */
  grants: string[]
  hooks: string[]
  files: string[]
  notes: Note[]
  /** Läufe je Zeitraum, seit und vor der letzten Änderung. */
  usage: { last: string; changed: string; since: number; before: number; notesBefore: number }
  usedBy: string[]
  /** Änderungen, die nicht in Git stehen. */
  uncommitted: boolean
}

/** Was es im Projekt gibt; ein Verweis auf etwas anderes ist „fehlt“. */
export const projectFiles = [
  'docs/release.md',
  'docs/stil.md',
  'package.json',
  'CHANGELOG.md',
  'scripts/version.mjs',
  'src/app/main.ts',
  'tests/README.md'
]
export const workflows = ['release-vorbereiten', 'pull-request-pruefen', 'recherche']
export const tools = ['Read', 'Edit', 'Bash', 'WebSearch', 'mcp__github__create_release']

const releaseText = `# Release Notes schreiben

1. Lies die Regeln in [docs/release.md](docs/release.md).
2. Hole mit \`Bash\` alle Commits seit dem letzten Tag.
3. Ordne sie nach Neu, Verbessert und Behoben.
4. Schreibe den Eintrag in [CHANGELOG.md](CHANGELOG.md).
5. Prüfe den Ton gegen [docs/tonfall.md](docs/tonfall.md).

Danach geht es im Workflow [release-vorbereiten](.minimap/workflows/release-vorbereiten.json) weiter.
`

const testText = `# Tests ergänzen

1. Lies [tests/README.md](tests/README.md).
2. Suche die geänderten Module mit \`Read\`.
3. Schreibe je Verhalten einen Test.
4. Lass die Tests mit \`Bash\` laufen.
`

const usage = (last: string, changed: string, since: number, before: number, notesBefore: number) => ({
  last,
  changed,
  since,
  before,
  notesBefore
})

export function sampleSkills(): Skill[] {
  return [
    {
      id: 'api-doku',
      name: 'api-doku',
      description: 'Beschreibt neue Endpunkte in der API-Dokumentation.',
      text: {
        claude: '# API dokumentieren\n\n1. Lies [src/app/main.ts](src/app/main.ts).\n2. Ergänze Beispiele für Anfrage und Antwort.\n',
        agents:
          '# API dokumentieren\n\n1. Lies [src/app/main.ts](src/app/main.ts).\n2. Ergänze Beispiele für Anfrage, Antwort und Fehler.\n3. Nenne die Version, ab der es gilt.\n'
      },
      place: 'project',
      grants: [],
      hooks: [],
      files: [],
      notes: [],
      usage: usage('vor 3 Tagen', '18. Dez.', 4, 11, 1),
      usedBy: [],
      uncommitted: false
    },
    {
      id: 'commit-text',
      name: 'commit-text',
      description: 'Schreibt eine Commit-Nachricht aus den vorgemerkten Änderungen.',
      text: { claude: '# Commit-Nachricht\n\nLies den Diff mit `Bash` und den Stil in [docs/stil.md](docs/stil.md).\n' },
      place: 'project',
      grants: ['Bash(git diff:*)'],
      hooks: [],
      files: [],
      notes: [],
      usage: usage('heute', '2. Dez.', 61, 40, 3),
      usedBy: ['release-notes'],
      uncommitted: false
    },
    {
      id: 'release-notes',
      name: 'release-notes',
      description: 'Schreibt Release Notes aus den Commits seit dem letzten Tag.',
      text: { claude: releaseText, agents: releaseText },
      place: 'project',
      grants: ['Bash(git log:*)'],
      hooks: [],
      files: ['vorlage.md', 'beispiele/1.4.md'],
      notes: [
        { id: 1, text: 'Nimmt auch reine Umbauten auf, die niemand draußen merkt.', date: '23. Dez.', session: 'Release 1.8', done: false },
        { id: 2, text: 'Fragt nicht nach der Version, wenn kein Tag da ist.', date: '19. Dez.', session: 'Nachtrag 1.7.2', done: false },
        { id: 3, text: 'Ton war zu werblich.', date: '4. Dez.', session: 'Release 1.7', done: true }
      ],
      usage: usage('gestern', '12. Dez.', 9, 14, 5),
      usedBy: ['release-vorbereiten'],
      uncommitted: true
    },
    {
      id: 'pr-pruefen',
      name: 'pr-pruefen',
      description: 'Prüft einen Pull Request gegen die Projektregeln.',
      text: { claude: '# Pull Request prüfen\n\nErzeugt aus dem Workflow [pull-request-pruefen](.minimap/workflows/pull-request-pruefen.json).\n' },
      place: 'workflow',
      grants: [],
      hooks: [],
      files: [],
      notes: [],
      usage: usage('vor 2 Tagen', '9. Dez.', 7, 0, 0),
      usedBy: [],
      uncommitted: false
    },
    {
      id: 'tests-ergaenzen',
      name: 'tests-ergaenzen',
      description: 'Ergänzt fehlende Tests für geänderte Module.',
      text: { claude: testText, agents: testText },
      place: 'project',
      grants: ['Bash(npm test:*)'],
      hooks: ['PostToolUse: scripts/format.sh'],
      files: [],
      notes: [{ id: 4, text: 'Schreibt Tests für Getter.', date: '21. Dez.', session: 'Suche beschleunigen', done: false }],
      usage: usage('vor 4 Tagen', '14. Dez.', 5, 8, 2),
      usedBy: [],
      uncommitted: false
    },
    {
      id: 'uebersetzen',
      name: 'uebersetzen',
      description: 'Überträgt neue deutsche Texte ins Englische.',
      text: { agents: '# Übersetzen\n\nHalte dich an [docs/stil.md](docs/stil.md).\n' },
      place: 'project',
      grants: [],
      hooks: [],
      files: [],
      notes: [],
      usage: usage('vor 5 Wochen', '3. Nov.', 2, 6, 0),
      usedBy: [],
      uncommitted: false
    },
    {
      id: 'tagesnotiz',
      name: 'tagesnotiz',
      description: 'Fasst den Arbeitstag in drei Sätzen zusammen.',
      text: { claude: '# Tagesnotiz\n\nFasse den Tag in drei Sätzen zusammen.\n' },
      place: 'personal',
      grants: [],
      hooks: [],
      files: [],
      notes: [],
      usage: usage('gestern', '1. Okt.', 38, 0, 0),
      usedBy: [],
      uncommitted: false
    }
  ]
}

/** Lastdaten: 50 Skills, wenige davon brauchen Arbeit. */
export function manySkills(): Skill[] {
  const topics = ['api', 'build', 'daten', 'design', 'doku', 'fehler', 'migration', 'recherche', 'sicherheit', 'suche', 'texte']
  const verbs = ['pruefen', 'schreiben', 'aufraeumen', 'planen']
  const extra = topics.flatMap((topic, at) =>
    verbs.map((verb, turn): Skill => {
      const name = `${topic}-${verb}`
      const text = `# ${name}\n\nLies [docs/stil.md](docs/stil.md).\n`
      return {
        id: name,
        name,
        description: `Hilft beim Schritt „${verb}“ im Thema ${topic}.`,
        text: turn % 2 ? { claude: text } : { claude: text, agents: text },
        place: 'project',
        grants: (at + turn) % 7 === 0 ? ['Bash(npm run lint:*)'] : [],
        hooks: [],
        files: [],
        notes: [],
        usage: usage(`vor ${at + turn + 2} Tagen`, '1. Dez.', at * 2 + turn, at, 0),
        usedBy: [],
        uncommitted: false
      }
    })
  )
  return [...sampleSkills(), ...extra]
}
