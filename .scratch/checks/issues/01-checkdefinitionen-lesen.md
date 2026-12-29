# 01: Checkdefinitionen lesen

**What to build:** Minimap liest die YAML-Dateien unter `.minimap/checks/`, prüft sie und nennt Fehler mit Datei und Feld.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Status:** ready-for-agent

## Hinweise

- Nur Lesen und Prüfen, nichts wird ausgeführt. Format und Felder stehen in der [Spec](../spec.md#so-sieht-eine-definition-aus).
- Die Bibliothek `yaml` ist vorhanden. Der Wächter der Umgebung sieht `.minimap/` nicht; gelesen wird darum bei Bedarf.

## Abnahmekriterien

- [ ] Ein Check mit `run` und eine Gruppe mit `checks` werden gelesen, mit den Vorgaben aus der Spec.
  - Prüfung: standard · Unit-Test · manual
- [ ] Beides oder keines von `run` und `checks`, unbekannte Felder und Ereignisse, ein fehlendes Skript und ein Pfad außerhalb des Projekts sind je ein eigener Fehler mit Datei und Feld.
  - Prüfung: standard · Unit-Test · manual
- [ ] Ein unbekannter Check in einer Gruppe und ein Kreis werden gemeldet; die übrigen Definitionen bleiben nutzbar.
  - Prüfung: standard · Unit-Test · manual

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
