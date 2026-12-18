// Neue Texte des Entwurfs, beim Bau in den Katalog `src/shared/i18n/{de,en}/` unter `studio.designSystems`.
const de = {
  heading: 'Designsysteme',
  prototypes: 'Prototypen',
  add: 'Designsystem hinzufügen',
  menuLabel: (name: string) => `Aktionen für ${name}`,
  isDefault: 'Standard',
  linkedCount: (n: number) => (n === 1 ? '1 Prototyp' : `${n} Prototypen`),
  invalid: 'Tokens ungültig',
  inWorktree: 'Im Worktree geändert',
  unset: 'Nicht eingerichtet',
  empty: 'Keine Designsysteme',
  linkedFile: 'verknüpft',
  create: {
    describe: 'Aus Beschreibung …',
    derive: 'Aus dem Projekt ableiten …',
    import: 'DESIGN.md importieren …',
    duplicate: 'Duplizieren …'
  },
  menu: {
    open: 'Öffnen',
    makeDefault: 'Als Standard setzen',
    duplicate: 'Duplizieren …',
    remove: 'Löschen …',
    defaultLocked: 'Erst ein anderes Designsystem als Standard setzen',
    choose: 'Designsystem wählen …'
  },
  bar: {
    label: 'Designsystem',
    none: 'Kein Designsystem',
    changed: 'Designsystem geändert',
    current: 'Aktuell',
    tokensWaiting: 'Tokens warten',
    apply: 'Übernehmen',
    ignore: 'Ignorieren',
    choose: 'Wählen …'
  },
  column: {
    notes: (n: number) => `Rückmeldungen (${n})`,
    prototypes: (n: number) => `Prototypen (${n})`,
    tabs: 'Spalte',
    applyAll: (n: number) => `Auf alle übernehmen (${n})`,
    noneLinked: 'Keine verknüpften Prototypen'
  },
  rowState: {
    current: 'Aktuell',
    changed: 'Designsystem geändert',
    waiting: 'Wartet',
    sent: 'Zugestellt',
    noSession: 'Keine Session',
    tokensWaiting: 'Tokens warten'
  },
  session: { none: 'Keine Session', chat: 'Chat', terminalOf: (name: string) => `Session ${name}` },
  specimen: { missing: 'Musterseite fehlt' },
  newSession: {
    title: 'Neue Session',
    describeSubtitle: 'Designsystem aus Beschreibung',
    deriveSubtitle: 'Designsystem aus dem Projekt',
    name: 'Name',
    description: 'Beschreibung',
    request: 'Startauftrag',
    start: 'Session starten',
    cancel: 'Abbrechen'
  },
  importDialog: { title: 'DESIGN.md importieren', file: 'Datei', name: 'Name', submit: 'Importieren' },
  duplicateDialog: { title: 'Designsystem duplizieren', name: 'Name', submit: 'Duplizieren', copy: (n: string) => `${n} Kopie` },
  linkDialog: { title: 'DESIGN.md einrichten', link: 'Verknüpfen', import: 'Importieren', name: 'Name', submit: 'Einrichten' },
  deleteDialog: {
    title: 'Designsystem löschen',
    move: (n: number) => (n === 1 ? '1 Prototyp umhängen auf' : `${n} Prototypen umhängen auf`),
    submit: 'Löschen'
  },
  chooseDialog: { title: 'Designsystem wählen', submit: 'Übernehmen' },
  idea: {
    heading: 'Idee',
    idea: 'Idee',
    designSystem: 'Designsystem',
    none: 'Keins',
    defaultSuffix: ' (Standard)',
    tooLarge: 'Designsystem zu groß',
    generate: 'Entwurf erzeugen',
    back: 'Zurück',
    sample: 'Kunden sehen offene Rechnungen und zahlen mehrere auf einmal.'
  },
  requestText: (name: string, path: string, extra: string) =>
    `Lege das Designsystem „${name}“ an: ${path}/DESIGN.md im DESIGN.md-Format (Tokens im Frontmatter: name, colors, typography, spacing, rounded, components; Leitlinien als Text). Schreibe ${path}/preview.html: Farben, Schriftskala, Abstände und jede Komponente aus components mit ihren Zuständen, nur mit --ds-*-Variablen. ${extra}`,
  deriveExtra: 'Leite alles aus den Stilen und Komponenten des Projekts ab und nenne die Quellen in den Leitlinien.',
  describeExtra: 'Grundlage ist die Beschreibung unten.'
}

export type Texts = typeof de

const en: Texts = {
  heading: 'Design systems',
  prototypes: 'Prototypes',
  add: 'Add design system',
  menuLabel: (name) => `Actions for ${name}`,
  isDefault: 'Default',
  linkedCount: (n) => (n === 1 ? '1 prototype' : `${n} prototypes`),
  invalid: 'Tokens invalid',
  inWorktree: 'Changed in worktree',
  unset: 'Not set up',
  empty: 'No design systems',
  linkedFile: 'linked',
  create: {
    describe: 'From description …',
    derive: 'Derive from project …',
    import: 'Import DESIGN.md …',
    duplicate: 'Duplicate …'
  },
  menu: {
    open: 'Open',
    makeDefault: 'Make default',
    duplicate: 'Duplicate …',
    remove: 'Delete …',
    defaultLocked: 'Make another design system the default first',
    choose: 'Choose design system …'
  },
  bar: {
    label: 'Design system',
    none: 'No design system',
    changed: 'Design system changed',
    current: 'Current',
    tokensWaiting: 'Tokens waiting',
    apply: 'Apply',
    ignore: 'Ignore',
    choose: 'Choose …'
  },
  column: {
    notes: (n) => `Notes (${n})`,
    prototypes: (n) => `Prototypes (${n})`,
    tabs: 'Column',
    applyAll: (n) => `Apply to all (${n})`,
    noneLinked: 'No linked prototypes'
  },
  rowState: {
    current: 'Current',
    changed: 'Design system changed',
    waiting: 'Waiting',
    sent: 'Delivered',
    noSession: 'No session',
    tokensWaiting: 'Tokens waiting'
  },
  session: { none: 'No session', chat: 'Chat', terminalOf: (name) => `Session ${name}` },
  specimen: { missing: 'Specimen page missing' },
  newSession: {
    title: 'New session',
    describeSubtitle: 'Design system from description',
    deriveSubtitle: 'Design system from project',
    name: 'Name',
    description: 'Description',
    request: 'Start request',
    start: 'Start session',
    cancel: 'Cancel'
  },
  importDialog: { title: 'Import DESIGN.md', file: 'File', name: 'Name', submit: 'Import' },
  duplicateDialog: { title: 'Duplicate design system', name: 'Name', submit: 'Duplicate', copy: (n) => `${n} copy` },
  linkDialog: { title: 'Set up DESIGN.md', link: 'Link', import: 'Import', name: 'Name', submit: 'Set up' },
  deleteDialog: {
    title: 'Delete design system',
    move: (n) => (n === 1 ? 'Move 1 prototype to' : `Move ${n} prototypes to`),
    submit: 'Delete'
  },
  chooseDialog: { title: 'Choose design system', submit: 'Apply' },
  idea: {
    heading: 'Idea',
    idea: 'Idea',
    designSystem: 'Design system',
    none: 'None',
    defaultSuffix: ' (default)',
    tooLarge: 'Design system too large',
    generate: 'Generate draft',
    back: 'Back',
    sample: 'Customers see open invoices and pay several at once.'
  },
  requestText: (name, path, extra) =>
    `Create the design system “${name}”: ${path}/DESIGN.md in DESIGN.md format (tokens in the frontmatter: name, colors, typography, spacing, rounded, components; guidance as prose). Write ${path}/preview.html: colours, type scale, spacing and every component in components with its states, using only --ds-* variables. ${extra}`,
  deriveExtra: 'Derive everything from the project’s styles and components and name the sources in the guidance.',
  describeExtra: 'Base it on the description below.'
}

export function texts(language: string): Texts {
  return language === 'en' ? en : de
}
