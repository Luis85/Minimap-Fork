---
stage: build
---

# 05: Veröffentlichen mit offenem Umfang und `shipped`

**What to build:** „Veröffentlichen …“ auf der Seite eines offenen Releases listet die nicht erledigten Tickets im Umfang, lässt jedes in ein anderes offenes Release verschieben oder weglassen und schreibt nach dem Diff Status, `release_date` und die erledigten Tickets als `shipped`; danach ist das Release fest.

Plan: [Releases](../spec.md), D4, D5, D9, D10, D13, D24, D25; Festlegungen 2, 7, 8. Clickdummy: „Veröffentlichen …“ in `Dialoge.vue` (Zustand `#veroeffentlichen`).

**Anforderungen:** A7

**Type:** task

**Blocked by:** 04

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Der Dialog listet die nicht erledigten Tickets des lebendigen Umfangs (`isDone`), mit Status als Wort; je Ticket wählt man ein anderes offenes Release oder „weglassen“ (D9).
  - Prüfung: standard · Komponententest mit erledigten und offenen Tickets; nur offene erscheinen in der Liste · manual
- [ ] `release_date` ist Pflicht und steht vorher auf dem heutigen Tag; ohne Datum lässt sich nicht veröffentlichen (D4).
  - Prüfung: standard · Komponententest ohne Datum lässt den Knopf aus · manual
- [ ] Der Diff zeigt alle betroffenen Dateien: im veröffentlichten Release `status: "released"`, `release_date` und `shipped` mit genau den erledigten Tickets; in jedem Ziel-Release die neuen Einträge `- ticket: <bereich>/NN` (D5).
  - Prüfung: standard · Unit-Test der Änderung für ein Release mit Epic, Feature und Ticket im Umfang · manual
- [ ] Geschrieben wird über das Schreiben mehrerer Dateien aus 03: kein Schreiben, wenn sich eine Datei geändert hat; erst die Ziel-Releases, zuletzt das veröffentlichte (Festlegung 8).
  - Prüfung: review · Test mit einem von außen geänderten Ziel-Release schreibt keine Datei · manual
- [ ] Nach dem Veröffentlichen lesen Seite und Fortschritt `shipped`; neue Tickets im Epic oder Feature zählen nicht mehr; die Oberfläche bietet kein Wiederöffnen (D5, D9).
  - Prüfung: standard · Komponententest: neues Ticket im Feature nach dem Veröffentlichen ändert den Fortschritt nicht · manual
- [ ] Ein Ticket, das schon in einem anderen offenen Release steht, kann dorthin verschoben werden, ohne doppelt zu erscheinen (D10).
  - Prüfung: standard · Unit-Test: kein zweiter Eintrag im Ziel-Release · manual
- [ ] „Veröffentlichen …“ schreibt nur Release-Dateien und startet nichts (D25); danach steht das Release unter „Abgeschlossen“ (D24).
  - Prüfung: review · kein Aufruf von Git oder `gh` im Ablauf; Komponententest sieht das Release in der Liste „Abgeschlossen“ · manual
- [ ] Texte nur aus dem Katalog `src/shared/i18n/de/` und `src/shared/i18n/en/`, keine Erklärtexte; Aussehen in der echten App geprüft.
  - Prüfung: review · Screenshot des Dialogs unter `## Comments` · manual
- [ ] `npm run check:fast`, `npm run quality:change` und die CI des Pull Requests sind grün.
  - Prüfung: standard · grüner CI-Lauf des Commits unter `## Comments` · manual

## Comments

- 2026-12-20, angelegt aus dem Grilling (Spec D1 bis D11).

- 2026-12-20 · Übergabe an den Autopilot.

- 2026-12-24 · Angepasst an D24 und D25: schreibt nur, startet nichts; die Pipeline ist Ticket 13. Teilt die Seite eines Releases mit 08, 10, 11 und 12.
- 2026-12-25 · gebaut in Welle 6 (Commits 257b6bdc1, 10033506b, dcd8ad9cb), Prüfung am Ende. `quality:change` und `check:push -- --voll` grün auf dcd8ad9cb; `check:fast -- 98736b4a5` grün auf 10033506b (22976 bestanden); Journey `release-anlegen` 1 von 1 grün, jetzt mit Veröffentlichen. Dialog und Diff in der echten App angesehen (dunkel, deutsch), Bilder noch nicht im Ticket. Abweichungen vom Clickdummy: das Datum ist ein Feld; statt „n erledigte Tickets werden festgehalten“ der Fortschritt als Balken und Wort; Überschrift „n nicht erledigt“, Auswahl „Nach 0.2.0 verschieben“; vor dem Schreiben der Diff mit „Zurück“; danach bleibt man auf der Seite (kein Reiter „Pipeline“, D28). Zu entscheiden: verworfene Tickets (`wontfix`, archiviert, eingestelltes Feature) stehen nicht in der Liste (D12), Kriterium 1 liest sich wörtlich weiter; liegt ein Ticket im Ziel schon über Feature oder Epic, entsteht kein eigener Eintrag (D10); mit ungespeicherten Eingaben auf der Seite ist „Veröffentlichen …“ aus. Lücke: ein ungespeicherter Zug der Planungsfläche aus dem oder in das veröffentlichte Release fällt ohne Hinweis weg. Offen: `--affected` über alles, CI.
