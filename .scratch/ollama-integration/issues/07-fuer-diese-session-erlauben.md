---
stage: build
---
# 07: „Für diese Session erlauben“ im gemeinsamen Freigabeweg

**What to build:** Im gemeinsamen Freigabeweg eine Entscheidung „Für diese Session erlauben“ je Werkzeug ergänzen, für alle Anbieter.

**Type:** task

**Status:** ready-for-agent

[Spec](../spec.md) · [ADR 0029](../../../docs/adr/0029-ollama-als-eigener-anbieter.md)

## Abnahmekriterien

- [ ] `NativeAnswer` und die Ereignisse kennen die neue Entscheidung; der Hauptprozess prüft sie wie die übrigen.
- [ ] Die Erlaubnis gilt je Werkzeug bis zum Schließen der Session, wird nie gespeichert und steht in der Session als Wort (G15).
- [ ] Codex und Claude bilden die Option ab oder melden sie mit geschlossenem Grund als nicht unterstützt; `NativeDecision.vue` zeigt sie nur, wo sie unterstützt ist.
- [ ] Deutsche und englische Texte im Katalog; Unit- und Komponententests.

## Comments
- 2026-12-19: Gebaut in Welle 1 (Commits df2d361b0, 690857000, 871bc3d5c), Prüfung am Ende. Die Erlaubnis hält der Hauptprozess je Session, deshalb gilt sie für jeden Anbieter ohne Protokolländerung; nur für Dateiänderungen, nie für Befehle. Zeile unter dem Eingabefeld: `NativeSessionWords.vue`, Ticket 08 ergänzt sie.
