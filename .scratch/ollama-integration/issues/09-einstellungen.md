# 09: Einstellungen für Ollama

**What to build:** Unter Einstellungen → Anbieter einen Eintrag für Ollama mit Zustand, Version, Port, Standardmodell und Kontextgröße je Modell.

**Type:** task

**Blocked by:** 04

**Status:** ready-for-agent

[Spec](../spec.md) · [ADR 0029](../../../docs/adr/0029-ollama-als-eigener-anbieter.md)

## Abnahmekriterien

- [ ] Zustand als Wort mit Version; Port und Kontextgröße je Modell nur „Für alle Ordner“, das Standardmodell auch „Für diesen Ordner“ (G23).
- [ ] Gespeichert nach dem Rezept `docs/howto/gespeicherte-einstellung.md`, ungültige Werte fallen auf Vorgaben zurück.
- [ ] Deutsche und englische Texte; Komponententests.

## Comments
