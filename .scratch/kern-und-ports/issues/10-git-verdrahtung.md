---
stage: build
---

# 10: Git hinter einem öffentlichen Port verdrahten

**What to build:** Die vier Direktimporte in die Git-Erweiterung auf einen dokumentierten Einstieg über den Plugin-Zusammenbau zurückführen.

**Type:** task

**Plan:** [Umsetzungsplan · A](../../architecture/specs/plugin-app-core.md#a-ereignisse-und-workflows) · [Review · M3](../../architecture/research/plugin-app-core/README.md)

**Blocked by:** prozesse-und-zusammenbau/13

**Status:** ready-for-agent

## Umfang

PR #288, zuletzt 11c648cd7. In src/main/app/app-parts.ts, compose.ts, inbox-stdio.ts und src/main/ipc/routes/all.ts die Importe aus git/service und git/standalone-inbox ablösen. Gemeinsame Typen hinter dem Git-Port halten, Implementierungsdetails beim Eigentümer. Die allgemeine Aufteilung des Git-Ordners aus kern-und-ports/08 bleibt unabhängig.

## Abnahmekriterien

- [ ] Git bleibt eine feste Erweiterung. Rohe CLI-, Datei- und Worktree-Adapter werden nicht als öffentliche Git-Fähigkeit ausgegeben.
  - Prüfung: review · Die neue Importprüfung findet keinen der vier bisherigen Sonderwege und keine neue Umgehung durch ein Sammelmodul. · manual
- [ ] App und Inbox ohne Fenster erhalten die jeweils nötige Git-Funktion ohne zweite Geschäftslogik.
  - Prüfung: review · Die Tests für beide Einstiege nutzen denselben fachlichen Port. Ohne Fenster startet kein Fensterdienst. · manual
- [ ] Start, Schließen und Fehler bei der Vorbereitung geben Ressourcen genau einmal frei.
  - Prüfung: review · Der bestehende Git-Workflow und die Prüfungen der Worktree-Vorbereitung bleiben mit Testadaptern gültig. · manual

## Comments

21.12.2026 · 3fb4fbe8e und 5bfdc2eec · Gemeinsamer Git-Zugang für App, fensterlosen Autopilot und Inbox. Die privaten Adapter bleiben im Zusammenbau des festen Plugins. Direkte und indirekte Imports werden geprüft. Freigabe zur Umsetzung nach dem [Abgleich des Zielstands](../../architecture/research/plugin-app-core/ausgangsstand.md). Persönliche Abnahme von Prozesse und Zusammenbau 13 bleibt offen.

21.12.2026 · Vor der Triage den Zielstand prüfen. Ist die Korrektur dort bereits enthalten, mit dem angegebenen Gegenfall belegen und keine zweite Implementation anlegen.
