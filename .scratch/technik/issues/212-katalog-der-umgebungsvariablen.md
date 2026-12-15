# 212: Katalog der Umgebungsvariablen

**What to build:** Ein Katalog aller `MINIMAP_*`-Variablen als Valibot-Schema, einmal am Start am Rand gelesen und als Teil weitergereicht; ein Lint verbietet `process.env` außerhalb davon und der Adapter, die es für Kindprozesse brauchen.

**Type:** task

**Status:** ready-for-agent

Plan: [12-Factor](../specs/twelve-factor.md), [docs/twelve-factor.md](../../../docs/twelve-factor.md).

## Abnahmekriterien

- [ ] Jede heutige Variable steht im Katalog mit Zweck, Vorgabe und Art (Entwicklung, Test, Diagnose); Liste in `docs/twelve-factor.md` oder daneben.
- [ ] Ungültig fällt auf die Vorgabe mit einer Zeile im Protokoll; unbekanntes `MINIMAP_*` gibt eine Warnung; Werte mit Geheimnissen stehen nie im Protokoll (Test).
- [ ] Keine Einstellung für Nutzer über Umgebungsvariablen.
- [ ] Lint mit Test unter `tests/lint/`; `PATH` und die Umgebung der Kindprozesse bleiben in ihren Adaptern.

## Comments
