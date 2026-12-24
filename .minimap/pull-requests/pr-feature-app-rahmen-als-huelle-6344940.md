---
schema_version: 3
id: "pr-feature-app-rahmen-als-huelle-6344940"
title: "App-Rahmen als reine Hülle: Regionen, Ansichten und Beiträge über die Plugin-API"
stage: "design"
claim:
  status: "claimed"
  since: "2026-12-24T10:07:28.115Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/app-rahmen-als-huelle"
base: "main"
worktree: ".claude/worktrees/feature-app-rahmen-als-huelle"
created_at: "2026-12-24T10:07:28.115Z"
updated_at: "2026-12-24T10:18:40.100Z"
github:
  number: 357
  url: "https://github.com/MichaelKayos/Minimap/pull/357"
  node_id: "PR_kwDOWAAyNc8AAAABZxz1MA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:design"
  milestone: null
  head_sha: "5bcd642176148ea05aa0afdf13ad7aab69c86c1c"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "mergeable"
  merge_state: "unstable"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 0
    failing: 0
    pending: 1
    skipped: 27
    failing_names: []
  additions: 255
  deletions: 0
  changed_files: 4
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2026-12-24T10:18:26Z"
  updated_at: "2026-12-24T10:18:30Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-24T10:18:40.100Z"
---

# App-Rahmen als reine Hülle: Regionen, Ansichten und Beiträge über die Plugin-API

`pr-feature-app-rahmen-als-huelle-6344940` · [#357](https://github.com/MichaelKayos/Minimap/pull/357) · Stufe: design

## Worum es geht

Der Rahmen der Oberfläche kennt heute seine Fachbereiche: `components/frame/` importiert 46 Komponenten anderer Bereiche, und Sessions, Board, Explorer, Einstellungen und Kosten umgehen die Plugin-API. Ziel ist ein Rahmen, der nur Regionen und Register kennt; die Kernbereiche melden sich als feste Kern-Erweiterungen an, und eine Erweiterung kann eine Ansicht je Typ ersetzen. Dieser PR hält in der Stufe `design` den Plan dazu; Code ändert er noch nicht.

## Tickets

- noch keine; der Schnitt folgt nach G5 (Stufen 0 bis 7 im Plan)

## Änderungen

- Plan `.scratch/oberflaechen-architektur/specs/app-rahmen-als-huelle.md`: Befund mit Zahlen, Anforderungen A1 bis A21, Entwurf mit Einteilung je Ordner, Entscheidungen 1 bis 57, Anforderung A22, Stufen, Gates
- `.scratch/oberflaechen-architektur/spec.md`: beide Pläne gelistet
- Plan `.scratch/oberflaechen-architektur/specs/komponenten-bibliothek.md`: Anliegen, gezählter Stand, Fakten zu Nuxt UI, vier Entscheidungen
- `.scratch/erweiterungen/spec.md`: Querverweis auf den Plan
- `docs/review/plan-app-rahmen-als-huelle-2026-12-24.md` und `…-2026-12-24-2.md`: zwei unabhängige Prüfungen des Plans für G1 bis G3, unverändert
- `.scratch/oberflaechen-architektur/prototype/feste-erweiterungen/`: Clickdummy für G4, Einstellungen › Erweiterungen mit den festen Zeilen in vier Fassungen
- `GLOSSARY.md`: „Ansicht (Oberfläche)“ und „Region“
- `.scratch/oberflaechen-architektur/research/zuordnung-stores-composables.md`: Entwurf der Zuordnung für A13

## Prüfung

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- nichts

## Offen

- Profil `komplex` und Einstieg `loesung` bestätigt (24.12.2026)
- Prüfung des Plans (24.12.2026): G1 erfüllt; G2 und G3 nicht erfüllt, 4 P0 und 10 P1. Alle im Grilling am selben Tag beantwortet (Entscheidungen 8 bis 31, Anforderungen A15 bis A21)
- Zweite Prüfung (24.12.2026, auf `7616f25fd`): G1 trägt, G2 und G3 weiter nicht erfüllt, 5 P0, 15 P1, 2 P2; alle 14 Befunde der ersten Prüfung gelten als teilweise beantwortet. Noch nicht eingearbeitet
- G4 erfüllt (Luis, 24.12.2026): eingeklappte Gruppe „Immer an“ mit 16 Zeilen (Konten kam mit Entscheidung 56 dazu); „Fenster“ und „Einrichtung“ entfallen, eine fehlgeschlagene feste Erweiterung öffnet die Gruppe (Entscheidungen 32, 34, 35, 46, 47)
- Umfang gekürzt (Entscheidung 33): Wahl und Tausch beim Ersetzen gehören in den Plan der Nutzer-Erweiterungen, A19 entfällt hier
- Die fünf P0 der zweiten Prüfung sind entschieden (Entscheidungen 34 bis 39): 14 neue feste Kern-Erweiterungen, Beiträge für Titelzeile und Statusleiste, Terminal-Probe als Versuch in Stufe 1, Messung über den Diff der Probe, Kriterium für Stores und Composables
- Drei neue Anliegen (24.12.2026): der Rahmen als Komponenten-Bibliothek für Dialoge, Hinweise und Fehler, Orientierung an Nuxt UI, Konsolidierung der Basis-Komponenten. Im Plan unter „Offene Fragen“ mit dem gezählten Stand, noch keine Anforderungen
- Nachgezählt: Die Probe aus A14 ändert heute 9 Dateien des Rahmens und 2 der Host-API; die Zuordnung der 41 Stores und 43 Composables des Rahmens liegt als Entwurf unter `research/`
- Entscheidungen 40 bis 45 (24.12.2026): Behälter der Titelzeile nur für Kern-Erweiterungen und Bestehendes; kleinstes Inkrement sind die Stufen 0 bis 3; die Komponenten-Bibliothek bekommt einen eigenen Plan (Nuxt UI zuerst als Vorbild, Umstellung je Bereich in Stufe 5, Herausgabe über `@minimap/extension-api`); hier bleibt die Naht als A22
- Plan `specs/komponenten-bibliothek.md` über `intake-work` angelegt: Profil `komplex`, Einstieg `discovery`, bestätigt am 24.12.2026; er läuft auf diesem Pull Request weiter
- Bestandsaufnahme der UI-Muster liegt unter `research/` und steht als Tabelle im Plan der Bibliothek (Knopf, Dialog und Feld haben ein genutztes Vokabular; für Hinweis, Fehler mit Ausweg und Leer gibt es keinen Baustein: 702 Ansagen direkt in der Ansicht). Die erste Fassung nannte „584 Klassensätze“ an Knöpfen; das zählte Zeichenketten, gemeinsam sind es 19 Kombinationen
- Entscheidungen 48 bis 57 (24.12.2026) zu den P1 der zweiten Prüfung: Geltung der Hypothese je Art von Beitrag, A15, `settings.ts` im Umfang, alte Namen, Ausfall der Einstellungen, Sperre ab Stufe 1, Prüfung für A20, Testregel, Konten als Erweiterung, Zuordnung der zwölf unklaren Stores und Composables
- Nachzählung liegt unter `research/`: 205 Importe der Rahmenseite in Bereiche; für 25 von 89 Importen von Komponenten und Modulen ist keine Stufe zuständig, und 34 der 36 Importe der Stufen 1 bis 4 zeigen in Bereiche, die erst in Stufe 5 Erweiterung werden
- Auftrag vom 24.12.2026: den ganzen Umbau als Tickets schneiden und den Pull Request `ready-for-dev` setzen; vier Entscheidungen dazu stehen aus (Gates, Anmeldung vor dem Umzug, Tickets der Bibliothek, Clickdummy)
- Nächster Schritt: `review-plan problem` für die Bibliothek
- Bibliothek: Problem, Hypothese, Ziel und Umfang als Entwurf nach `frame-problem`; kleinstes Inkrement sind die Meldungen einer Ansicht (Fehler, Leer, Laden, Hinweis) in einem Bereich mit einer Prüfung und dem Versuch mit Nuxt UI; G1 und G2 offen
- G1 und G4 erfüllt, G2, G3 und G5 offen; ein ADR zu den Entscheidungen 1 und 2 steht aus
- #277, #305 und #289 sind gemergt; kein Schritt wartet auf sie

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-app-rahmen-als-huelle-6344940 -->

## Kommentare
