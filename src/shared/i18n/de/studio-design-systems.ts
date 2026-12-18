import type { DesignSystemReason } from '../../studio/design-systems-model'

/** Der Abschnitt „Designsysteme“ in der Seitenleiste des Studios (design-systems/05, D14, D31, D36). */
export const designSystems = {
  heading: 'Designsysteme',
  add: 'Designsystem hinzufügen …',
  toggle: 'Designsysteme ein- oder ausklappen',
  menuLabel: (name: string) => `Aktionen für ${name}`,
  isDefault: 'Standard',
  linkedCount: (n: number) => (n === 1 ? '1 Prototyp' : `${n} Prototypen`),
  outdatedCount: (n: number) => `${n} geändert`,
  invalid: 'Tokens ungültig',
  /** design-systems/08 (D23, D32): Der Token-Block eines Prototyps wartet auf eine freie Session. */
  tokensWaiting: 'Tokens warten',
  inWorktree: 'Im Worktree geändert',
  noSession: 'Keine Session',
  unset: 'Nicht eingerichtet',
  setUp: 'Einrichten …',
  setUpLabel: (path: string) => `${path} einrichten`,
  showAll: (n: number) => `Alle anzeigen (${n})`,
  showLess: 'Weniger anzeigen',
  failed: 'Designsystem',
  create: {
    describe: 'Aus Beschreibung …',
    derive: 'Aus dem Projekt ableiten …',
    import: 'DESIGN.md importieren …',
    duplicate: 'Duplizieren …'
  },
  menu: {
    open: 'Öffnen',
    makeDefault: 'Standard für neue Prototypen',
    duplicate: 'Duplizieren …',
    remove: 'Löschen …',
    defaultLocked: 'Erst ein anderes Designsystem als Standard setzen'
  },
  /** Warum „Tokens ungültig“, als Tooltip am Wort. */
  reasons: {
    conflicted: 'DESIGN.md enthält Konfliktmarken',
    'invalid-format': 'DESIGN.md hat kein lesbares Frontmatter',
    'missing-name': 'DESIGN.md nennt keinen Namen',
    'missing-colors': 'DESIGN.md nennt keine Farben',
    'invalid-tokens': 'DESIGN.md enthält ungültige Tokens',
    'missing-design': 'Keine DESIGN.md im Ordner',
    unreadable: 'DESIGN.md lässt sich nicht lesen',
    'invalid-link': 'Verknüpfung ungültig',
    'link-missing': 'Verknüpfte DESIGN.md fehlt',
    'newer-version': 'Mit neuerer Version gespeichert'
  } satisfies Record<DesignSystemReason, string>
}

export type DesignSystemsMessages = typeof designSystems
