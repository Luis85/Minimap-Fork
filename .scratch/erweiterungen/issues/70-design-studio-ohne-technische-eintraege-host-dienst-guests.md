# 70: design-studio ohne technische Einträge, Host-Dienst `guests`

**What to build:** `design-studio` bezieht Dateien, Wächter, Fenster, Protokoll, Plattform und Dialoge über Host-Dienste. Für die Gast-Ansichten kommt der Dienst `guests` dazu, den nur Kern-Erweiterungen bekommen.

**Type:** task

**Blocked by:** 65, 66, 67

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 138, 163

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (9 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `design-studio`: `appFiles`, `files`, `watcher`, `registry`, `log`, `platform`, `scopes`, `system`, `guests`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md).

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] `guests` meldet Quellen und Ablage bei den Gästen an und steuert den Prüftab. Der Dienst reicht genau die zehn Methoden aus Abschnitt 3 der Einordnung (`register`, `isChat` und acht des Prüftabs), nicht das ganze `GuestTabs`.
  - Prüfung: standard · Typtest; Test mit dem Fake der Gäste · manual
- [ ] Die Wächter des Studios laufen über `files.watch` und enden mit dem Bereich des Fensters.
  - Prüfung: standard · Test: Fenster schließen, kein Wächter bleibt · manual
- [ ] Die Datei aus dem Dateidialog (Import eines Designsystems) liest `files` an beiden Stellen (`studio-design-systems.ts:135,214`) über die Wurzel `chosen`, die der Dialog liefert; der Bereich des Fensters merkt sich die Wurzel statt des Pfads. Ein Lesen mit freiem Pfad (`readTextAt`) gibt es nicht mehr.
  - Prüfung: critical · Test mit gewählter Datei, mit freiem Pfad und nach dem Schließen des Fensters · manual
- [ ] Die 9 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `design-studio`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
