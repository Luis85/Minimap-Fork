/**
 * Zustände, Randfälle und erfundene Daten des Clickdummys „Anforderungen importieren“ (workflow-board/61). Die Quelle
 * ist ein ausgedachter Vault eines Tischreservierungs-Produkts; Namen und Pfade sind erfunden. Es gibt noch keinen
 * Vertrag für den Import, darum lesen Entwurf und Randfälle die Daten über `isOn`, nicht über den Transport.
 */
import type { EdgeCase } from '@clickdummy/kit'
import {
  defaultChoices,
  defaultFields,
  previewOf,
  type Failure,
  type FoundType,
  type ImportDialogView,
  type ImportPhase,
  type ProblemKind,
  type SourceScan
} from './modell'

/** Das Feature Backlog ohne Dialog. */
export const closedState = 'backlog'

/** Zustände mit ihrer Beschriftung im Panel; der erste gilt ohne Hash. */
export const states: Record<string, string> = {
  [closedState]: 'Feature Backlog, Dialog zu',
  quelle: '1 Dialog offen, keine Quelle',
  liest: '2 Quelle wird gelesen',
  zuordnung: '3 Gelesen: Typen und Status',
  felder: '3a Felder aufgeklappt',
  vorschau: '4 Vorschau berechnet',
  probleme: '4a Problemzeilen aufgeklappt',
  schreibt: '5 Schreibt (312 von 667)',
  ergebnis: '6 Ergebnis'
}

export const edgeCases: Record<string, EdgeCase> = {
  'leere-quelle': { label: 'Leere Quelle (keine .md)' },
  'keine-typen': { label: 'Keine Typen gefunden' },
  'viele-typen': { label: 'Viele Typen (20)' },
  teilfehler: { label: 'Teilfehler beim Schreiben' },
  'zweiter-import': { label: 'Zweiter Import (alles schon importiert)' }
}

export const hint =
  'Im Feature Backlog öffnet ⋯ in der Kopfzeile „Anforderungen importieren …“. „Ordner wählen …“ steht für den ' +
  'Ordnerdialog des Systems. Jede Änderung an Feldern, Typen oder Status verwirft die Vorschau; „Importieren“ geht ' +
  'erst nach „Vorschau“. Randfälle kombinieren sich mit den Zuständen, etwa Vorschau mit „Zweiter Import“.'

const sourcePath = '~/Vaults/Tischplaner/Anforderungen'

const type = (name: string | null, count: number): FoundType => ({ name, count, imported: 0 })

const baseTypes: readonly FoundType[] = [
  type('Epic', 9),
  type('Feature', 99),
  type('PBI', 559),
  type('Issue', 5),
  type('UserStory', 3),
  type('Domain Card', 4),
  type('Documentation', 1),
  type(null, 3)
]

const moreTypes: readonly FoundType[] = [
  type('Spike', 6),
  type('Risk', 4),
  type('Decision', 7),
  type('Meeting Note', 12),
  type('Persona', 3),
  type('Glossary', 2),
  type('Test Case', 21),
  type('Release', 4),
  type('Bug', 8),
  type('Task', 15),
  type('Story', 2),
  type('Idea', 11)
]

const statuses = [
  { value: 'New', count: 518 },
  { value: 'Done', count: 79 },
  { value: 'In Test', count: 41 },
  { value: 'In Progress', count: 17 },
  { value: '', count: 14 },
  { value: 'Scoped', count: 5 },
  { value: 'Removed', count: 3 },
  { value: 'Designed', count: 1 },
  { value: 'Ready', count: 1 }
]

const problems: Record<ProblemKind, readonly string[]> = {
  parentMissing: [
    'Reservierung/PBI-0412 Tisch umbuchen.md',
    'Reservierung/PBI-0417 Warteliste zusammenführen.md',
    'Kasse/PBI-0233 Trinkgeld aufteilen.md',
    'Kasse/PBI-0240 Beleg per Mail.md',
    'Allgemein/UserStory Gast ohne Konto.md',
    'Allgemein/PBI-0602 Sprachwahl merken.md',
    'Archiv/PBI-0019 Alter Export.md'
  ],
  duplicateNames: ['Reservierung/Stornierung.md', 'Kasse/Stornierung.md'],
  withoutFeature: [
    'Inbox/PBI-0701 Ladezeit Startseite.md',
    'Inbox/PBI-0702 Schrift im Dunkelmodus.md',
    'Inbox/PBI-0703 Tastenkürzel Suche.md',
    'Inbox/PBI-0704 Druckansicht Tagesplan.md',
    'Inbox/PBI-0705 Fehler beim Abmelden.md',
    'Inbox/PBI-0706 Favoriten sortieren.md',
    'Inbox/PBI-0707 Hinweis bei Überbuchung.md',
    'Inbox/PBI-0708 Export als CSV.md',
    'Inbox/PBI-0709 Rollen im Team.md',
    'Inbox/PBI-0710 Mehrere Standorte.md',
    'Inbox/Issue Doppelte Benachrichtigung.md',
    'Inbox/Issue Zeitzone im Kalender.md'
  ]
}

const total = (types: readonly FoundType[]): number => types.reduce((sum, one) => sum + one.count, 0)

/** Die gelesene Quelle, je nach Randfall. */
export function scanFor(isOn: (edgeCase: string) => boolean): SourceScan {
  const noProblems: Record<ProblemKind, readonly string[]> = { parentMissing: [], duplicateNames: [], withoutFeature: [] }
  if (isOn('leere-quelle'))
    return { path: sourcePath, files: 0, types: [], statuses: [], existingEpics: 0, problems: noProblems }
  if (isOn('keine-typen')) {
    const untyped = [type(null, total(baseTypes))]
    return { path: sourcePath, files: total(untyped), types: untyped, statuses: [], existingEpics: 0, problems: noProblems }
  }
  const many = isOn('viele-typen')
  const second = isOn('zweiter-import')
  const types = (many ? [...baseTypes.slice(0, -1), ...moreTypes, ...baseTypes.slice(-1)] : baseTypes).map((one) =>
    second && one.name ? { ...one, imported: one.count } : one
  )
  return {
    path: sourcePath,
    files: total(types),
    types,
    statuses,
    existingEpics: 2,
    problems: second ? noProblems : problems
  }
}

const failures: readonly Failure[] = [
  { path: '.scratch/reservierung/issues/14-tisch-umbuchen.md', reason: 'exists' },
  { path: '.scratch/kasse/spec.md', reason: 'denied' },
  { path: '.scratch/kasse/issues/03-beleg-per-mail.md', reason: 'locked' }
]

/** Was die Zustände ab „Schreibt“ zeigen; die Zahlen kommen aus der Vorschau der Vorbelegung. */
function phaseFor(state: string, view: Omit<ImportDialogView, 'phase'>, partial: boolean): ImportPhase {
  const preview = view.preview ?? previewOf(view.scan!, view.choices)
  if (state === 'schreibt') return { kind: 'writing', done: Math.min(312, preview.writes), total: preview.writes }
  if (state !== 'ergebnis') return { kind: state === 'quelle' ? 'choose' : state === 'liest' ? 'reading' : 'mapping' }
  const failed = partial ? failures : []
  return {
    kind: 'done',
    epics: preview.epics.fresh,
    features: preview.features + (preview.problems.some(({ kind }) => kind === 'withoutFeature') ? 1 : 0),
    tickets: preview.tickets,
    created: preview.writes - failed.length,
    failed
  }
}

/** Der Dialog im Zustand `state`; `null` heißt zu. */
export function viewFor(state: string, isOn: (edgeCase: string) => boolean): ImportDialogView | null {
  if (state === closedState) return null
  const scan = scanFor(isOn)
  const read = !['quelle', 'liest'].includes(state)
  const choices = defaultChoices(scan, defaultFields)
  const previewed = ['vorschau', 'probleme', 'schreibt', 'ergebnis'].includes(state) && scan.files > 0
  const base = {
    scan: read ? scan : null,
    path: state === 'quelle' ? null : scan.path,
    choices,
    fieldsOpen: state === 'felder' || (read && isOn('keine-typen')),
    preview: previewed ? previewOf(scan, choices) : null,
    openProblems: state === 'probleme' ? (['parentMissing', 'duplicateNames'] as ProblemKind[]) : []
  }
  return { ...base, phase: phaseFor(state, { ...base, scan }, isOn('teilfehler')) }
}
