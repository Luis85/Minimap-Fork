# 13: Diagnose-Export mit Vorschau

**What to build:** Wer ein Problem meldet, kann einen Diagnose-Export erzeugen, ihn vor dem Teilen ansehen und sich darauf verlassen, dass er keine Geheimnisse enthält.

**Type:** task

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ein Eintrag im Menü „Diagnose“ erzeugt ein Paket mit App-Version, System, Version von Claude Code und Protokollen; vor dem Speichern zeigt die App, was darin steht.
  - Prüfung: standard · Unit-Test für den Inhalt, Vorschau in der App ansehen
- [ ] Ein Test belegt, dass Token, Schlüssel und Inhalte von Prompts und Transkripten im Export fehlen.
  - Prüfung: critical · Unit-Test mit untergeschobenen Geheimnissen

## Comments

- 30.12.2026, aus [06](06-fehler-melden.md) abgetrennt, Entscheidung des Nutzers: nach 0.1.0. Beide Kriterien stammen unverändert von dort. Grundlage: Menü „Diagnose“ (`app-rahmen/53`), Absturzberichte (`reliability/11`).
