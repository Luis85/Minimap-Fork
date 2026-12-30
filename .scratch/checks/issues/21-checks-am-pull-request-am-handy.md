# 21: Checks am Pull Request am Handy anlegen

**What to build:** Am Handy legt der Mensch am gewählten Pull Request einen Check an, ändert und löscht ihn. Er sieht, welche Checks vom Projekt kommen.

Plan: [Lokale Checks](../spec.md), E11, E12 und E14

**Type:** task

**Blocked by:** 18, 19, 20

**Status:** ready-for-agent

## Hinweise

- Zuerst Bilder zeigen, wie bei 14 und 16.
- Die YAML-Datei bearbeitet am Handy nur der Agent. Der Mensch füllt ein kurzes Formular aus: Art, Titel, Befehl oder Text, Kategorie, Labels, Pflicht.
- Braucht am Handy das Recht „Freigaben und Terminaleingaben“.

## Abnahmekriterien

- [ ] Projekt-Checks und eigene Checks stehen getrennt; Projekt-Checks haben keine Knöpfe zum Ändern.
  - Prüfung: critical · E2E in der gebauten App · manual
- [ ] Anlegen, ändern und löschen geht am offenen Pull Request ohne Rechner.
  - Prüfung: critical · E2E in der gebauten App · manual
- [ ] Nach Kategorie und Label lässt sich filtern.
  - Prüfung: standard · Unit-Test · manual

## Comments

- 2026-12-30 · Aus dem Wunsch des Nutzers geschnitten (Wortlaut in der Spec, E11 bis E15). V9 bis V12 am selben Tag angenommen.
- 2026-12-30 · Clickdummy (`../prototype/am-pull-request/index.html`) vom Nutzer angenommen, ebenso: „Speichern“ legt einen Commit im Branch an und pusht ihn.
