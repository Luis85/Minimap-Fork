/** Ein kleines Projekt mit Roadmap, Board und einer Plandatei (remote-control/570), für jeden Weg zur Operation dasselbe. */
const ticket = (number: string, status: string, type = 'task') =>
  `# ${number}: Ticket\n\n**Type:** ${type}\n\n**Status:** ${status}\n`

export const ROADMAP_PROJECT = {
  'docs/ueberblick/roadmap.md': `# Roadmap

## Danach

### Suche

**Warum:** Man findet nichts.

**Fertig, wenn:** Man findet es.

**Gehört dazu:** \`alpha\`, \`bugs\`

## Jetzt

### Erstes Release

**Warum:** Fremde sollen es ausprobieren.

**Fertig, wenn:** Es läuft.

**Entschieden:** 2026-12-24 · Luis85

**Wartet auf:** Die Freigabe des Besitzers.

**Release:** 0.1.0

**Gehört dazu:** \`alpha\`

## Danach

### Später in der Datei

**Warum:** Auch.

**Fertig, wenn:** Ja.

**Gehört dazu:** \`beta\`

## Nicht

### Editor

**Warum:** Gibt es schon.
`,
  '.scratch/alpha/spec.md': '# Alpha\n',
  '.scratch/alpha/issues/01-a.md': ticket('01', 'resolved'),
  '.scratch/alpha/issues/02-b.md': ticket('02', 'ready-for-agent'),
  '.scratch/beta/spec.md': '# Beta\n',
  '.scratch/beta/issues/01-c.md': ticket('01', 'needs-info', 'bug'),
  '.scratch/beta/issues/02-d.md': ticket('02', 'claimed'),
  '.scratch/releases/spec.md': '# Releases\n',
  '.scratch/releases/plan/0.1.0.md':
    '---\nschema_version: 1\nversion: "0.1.0"\nstatus: "in-progress"\nscope:\n  - ticket: "alpha/01"\n  - ticket: "beta/02"\n  - ticket: "alpha/99"\n---\n'
} as const
