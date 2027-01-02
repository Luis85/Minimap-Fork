# 473: Ein Journal bekommt ein eigenes Schema

**What to build:** Der Nutzer legt fest, welche Arten von Einträgen ein Journal hat und welche Felder sie tragen, ausgehend von einer Vorlage. Dazu kommt die Vorlage „Koordination“.

**Type:** task

**Blocked by:** 471

**Status:** needs-triage

Meldung: FB-170 · Verwandt: 471 (Journal führen), 472 (Journale ansehen)

Plan: [Nahtlos weiterarbeiten](../specs/nahtlos.md)

## Anlass

Der Nutzer am 30.12.2026: „Der user konfiguriert pfad (default .minimap/journals) und Entitäten Schema (schlage defaults vor).“

**Nutzen:** Jedes Journal passt zu seiner Aufgabe, nicht nur zu Logbuch oder Feedback.

Aus 471 herausgelöst, damit dessen erste Fassung klein bleibt (Projektleitung). Feldarten und die Vorlage „Koordination“ stehen dort unter „Vorschlag“.

## Abnahmekriterien

- [ ] Der Nutzer legt Arten und Felder an, ändert, ordnet und entfernt sie, am Rechner und am Handy, vor und nach dem Anlegen des Journals.
  - Prüfung: standard · Komponententest · Nutzer
- [ ] Ändert der Nutzer das Schema, bleiben alle Einträge lesbar. Was nicht mehr passt, ist gekennzeichnet und wird nie still verändert.
  - Prüfung: critical · Unit-Test · manual
- [ ] Vor dem Entfernen eines Felds oder einer Art steht da, wie viele Einträge es betrifft.
  - Prüfung: standard · Komponententest · manual
- [ ] Der Agent kann eine Änderung am Schema vorschlagen; sie gilt erst nach der Zustimmung des Nutzers.
  - Prüfung: critical · Integrationstest · manual
- [ ] Ein eigenes Schema lässt sich als Vorlage für weitere Journale des Projekts verwenden.
  - Prüfung: standard · Komponententest · manual
- [ ] Der Nutzer kann eine Art als „Frage“ kennzeichnen und festlegen, welches Feld den Empfänger und welcher Stand „offen“ bedeutet. Ohne diese Angabe zählt nichts zur Zahl an der Inbox (474).
  - Prüfung: standard · Unit- und Komponententest · manual
- [ ] Ansicht (472) und Werkzeuge (471) richten sich ohne Sonderfälle nach dem Schema.
  - Prüfung: review · Test mit einem frei erfundenen Schema · manual

## Comments

- 30.12.2026, Feedback: Angelegt.
