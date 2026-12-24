# 15: Ein Ordnergang für Board und Überblick, ohne den Katalog der Texte

**What to build:** Die Lesehelfer des Boards ziehen aus `write-plan.ts` in ein Modul ohne Import des Katalogs; eine reine Funktion bestimmt aus Auflistungen Bereiche und Ticketdateien.

**Type:** task

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 12 · Entscheidungen 68, 141

**Anforderungen:** A13

[Erhebung](../../architecture/research/einordnung/g-projekt-kit.md), Folgeticket F4.

## Abnahmekriterien

- [ ] Ein Bündel, das nur diese Helfer nimmt, enthält kein Modul aus `src/shared/i18n/`.
  - Prüfung: standard · Test über die Modulliste des Bündels · manual
- [ ] `src/main/workflow/read.ts` und `scripts/ueberblick/lesen.ts` nutzen dieselbe Regel; ein Ordner mit `issues/`, aber ohne `spec.md`, zählt in beiden als Bereich.
  - Prüfung: standard · Test mit einem solchen Ordner unter `fixtures/` · manual
- [ ] `npm run ueberblick` nennt für dieses Repository dieselben Bereiche wie das Board.
  - Prüfung: review · Vergleich im Kommentar des Tickets · manual

## Comments
