---
stage: build
---

# 11: Release Notes

**What to build:** Der Reiter „Release Notes“ der Seite eines Releases zeigt den Abschnitt `## Release Notes` der Release-Datei; „Entwurf erzeugen“ schreibt ihn aus den erledigten Tickets des Umfangs, nach dem Diff.

Plan: [Releases](../spec.md) · Entscheidungen D8, D20; Festlegungen 3, 7, 11. Clickdummy: Reiter „Release Notes“ in `ReleaseSeite.vue` (Zustand `#notes`).

**Anforderungen:** A9

**Type:** task

**Blocked by:** 10

**Status:** ready-for-agent

Wartet auf 10 nur wegen der gemeinsamen Seite eines Releases.

## Abnahmekriterien

- [ ] Eine reine Funktion in `src/shared/` erzeugt den Entwurf: die Titel der erledigten Tickets des Umfangs, nach dem Veröffentlichen die aus `shipped`; Typ `bug` unter „Behoben“, alle anderen unter „Neu“ (englisch „Fixed“, „New“), je Gruppe in der Reihenfolge des Umfangs; eine leere Gruppe fehlt (Festlegung 11).
  - Prüfung: standard · Unit-Tests für offenes und veröffentlichtes Release, beide Sprachen, nur Fehler, kein erledigtes Ticket · manual
- [ ] Der Reiter zeigt den Abschnitt als Markdown; fehlt er, steht dort nur „Entwurf erzeugen“.
  - Prüfung: standard · Komponententests mit und ohne Abschnitt · manual
- [ ] „Entwurf erzeugen“ und „Neu erzeugen …“ zeigen den Diff des Abschnitts und schreiben nur ihn; der übrige Text der Datei bleibt (D8).
  - Prüfung: review · Komponententest sieht den Diff und einen Aufruf, der nur den Abschnitt ersetzt; von Hand geänderter Text außerhalb bleibt · manual
- [ ] Das geht auch an einem veröffentlichten Release (Festlegung 12), nicht an einem ungültigen.
  - Prüfung: standard · Komponententests für beide · manual
- [ ] Texte nur aus dem Katalog `src/shared/i18n/de/` und `src/shared/i18n/en/`, keine Erklärtexte; Status immer auch als Wort.
  - Prüfung: standard · Katalogtests bestehen, beide Sprachen ohne Lücke · manual
- [ ] Der Reiter ist in der echten App gegen den Clickdummy geprüft.
  - Prüfung: review · Screenshot unter `## Comments` · manual
- [ ] `npm run check:fast`, `npm run quality:change` und die CI des Pull Requests sind grün.
  - Prüfung: standard · grüner CI-Lauf des Commits unter `## Comments` · manual

## Comments

- 2026-12-24 · Geschnitten nach Runde 1 des Clickdummys (D14 bis D28); vom Nutzer zum Bau freigegeben („Alles Baubare“).
- 2026-12-25 · gebaut in Welle 9 (Commits f6ea48d15, 691655649, 6ccebbb70), Prüfung am Ende. Auf 6ccebbb70 grün: `check:fast -- 5ed53d00c` (23068 bestanden), `quality:change`, `check:push -- --voll` (Einstieg unverändert 362.246 Bytes). Live geprüft auf 691655649 bei 1280 und 1030 px an einem offenen und einem veröffentlichten Release (`git diff` im Beispielordner zeigt nur den Abschnitt), Bilder noch nicht im Ticket. Dialogart `release-notes`; der Bereich der Reiter liegt jetzt in `ReleasePanel.vue`. Nebenbei: `ReleaseDiffDialog` faltet lange Dateien auf die Änderung (gilt auch für Speichern, Planungsfläche, Veröffentlichen). Abweichungen vom Clickdummy: kein „Entwurf“, kein „aus n erledigten Tickets“, kein „Noch keine Release Notes“ (ohne Abschnitt nur der Knopf); „Neu erzeugen …“ auch am veröffentlichten Release. Entscheidungen: nach dem Veröffentlichen zählt jedes auffindbare Ticket aus `shipped`, auch ein wieder offenes; leerer oder gleicher Entwurf zeigt „Keine Änderung“ und schreibt nichts; ein Abschnitt ohne Text gilt als fehlend; auch am abgesagten Release möglich; Tickettitel unverändert (Markdown darin wirkt). Offen: 6ccebbb70 nicht noch einmal live angesehen, Bilder ins Ticket, CI.
