# 14: Session-Liste und Ausfälle unabhängig abgleichen

**What to build:** Das lokale Register zuerst zeigen und je Anbieter inkrementell und fensterübergreifend aktualisieren.

**Type:** task

**Blocked by:** 11, 12, 13

**Status:** ready-for-agent

[Grundlage](../specs/speicherung.md) · [Lieferplan](../specs/lieferplan.md) · Grundlage

## Abnahmekriterien

- [ ] Mit Fake-Uhr sind passive Fenster, Fokus, Backoff, Deaktivierung und geteilte Abfragen geprüft. Ein Ausfall löscht keine Verweise.
- [ ] Zuvor aktive Einträge bleiben bis zum Nachweis ungeklärt. Fehlende, nicht erreichbare und gelöscht bestätigte Einträge sind unterscheidbar.

## Comments
