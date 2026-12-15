# 06: Persönliche und projektbezogene Whiteboards speichern

**What to build:** Die Bibliothek je nach Auswahl aus dem Minimap-Profil oder der aktiven Projektumgebung laden und Inhalte im gewählten Bereich speichern. Die persönlichen Prioritäten liegen im Profil.

**Type:** task

**Blocked by:** 01

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ein zweites Profil erhält über Git Projektboards, Gruppenbaum, Zuordnungen und Projektvorlagen ohne persönliche Priorisierungen.
- [ ] Persönliche Boards bleiben bei einem Projektwechsel lokal verfügbar. Ihre Inhalte und Metadaten landen nicht in Projektdateien.
- [ ] Projektboards liegen in der jeweiligen Umgebung unter `.minimap/whiteboards/`. Bestehende Canvas-Dateien der Umgebung bleiben an ihrem Ort.
- [ ] Gleichnamige Boards bleiben unabhängig. Suche, Gruppen, Archiv und Priorisierung berücksichtigen den ausgewählten Bereich.
- [ ] Ein Bereichswechsel schützt offene Änderungen. Fehlende Schreibrechte führen zu einer verständlichen Meldung ohne Wechsel des Speicherziels.
- [ ] Für beide Speicherorte sind Lesen, Schreiben, erneutes Öffnen und der Wechsel zwischen zwei Projekten geprüft.

## Comments

[Clickdummy](../prototype/bibliothek/clickdummy.html#personal) · Projektvorlagen werden geteilt. Reihenfolge und Anheftungen bleiben lokal.
