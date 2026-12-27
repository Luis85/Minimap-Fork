/** Das Blatt hinter dem Kontextknopf eines Chats (remote-control/221; Teil von `remote.ts`). */
export const remoteAbout = {
  title: 'Mehr zum Chat',
  quota: 'Kontingent',
  noQuota: 'Für dieses Konto ist kein Kontingent bekannt.',
  localQuota: 'Das Modell läuft auf dem Rechner, ohne Kontingent.',
  stale: 'Nicht aktualisiert',
  limit: 'Limit erreicht',
  limitUntil: (time: string) => `Limit erreicht bis ${time}`,
  context: 'Kontext jetzt',
  ofTokens: (used: string, limit: string) => `${used} von ${limit} Token`,
  /** Ein berechneter, nicht vom Anbieter gemeldeter Anteil. */
  about: (percent: string): string => `ca. ${percent}`,
  /** Ab 85 und ab 95 Prozent. */
  levels: { 2: 'Wird voll', 3: 'Fast voll' },
  usage: 'Verbrauch aller Aufträge',
  tokens: 'Token',
  inOut: (input: string, output: string) => `${input} ein · ${output} aus`,
  cached: (tokens: string) => `davon ${tokens} aus dem Zwischenspeicher`,
  partial: 'Ältere Aufträge unvollständig',
  cost: 'Kosten',
  runs: 'Aufträge',
  time: 'Laufzeit',
  activity: {
    title: 'Aktivität',
    tools: 'Werkzeugaufrufe',
    failed: 'Gescheitert oder abgelehnt',
    subagents: 'Unteragenten',
    begun: 'Abgezweigte Chats',
    approvals: 'Freigaben',
    compactions: 'Verdichtungen',
    subscriptions: 'Aktive Abos',
    wakes: 'Weckungen'
  },
  /** Der Eintrag im Backlog, in den der Chat schreibt (237). */
  work: 'Arbeitsstand',
  noWork: 'Keiner',
  onlyHere: 'Nur auf dem Rechner',
  setup: 'Womit',
  access: 'Berechtigung',
  place: 'Wo',
  project: 'Projekt',
  folder: 'Ordner',
  folders: { main: 'Hauptordner', worktree: 'Eigener Worktree' },
  unknown: 'unbekannt'
}
