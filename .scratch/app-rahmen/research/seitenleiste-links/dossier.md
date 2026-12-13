---
id: seitenleiste-links-dossier
type: dossier
title: "Research dossier: Linke Seitenleiste grundsätzlich neu gestalten"
status: draft
item_ref: "chat:2026-12-13-seitenleiste-links"
item_title: Linke Seitenleiste grundsätzlich neu gestalten
tracker: other
iteration: ITER-01
mode: deep
researched_on: 2026-12-13
product: Minimap
repository_commit: b7a743e1b114c783aac65441dafe2a92de06e5f0
recommendation: pending
confidence: unknown
writeback: off
requires_po_review: true
previous_iteration: none
tags: []
---

# Linke Seitenleiste grundsätzlich neu gestalten

## Summary

- Recommendation: pending — confidence unknown
- Why: In Arbeit.

## The item as written

```text
ich möchte nun am sidepanel arbeiten und das linke sidepanel grundsätzlich redesignen, lass uns dazu auf einen neuen worktree gehen und mit dem ui-clickdummy skill und dem feature-research skill eine solide informations architektur aufbauen
```

Antworten auf Rückfragen (Stakeholder-Aussage, E-004): Navigation und Inhalt vermischt; zu viele Reiter; skaliert nicht. Belege: nur eigene Erfahrung.

## Framing

- Problem hypothesis: [hypothesis] Wer mit Minimap mehrere Claude-Code-Sessions, Features, Worktrees und Dateien einer Umgebung parallel betreut, findet in der linken Seitenleiste nicht schnell und sicher, wo er ist und wohin er will: Seitenwechsel des Hauptbereichs und Objektbäume stehen vermischt im Reiter Work, weitere Inhalte stecken hinter Reitern und sind nie gleichzeitig sichtbar, und mit wachsender Zahl von Sessions, Features und Bereichen wird die Leiste länger und unübersichtlicher (E-001, E-002, E-003, E-004).
- Target users: [hypothesis] Entwickler und kleine Teams, die mit Claude-Code-Agenten in einem Projektordner arbeiten, besonders solche mit vielen gleichzeitigen Sessions und Worktrees.
- Desired outcome: [hypothesis] Nutzer erkennen jederzeit, wo sie sind, erreichen jeden Ort und jedes Objekt der Umgebung mit wenigen, vorhersehbaren Schritten, und neue Bereiche passen in die Leiste, ohne dass sie voller oder tiefer wird.
- Proposed solution (candidate, from the epic): Grundsätzliche Neugestaltung der linken Seitenleiste mit einer neuen Informationsarchitektur, erprobt als Klick-Dummy.
- Already covered: Die Seitenleiste existiert mit Reitern (main: Work, Dateien, Worktrees; Branch: zusätzlich Studio) und Navigationszeilen im Reiter Work (E-001, E-002, E-003). Es geht um Neuordnung, nicht um neue Inhalte.
- Research questions:
  - Q-problem-01: Welche Belege gibt es (Tickets, Kommentare, Reviews unter .scratch, öffentliche Diskussionen zu vergleichbaren Werkzeugen), dass Nutzer in Seitenleisten mit vermischter Navigation und Inhalt die Orientierung verlieren? (A-01)
  - Q-problem-02: Welche Inhalte der Seitenleiste brauchen Nutzer von Agenten-Werkzeugen gleichzeitig, welche nacheinander? (A-02)
  - Q-problem-03: Ab welcher Zahl von Sessions, Features oder Worktrees kippt eine Baum- oder Listenleiste nach Belegen? (A-03)
  - Q-problem-04: Welche Jobs erledigen Nutzer über die linke Leiste (Wechseln, Überwachen, Anlegen, Finden), und wie oft? (A-01, A-02)
  - Q-solutions-01: Wie ordnen VS Code, Cursor, Zed, JetBrains, Linear, Slack, Notion, Arc, Warp, Conductor, Claude Desktop/Code-Oberflächen und andere Agenten-Werkzeuge ihre linke Leiste (Activity Bar, Orte, Bäume, Abschnitte)? (A-04, A-07)
  - Q-solutions-02: Welche Muster trennen feste Navigation von kontextabhängigem Inhalt (Activity Bar plus Panel, Abschnitte mit Klappen, Favoriten, Zwei-Spalten)? (A-04)
  - Q-solutions-03: Wie skalieren diese Werkzeuge bei vielen Einträgen (Gruppierung, Filter, Anheften, Zuletzt, Suche)? (A-03)
  - Q-solutions-04: Wie verteilen sie Inhalte zwischen linker Leiste, rechter Leiste und Titelzeile? (A-08)
  - Q-market-01: Welche Richtung nehmen Oberflächen von Agenten-IDEs und Multi-Agent-Werkzeugen 2025–2026 bei der Navigation (Agenten-Liste statt Dateibaum, Inbox, Aufgaben)? (A-07)
  - Q-market-02: Welche Erwartungen an Seitenleisten setzen die Plattformen (macOS, Windows Fluent, GNOME) und Barrierefreiheits-Vorgaben (WAI-ARIA Muster für Navigation, Tabs, Tree)? (A-06)
  - Q-product-fit-01: Welche Grundsätze aus PRODUCT.md, GLOSSARY.md, Specs und ADRs muss die neue Leiste einhalten (ruhig, Status als Wort, Umgebung, Feld, Arbeitsbereich)? (A-04, A-09)
  - Q-product-fit-02: Welche Tickets und Specs (app-rahmen, sessions, suche, worktree-management, design-studio, workflows, agent-inbox, native-agent-sessions) legen heute Inhalt oder Verhalten der Seitenleiste fest, und welche offenen Tickets würden sie ändern? (A-07, A-08)
  - Q-product-fit-03: Wie grenzt sich die linke Leiste heute von rechter Leiste, Titelzeile, Statusleiste und Hauptbereich ab? (A-08)
  - Q-feasibility-01: Welche Komponenten, Stores, Einstellungen, Befehle, Tastenkürzel und Tests hängen an der heutigen Struktur (SidebarTab, sidebarTabs, go-sessions, go-explorer, Schublade)? (A-05)
  - Q-feasibility-02: Was kostet eine Neuordnung (Größe, Migration gespeicherter Einstellungen, E2E-Tests), und welche Teile lassen sich schrittweise umbauen? (A-05)
  - Q-feasibility-03: Welche Leistungsgrenzen hat der heutige Session-Baum und Explorer bei vielen Einträgen (Virtualisierung)? (A-03)
  - Q-ux-01: Wie sieht der heutige Ablauf für die häufigsten Aufgaben aus (Session wechseln, neue Session, Datei öffnen, Feature-Board, Inbox, Worktree), wie viele Schritte, welche Reiterwechsel? (A-01, A-02)
  - Q-ux-02: Welche Informationsarchitektur-Varianten (Orte oben plus Inhalt, Activity Bar, Abschnitte, Zwei-Spalten) passen zu Minimaps Arbeitsweise, und was spricht je dafür und dagegen? (A-04)
  - Q-ux-03: Welche Begriffe der Leiste (Work, Arbeitsbereich, Alle Sessions, Features) sind mehrdeutig, und wie heißen die Orte nach GLOSSARY.md? (A-04)
  - Q-ux-04: Wie bleiben Tastatur, Screenreader, schmales Fenster (Schublade) und Einklappen mindestens gleich gut? (A-06)
  - Q-risk-01: Welche Risiken bringt ein grundsätzlicher Umbau für bestehende Nutzer (Gewohnheit, verlorene gemerkte Reiter, Kürzel), und wie lassen sie sich mildern? (A-06)
  - Q-risk-02: Welche Risiken für Sorgfalt mit laufender Arbeit und Statusanzeige (laufende Sessions, „braucht dich“) entstehen, wenn Elemente verschoben oder versteckt werden? (A-09)
  - Q-value-01: Woran ließe sich messen, ob die neue Leiste Orientierung und Wege verbessert (Schritte, Zeit, Fehlklicks), ohne Telemetrie einzuführen? (A-01)
  - Q-value-02: Welcher Nutzen für Produkt und Weiterentwicklung (neue Bereiche ohne neue Reiter, weniger Sonderfälle im Code) ist zu erwarten? (A-07)

## Product context

- Repository: C:\Projects\Minimap (Worktree .claude/worktrees/sidepanel-redesign), branch feature/sidepanel-redesign von origin/feature/native-agent-sessions, commit b7a743e1b114c783aac65441dafe2a92de06e5f0; main bei abb81a62a [fact] (E-001, E-003)
- Related capabilities:

| Capability | Release status | Basis | Evidence |
|---|---|---|---|
| Reiter-Umschalter Work, Dateien, Worktrees | implemented-unreleased | repo:src/renderer/src/components/frame/SidePanel.vue@abb81a62a (main), kein Release-Tag im Repository | [fact] (E-003) |
| Reiter Studio | in-development | nur auf feature/native-agent-sessions | [fact] (E-001) |
| Navigationszeilen Arbeitsbereich, Alle Sessions, Features, Inbox | implemented-unreleased | SidebarViews.vue auf main | [fact] (E-002, E-003) |
| Navigationszeile Workflows | in-development | nur auf feature/native-agent-sessions | [fact] (E-002, E-003) |
| Gemerkter Reiter je Ordner, Breite, Einklappen, Schublade im schmalen Fenster | implemented-unreleased | repo:src/renderer/src/stores/sidebar.ts | [fact] (E-005) |
| Rechte Seitenleiste | implemented-unreleased | RightSidebarContent.vue auf main | [fact] (E-005) |

- Related backlog items: app-rahmen/31 (Seitenleiste unter der Titelzeile), sessions/42 (Seitenleiste mit Umschalter), suche/07, worktree-management/09, design-studio/08, app-rahmen/51 (Environment-View entlasten); Status je Ticket prüft die Perspektive product-fit.
- Existing research: keine Recherche zur Seitenleiste gefunden; gesucht unter .scratch/*/research (Bereiche app-rahmen, sessions, native-agent-sessions u. a.).

## Users and problem

In Arbeit.

## Prior art and alternatives

In Arbeit.

## Market and trends

In Arbeit.

## Product fit

In Arbeit.

## Feasibility

In Arbeit.

## UX and workflow

In Arbeit.

## Risks

In Arbeit.

## Value and metrics

In Arbeit.

## Findings

In Arbeit.

## Contradictions and competing explanations

In Arbeit.

## Assumptions

| ID | Statement | Kind | Importance | Evidence level | Test |
|---|---|---|---|---|---|
| A-01 | [hypothesis] Nutzer verlieren Orientierung oder Zeit, weil Seitenwechsel des Hauptbereichs und Objektbäume im selben Reiter stehen. | desirability | high | none | open |
| A-02 | [hypothesis] Reiter verbergen Inhalte, die Nutzer gleichzeitig brauchen (etwa Sessions und Dateien). | desirability | high | none | open |
| A-03 | [hypothesis] Die Leiste wird bei vielen Sessions, Features oder Worktrees unübersichtlich. | desirability | high | none | open |
| A-04 | [hypothesis] Eine Trennung in feste Orte und einen kontextabhängigen Inhaltsbereich ist für Nutzer leichter zu verstehen als Reiter mit gemischtem Inhalt. | usability | high | none | open |
| A-05 | [hypothesis] Die Neuordnung gelingt im Renderer, mit einer Migration der gespeicherten Einstellungen und ohne Änderung am Hauptprozess. | feasibility | medium | some | open |
| A-06 | [hypothesis] Tastatur, Screenreader, schmales Fenster und Einklappen bleiben mindestens gleich gut bedienbar. | usability | medium | none | open |
| A-07 | [hypothesis] Die neue Struktur nimmt künftige Bereiche (wie Studio, Workflows) auf, ohne neue Reiter oder Zeilen auf oberster Ebene. | viability | medium | none | open |
| A-08 | [hypothesis] Rechte Leiste, Titelzeile oder Statusleiste können Teile der linken Leiste sinnvoll übernehmen. | desirability | medium | none | open |
| A-09 | [hypothesis] Die Grundsätze „ruhig statt aufdringlich“ und „Status immer auch als Wort“ bleiben gewahrt. | ethical | low | some | open |

## Opportunity tree

In Arbeit.

## Proposed scope

In Arbeit.

## Story proposals

In Arbeit.

## Recommendation

In Arbeit.

## Limitations

In Arbeit.

## Open questions

- Keine Nutzerbelege außer der Erfahrung des Produktverantwortlichen (E-004) — owner: Produktverantwortlicher

## Changes since previous iteration

First iteration.

## Write-back

- State: off
- Mode and target: kein Tracker-Eintrag vorhanden; Ergebnis fließt in eine Spezifikation unter .scratch/app-rahmen/specs/ und den Klick-Dummy
- Instruction in this run: none
- Outcome: nicht zurückgeschrieben
- Reference: none
