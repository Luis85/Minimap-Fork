---
stage: verify
---

# 162: Dynamische Inbox-Bestände abgrenzen

**What to build:** Rollen, Zugriff, Einrichtung und Importsicherung über isolierte Schlüssel pro Koordinator oder Import führen.

**Type:** task

**Blocked by:** 147

**Status:** ready-for-agent

[Plan und gemeinsame Abnahme](../specs/persistenz.md) · [Zugriffe und Sonderfälle](../specs/persistenz-inventar.md)

## Abnahmekriterien

- [x] Kein Fachmodul konstruiert dynamische Dateinamen. Tests mit zwei Koordinatoren belegen getrennte Rechte.
- [x] Fehlende, beschädigte und neuere Zustände erweitern keine Befugnis. Ein Import überschreibt keine vorhandene Sicherung.
- [x] Tests prüfen Abbruch und Wiederanlauf. Identität, Transport und Anhängejournal bleiben in ihren Spezialadaptern.

## Comments

[Prüfmatrix](../specs/persistenz-pruefung.md) und [Ausgabe der gemeinsamen Prüfungen](165-abschluss.md#comments).

21.12.2026 · Die Tests zu access, project-setup, exchange, Rollen und zwei stdio-Prozessen prüfen die dynamischen Speicher. Schlüsselübergabe und Zustelljournal bleiben getrennt.
