# 79: Board lesen: Belege, Rückgaben, Prüfablauf und Auftrag eines Tickets

**What to build:** Ein Aufrufer liest zu einem Ticket Belege, Rückgaben, Prüfablauf, Prüfnotizen, Auftrag und den Stand der unabhängigen Prüfung ohne Fenster.

**Type:** task

**Blocked by:** agenten-zugriff/54, 71

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 4 · Entscheidungen 67, 76, 146, 107

**Anforderungen:** A2, A4, A5

Einträge (10): `workflow.pointEvidence`, `workflow.pointAsset`, `workflow.extraChoices`, `workflow.returnHistory`, `workflow.recheckFiles`, `workflow.independentReview`, `workflow.runbook`, `workflow.reviewNotes`, `workflow.reviewDesign`, `workflow.assignment`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-board-workflows.md), Gruppe B2. Präfix der Operationen: `board.*` (E146).

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · tests/unit/main/app/board-parity.test.ts, serve-core.board-review.test.ts und tests/unit/main/ipc/routes/review-look-ups.test.ts · 07cc60ae
- [ ] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · tests/unit/main/app/serve-core.board-review.test.ts: zwei Ordner, kein Fenster · 07cc60ae
- [x] Ein Aufrufer unter der Stufe der Tabelle wird mit einem geschlossenen Grund abgewiesen; keine Antwort enthält ein Geheimnis (Schlüssel, Token).
  - Prüfung: standard · Test je Art von Aufrufer und Stufe · manual
  - Beleg: test · tests/unit/main/app/board-parity.test.ts (je Stufe) und data-folder/entries.platform.test.ts (Agent und CLI) · 07cc60ae
- [x] `workflow.pointAsset` antwortet mit den Bytes des Belegs und seinem Medientyp.
  - Prüfung: standard · Test: gleiche Bytes wie die Datei des Belegs · manual
  - Beleg: test · tests/unit/main/app/serve-core.board-review.test.ts: gleiche Bytes wie die Datei, Bild und Protokoll · 07cc60ae

## Comments

- 2026-12-26, beim Bau, die Einordnung je Eintrag am Dienst geprüft: Wirkung und Stufe stimmen für alle zehn. Kennungen und Abweichungen stehen im Nachtrag „Umzug der Gruppe B2“ der [Tabelle](../../architecture/research/einordnung/a-board-workflows.md).
- 2026-12-26, beim Bau, Festlegungen:
  - **`board.return-history` und `board.recheck-files` können im Profil schreiben:** Sie schließen eine Rückgabe ab, die nach einem Absturz liegengeblieben ist, wie bisher am Fenster. Am Ticket ändern sie nichts.
  - **Liegt das Ticket in Minimaps Datenordner**, liest es nur der Besitzer, jeder andere bekommt `outside-scope`. Aus dem Code einer Rückgabe fehlen für ihn die Dateien, die dort liegen.
- 2026-12-26, beim Bau, Grenzen:
  - Prüfnotizen zu einzelnen Zeilen werden nicht je Datei gefiltert: Wer das Ticket lesen darf, sieht alle.
  - `board.recheck-files` ist ohne Fenster nur mit fehlendem Worktree geprüft (`files: null`), mit geänderten Dateien nur über die Attrappe im Test von Fenster und CLI.
- 2026-12-26, **Frage an den Nutzer:** `board.point-asset` antwortet mit den Bytes in base64 im Wert. Ab etwa 3 MB passt das nicht in eine Antwort, dann kommt `reply-too-large`. **Empfehlung:** vorerst so lassen und später ein eigenes Merkmal für Dateien bauen, wie `image` für Bilder.
- 2026-12-26: Das Kriterium „Vor dem Bau …“ bleibt offen. Geprüft ist jeder Eintrag, aber während des Baus, nicht davor. E2E lief für 79 noch nicht.
- 2026-12-26, **Entscheidung des Nutzers** zur Frage oben: Die Bytes bleiben vorerst als base64 im Wert. Ein eigener Weg für große Dateien folgt später ([agenten-zugriff/72](../../agenten-zugriff/issues/72-grosse-dateien-als-antwort-einer-operation.md), E311).
- 2026-12-26, unabhängige Prüfung, vier Befunde behoben:
  - **Rückgabe ging verloren:** Fragte jemand ohne Fenster, bevor die Worktrees gelesen waren, verfiel eine nach einem Absturz liegengebliebene Rückgabe. Jetzt wartet jede Frage den ersten Blick ab. Sind die Worktrees unbekannt, kommt `unavailable`, und die Rückgabe bleibt stehen.
  - **Datenordner:** Aus dem Code einer Rückgabe fehlen für andere als den Besitzer jetzt auch Dateien, deren Ort im Hauptordner oder deren alter Name dort liegt, dazu die angenommenen Dateien. Liegt der ganze Worktree dort, fehlen Code und Worktree.
  - **`board.independent-review` ohne Fenster:** Ein gültiger Bericht hieß immer `stale`. Zeigt kein Fenster die Umgebung, liest der Dienst das Ticket jetzt selbst vom Board.
  - Tests: `tests/unit/main/workflow/review-reading.test.ts`, `automatic-review.test.ts`, `wire-reviews.test.ts`.
- 2026-12-26, Prüfung der Leitung (`74d723a5`): Der schwere Befund (falsche Fassung, verlorene Rückgabe) war mit `8b1435e7` schon behoben. Die genannten Testlücken sind geschlossen: Filter des Datenordners in `extra-choices` und gemeinsame Warteschlange der Rückgaben (`review-reading.test.ts`), unabhängige Prüfung nur mit Fenster (`wire-reviews.test.ts`, E312).
