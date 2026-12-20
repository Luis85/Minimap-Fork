# 04: Releases-Ansicht im Feature Backlog

**What to build:** Die Ansicht „Releases“ im Feature Backlog nach dem abgenommenen Clickdummy: Liste der Releases, Seite eines Releases mit Feldern, Status und Fortschritt, Umfang aus Epics, Features und Tickets wählen, „Neues Release …“; jede Änderung erst nach dem Diff.

Plan: [Releases](../spec.md), D3, D4, D6, D8, D10, D11, D12, D13; Festlegungen 1, 2, 5, 6, 7. Rezept `docs/howto/ansicht-im-hauptbereich.md`, `docs/howto/dialog.md`.

**Type:** task

**Blocked by:** 01, 03

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Die Ansicht ist im Feature Backlog erreichbar wie im Clickdummy aus 01, ohne neuen Ribbon-Bereich (D6).
  - Prüfung: standard · Komponententest öffnet die Ansicht aus dem Feature Backlog · manual
- [ ] Die Liste zeigt jedes Release mit Version, Name, Status als Wort, geplantem oder tatsächlichem Datum und Fortschritt als Wort („12 von 30 Tickets erledigt“), nach SemVer geordnet; ein ungültiges Release erscheint mit seinem Grund und lässt sich nicht bearbeiten (D4, D11).
  - Prüfung: standard · Komponententests für gültige, teilweise ungültige und ungültige Releases · manual
- [ ] Die Seite eines offenen Releases bearbeitet Name, Daten, Status (geplant, in Arbeit, abgesagt; „veröffentlicht“ nur über 05) und Umfang; die Version bleibt fest (Festlegung 5). Ein abgesagtes Release lässt sich wieder auf geplant setzen (D13).
  - Prüfung: standard · Komponententest ändert jedes Feld und sieht den Diff · manual
- [ ] Umfang wählen bietet Epics, Features und Tickets des Ordners; die Seite zeigt die aufgelösten Tickets mit Status als Wort, „nicht gefunden“ für Einträge ohne Ziel und „in 2 Releases“ für Tickets in mehreren offenen Releases, ohne zu blockieren (D3, D10).
  - Prüfung: standard · Komponententest mit Überschneidung und fehlendem Ziel · manual
- [ ] „Neues Release …“ fragt Version und Name, lehnt eine ungültige oder vorhandene Version mit Grund ab und legt die Datei erst nach dem Diff an.
  - Prüfung: standard · Komponententest für gültige, ungültige und doppelte Version · manual
- [ ] Ohne Klick im Diff geht kein Schreiben hinaus; meldet der Hauptprozess `changed`, bleibt der Entwurf erhalten und der neue Stand wird gezeigt (D8).
  - Prüfung: standard · Komponententest mit Fake, der `changed` liefert · manual
- [ ] Ein veröffentlichtes Release zeigt `shipped` und lässt sich in der Oberfläche nicht wieder öffnen (D9, Festlegung 7).
  - Prüfung: standard · Komponententest: keine Bearbeitung und kein Status-Wechsel an einem veröffentlichten Release · manual
- [ ] Texte nur aus dem Katalog `src/shared/i18n/de/` und `src/shared/i18n/en/`, keine Erklärtexte; Status immer auch als Wort.
  - Prüfung: standard · Katalogtests bestehen, beide Sprachen ohne Lücke · manual
- [ ] Eine E2E-Journey im Job „Backlog steuern“ nach `docs/e2e-teststrategie.md` und `docs/howto/e2e-journey.md` legt ein Release an, wählt ein Feature als Umfang und sieht den Fortschritt als Wort.
  - Prüfung: standard · Journey läuft mit `--affected` grün · manual
- [ ] Aussehen und schmale Breiten sind in der echten App geprüft (`docs/howto/live-pruefung.md`).
  - Prüfung: review · Screenshots von Liste und Seite unter `## Comments` · manual
- [ ] `npm run check:fast`, `npm run quality:change` und die CI des Pull Requests sind grün.
  - Prüfung: standard · grüner CI-Lauf des Commits unter `## Comments` · manual

## Comments

- 2026-12-20, angelegt aus dem Grilling (Spec D1 bis D11).

- 2026-12-20 · Übergabe an den Autopilot.
