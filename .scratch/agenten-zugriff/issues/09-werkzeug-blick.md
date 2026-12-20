# 09: Anwendungsfall 1: Blick als Bild (`view.capture`)

**What to build:** `view.capture` (MCP `view_capture`, CLI `minimap view capture --out <datei>|-`) nimmt das gemeinte Fenster auf, verkleinert und kodiert das Bild nach den Messungen aus 03 und gibt es mit Ansicht, Zeit und Maßen zurück, nur mit der Stufe „Sehen“.

**Type:** task

**Blocked by:** 03, 06, 08

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Port für die Aufnahme des Fensters (Adapter unter `src/main/adapters/electron/`, Fake unter `tests/fakes/`), mit Frist; Fehler sind `capture-failed`, nie eine Ausnahme.
  - Prüfung: standard · Konformitätstest für Fake und Adapter · manual
- [ ] Die CLI schreibt das Bild nur an den Ort aus `--out` (`-` heißt stdout, die Hülle dann auf stderr); ohne `--out` Grund `invalid-input`.
  - Prüfung: standard · Test beider Wege · manual
- [ ] Studio-Gäste nach Spike 03 (Q12): fehlen sie im Bild, nennt das Ergebnis `partial: ['studio']`.
  - Prüfung: standard · Test mit Fake-Aufnahme ohne Gast · manual
- [ ] Nicht sichtbares Fenster (minimiert, Tray) antwortet `window-hidden` ohne Aufnahme.
  - Prüfung: standard · Test · manual
- [ ] Längste Kante höchstens 1568 px, Format nach 03; Bild bleibt unter der Grenze aus 06.
  - Prüfung: standard · Test mit großem Fenster und HiDPI · manual
- [ ] Minimap speichert kein Bild; im Verlauf der Aufrufe steht nur „Blick aufgenommen“ mit Zeit und Client.
  - Prüfung: review · Kein Schreiben auf die Platte im Pfad der Aufnahme · manual
- [ ] Gemessen und festgehalten: Zeigen Claude Code und Codex das Bild aus der Antwort, und wie zählt Codex es gegen `output_token_limit`?
  - Prüfung: critical · Live mit beiden Clients, Bestätigung des Nutzers · manual

## Comments

- 2026-12-20 (Prüfung: Messung Codex 0.175.0, Orchestrator): 09.7 gemessen (`.scratch/agenten-zugriff/research/codex-messung/ergebnis.md`). Das Bild aus dem Ergebnis kommt beim Modell an und wird richtig beschrieben; 64×64 kostet etwa +225, 1568×980 etwa +2100 Eingabe-Tokens, nichts abgeschnitten. Claude Code nicht gemessen.
