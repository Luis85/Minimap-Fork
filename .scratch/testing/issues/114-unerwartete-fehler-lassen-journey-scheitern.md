# 114: Unerwartete Fehler des Hauptprozesses lassen die Journey scheitern

**What to build:** Ein Fehler im Protokoll des Hauptprozesses (und ein Konsolenfehler im Renderer) während einer Journey lässt sie scheitern, außer die Journey erwartet ihn ausdrücklich.

**Type:** task

**Status:** ready-for-agent

Aus dem [Review der Testsuite](../../../docs/review/testsuite-review-2026-12-18.md), Befund 5. Das Protokoll des Flake-Laufs 50009872152 (Linux) enthält 419 Zeilen `[main:error]` bei grünen Fällen, etwa „Session anhängen … Keine kurze ID für 00000000-0000-4000-8000-000000000009“, dazu `404` im Renderer.

## Abnahmekriterien

- [ ] Gezählt und unter `## Comments` aufgeteilt: welche Fehler heute in einem grünen Lauf auftreten, welche Journeys sie auslösen, welche gewollt sind.
  - Prüfung: review · Liste aus einem ganzen Lauf · manual
- [ ] Ungewollte Fehler sind behoben oder haben ein Ticket.
  - Prüfung: standard · manual
- [ ] Das Gerüst sammelt die Fehler je Fall; eine Journey erwartet einen Fehler mit einer Hilfe (etwa `expectMainError(operation, muster)`), sonst scheitert sie mit der Meldung.
  - Prüfung: standard · ein Fall mit ungewolltem Fehler wird rot, einer mit erwartetem bleibt grün · manual
- [ ] `docs/e2e-teststrategie.md` („Laufzeit und Stabilität“) und das Rezept `docs/howto/e2e-journey.md` nennen die Regel.
  - Prüfung: review · manual

## Comments
