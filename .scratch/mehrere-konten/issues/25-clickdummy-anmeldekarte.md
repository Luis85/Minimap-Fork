# 25: Clickdummy Anmeldekarte

**What to build:** Ein Clickdummy zeigt dieselbe Anmeldekarte für Claude und ChatGPT in Einstellungen, Startdialog, Chat und auf dem Handy.

**Type:** prototype

**Status:** ready-for-human — wartet auf die Sichtung

**Plan:** [Entwurf](../specs/konten.md) D31 bis D36 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

## Abnahmekriterien

- [ ] Claude durchläuft abgemeldet, wartet auf Browser, Code im Terminal, nicht abgeschlossen und angemeldet; jeder Zustand steht als Wort da.
  - Prüfung: review · Szenen im Clickdummy · studio
- [ ] ChatGPT steht mit zwei Karten da, Chat und Codex-Terminal, das Terminal mit Link und Code.
  - Prüfung: review · Szene `#codex-code` · studio
- [ ] Im Chat bleibt die Nachricht nach einer abgelaufenen Anmeldung stehen und geht erst auf Klick raus.
  - Prüfung: review · Ablauf ab `#chat-abgelaufen` · studio
- [ ] Bei 390 und 320 px ist nichts abgeschnitten, und jedes Ziel ist mindestens 44 px hoch.
  - Prüfung: standard · Szenen `#handy…` · studio
- [x] Der Nutzer hat D34 bis D36 bestätigt oder geändert.
  - Prüfung: critical · Entscheidung im Entwurf · manual
  - Beleg: manuell · Der Nutzer hat alle drei am 26. Dezember 2026 im Chat bestätigt

## Comments

2026-12-26: Erste Runde gebaut: [Clickdummy](../prototype/anmeldekarte/README.md). Alle zwölf Zustände und beide Randfälle geladen und fotografiert, sechs Klickwege durchlaufen, keine Fehler, keine Breite über dem Rand, Ziele am Handy ab 44 px. Browser, Terminal und Anmeldung sind nachgestellt.

2026-12-26: D34 bis D36 sind bestätigt. Offen ist die Sichtung des Clickdummys durch den Nutzer.
