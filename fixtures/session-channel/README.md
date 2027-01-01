# Beispiele zum Format des Kanals

Jedes Programm, das einen Kanal liest, kann sich daran prüfen. Der Vertrag steht in [format.md](../../.claude/skills/session-channel/references/format.md).

- `nachrichten.json`: je Fall `id` (Dateiname ohne `.md`), `datei` (Inhalt) und `erwartet`. `null` heißt: keine Nachricht. `"ohneZeit"` heißt: zählt, fehlt aber im Verlauf.
- `pause.json`: Inhalt von `pause.json` und was er bedeutet. `null` heißt: keine Pause.

Die Rollen darin sind `leitung`, `codex-1` und `codex-2`. Steuerzeichen stehen als `\u…`, damit man sie sieht.
