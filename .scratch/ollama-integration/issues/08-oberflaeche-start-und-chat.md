# 08: Oberfläche: Startdialog, Zustände und Chat

**What to build:** Die am Clickdummy abgenommene Oberfläche umsetzen: Ollama im Startdialog mit Modell, „Nur Chat“, Denken und Zuständen als Wort, im Chat Kontextfüllung, Tokens und Werkzeugfreigaben.

**Type:** task

**Blocked by:** 03, 06, 07

**Status:** ready-for-agent

[Spec](../spec.md) · [ADR 0029](../../../docs/adr/0029-ollama-als-eigener-anbieter.md)

## Abnahmekriterien

- [ ] Startdialog nach dem Clickdummy; die gemeinsame Auswahl kommt ohne eigene Verzweigung aus.
- [ ] Zustände „nicht installiert“, „läuft nicht“, „Keine Modelle“, „Kein Modell mit Werkzeugen“ mit kopierbarem `ollama pull` (G19), jeweils als Wort.
- [ ] Im Chat Kontextfüllung, Tokens und „lokal“ statt Kosten (G21), „Nur Chat“ und erteilte Erlaubnisse als Wort.
- [ ] Live-Prüfung mit `npm run live` und E2E-Journey gegen den Fake.

## Comments
