# 72: interactions ohne technische Einträge; die neun Ports sind unter `ports` angemeldet

**What to build:** `interactions` bezieht Plattform, App-Dateien, Protokoll, Fenster, Einstellungen, Dateien und den Speicherdialog über Host-Dienste. Seine neun eigenen Ports bleiben eigene Ports und werden unter `ports` angemeldet.

**Type:** task

**Blocked by:** 65, 66

**Status:** needs-info — wartet auf die zweite Prüfung des Entwurfs

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 10 · Entscheidungen 86, 137, 140

**Anforderungen:** A10

Einträge, die dieses Ticket entfernt (8 von 122 in `tests/lint/core-glieder-erlaubt.ts`): `interactions`: `platform`, `appFiles`, `log`, `registry`, `scopes`, `settings`, `files`, `system`. Ziel je Eintrag: [Tabelle der Einordnung](../../architecture/research/einordnung/e-host-dienste.md). Die neun Ports stehen seit 63 in der Liste und fallen mit ihr in 93. Für `networkTransport` gibt es nach der Erhebung heute keinen Adapter.

**Wartet auf die zweite Prüfung des Entwurfs:** erster [Bericht](../../architecture/research/einordnung/k-pruefung-host-dienste.md), Befunde 1 bis 14. Die Kriterien folgen dem überarbeiteten Entwurf; gebaut wird erst nach der zweiten Prüfung.

## Abnahmekriterien

- [ ] `interactionsDefault` und `interactionsSkill` liest die Erweiterung über `settings` mit `watch`; ein Wechsel der Vorgabe wirkt sofort wie heute.
  - Prüfung: standard · Test: Vorgabe ändern, Wirkung ohne Neustart · manual
- [ ] Die neun Ports aus `InteractionPorts` sind unter `ports` angemeldet, und der Haupt-Teil bekommt nur diese; ein Port ohne Adapter ist entfernt.
  - Prüfung: standard · Typecheck; Regeltest der Erlaubnisliste nennt die neun unter `ports` · manual
- [ ] Die 8 Einträge aus dem Hinweis stehen nicht mehr in `tests/lint/core-glieder-erlaubt.ts`; kein neuer kommt dazu.
  - Prüfung: standard · Regeltest `tests/lint/core-glieder.test.ts` läuft mit der kürzeren Liste · manual
- [ ] Die Probe „Entfernen“ läuft für `interactions`.
  - Prüfung: standard · `npm run probe:remove -- <id>` je Erweiterung · manual
- [ ] Das Verhalten im Fenster ist unverändert.
  - Prüfung: standard · `node tests/e2e/run.mjs --affected` · manual

## Comments
