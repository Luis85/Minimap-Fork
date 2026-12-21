---
stage: verify
---

# 152: Herkunft und direkte Aliase kapseln

**What to build:** started-from und direct-aliases mit getrennten Verträgen an Sessionübersicht und Startpfad anbinden.

**Type:** task

**Blocked by:** 147

**Status:** ready-for-agent

[Plan und gemeinsame Abnahme](../specs/persistenz.md) · [Zugriffe und Sonderfälle](../specs/persistenz-inventar.md)

## Abnahmekriterien

- [x] Elternbeziehungen und Aliasauflösung bleiben nach Neustart stabil. Mehrdeutige Zuordnungen bleiben ungebunden.
- [x] Tests decken identische externe IDs in verschiedenen Konten und konkurrierende Bindungen ab.
- [x] Ein Fehler erzeugt weder eine zweite Schreibreservierung noch eine Kontobindung aus einem Ticketverweis.

## Comments

[Prüfmatrix](../specs/persistenz-pruefung.md) und [Ausgabe der gemeinsamen Prüfungen](165-abschluss.md#comments).

21.12.2026 · Die Tests zu direct-aliases, started-from, SQLite und Migration prüfen konkurrierende Bindungen, Kollisionen und Wiederöffnen. Die laufende Schreibreservierung bleibt auch nach einer abgelehnten Speicherung geschützt.
