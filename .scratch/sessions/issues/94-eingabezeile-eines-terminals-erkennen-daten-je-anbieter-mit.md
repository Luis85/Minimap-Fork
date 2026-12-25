# 94: Eingabezeile eines Terminals erkennen: Daten je Anbieter, mit Codex und Gemini

**What to build:** Minimap erkennt die leere Eingabezeile und einen eingefügten Auftrag für jeden Anbieter aus Daten, nicht nur für Claude Code.

**Type:** task

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 92, 194, 205

**Anforderungen:** A8, A24

Heute kennt der Kern nur die Eingabe von Claude Code (`src/shared/rename/prompt-screen.ts`); die zweite Prüfung von Schritt 11 nennt das als offenen Punkt ([Bericht](../../architecture/research/einordnung/l-zweite-pruefung-http-remote-control.md), P2-6). Die Aufnahmen brauchen die CLIs von Codex und Gemini auf dem Rechner; fehlt eine, bleibt ihr Anbieter beim geschlossenen Grund, und das Ticket sagt das unter `## Comments`.

## Abnahmekriterien

- [ ] Die Erkennung (`src/shared/rename/prompt-screen.ts`) liest ihre Muster aus Daten je Anbieter; für Claude Code ändert sich nichts. Zu den Daten je Anbieter gehören die Anfänge, mit denen der Anbieter eine Eingabe als Befehl liest und die ein automatischer Auftrag deshalb nicht haben darf (für Claude Code `!`, `/` und `#`, heute fest in `src/main/remote-control/terminal.ts`; agenten-zugriff/60, Kriterium 3).
  - Prüfung: standard · Die bestehenden Tests laufen unverändert; Test: Die Anfänge für Claude Code kommen aus den Daten · manual
- [ ] Für Codex und Gemini gibt es Muster, belegt durch aufgenommene Bildschirme unter `fixtures/`: leere Eingabe, Eingabe mit Text, laufender Zug.
  - Prüfung: review · Test je Aufnahme und Anbieter · manual
- [ ] Jeder Weg, der einen Auftrag in ein Terminal tippt, nutzt die Muster des Anbieters der Session. Für einen Anbieter ohne Muster antwortet er mit einem geschlossenen Grund und tippt nichts.
  - Prüfung: critical · Test je Anbieter: mit Muster getippt, ohne Muster Grund und kein Schreiben ins PTY · manual
- [ ] Ein neuer Anbieter braucht einen Eintrag in den Daten und seine Aufnahmen, keinen Code; ein Rezept unter `docs/howto/` nennt die Schritte.
  - Prüfung: standard · Rezept; Test: Ein Anbieter nur aus Daten wird erkannt · manual

## Comments

- 2026-12-25, Bau (Agent), Stand der Aufnahmen: Weder `fixtures/` noch `.scratch/` enthalten einen Bildschirm der interaktiven CLI von Codex oder Gemini (nur Aufrufe, Protokolle des App Servers und Bilder der Oberfläche von Minimap), und auf dem Rechner des Baus fehlen beide CLIs. Codex und Gemini bleiben darum beim geschlossenen Grund; Kriterium 2 ist offen. Aufnehmen: `scripts/fixtures/record-prompt-screen.mjs` nach `docs/howto/eingabe-eines-anbieters.md`.
- Die Daten stehen in `src/shared/rename/prompt-patterns.ts`, gelesen über `promptReaderOf` in `prompt-screen.ts`. Der Grund je Weg: Workflow `fail` (bisher: Nachfrage, Warten, dann `unknown`), Studio `unsupported-session`, Remote Control `unsuited`. Tasten und Text vom Handy gehen für jeden Anbieter weiter.
- Codex läuft im Terminal als Shell ohne Session; auch mit Muster erreicht es dort keiner dieser Wege. Unverändert Claude Code: `/rename` und die Prüfung in `session-input.ts`, ob ein Entwurf des Nutzers noch steht (sie tippt nichts).
- Offen, Frage an den Nutzer: Workflows sperren für Claude Code weiter nur `!` und `/` am Anfang (`src/shared/prompts/guards.ts`), nicht `#`. Mit der Liste aus den Daten würde ein Auftrag abgewiesen, der mit einer Markdown-Überschrift beginnt und heute durchgeht.
