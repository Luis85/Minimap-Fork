---
stage: build
---

# 05: Prüfnotizen und Entwürfe lokal speichern

**What to build:** Ablage, Vertrag und Zustandsübergänge für Ticket-, Zeilen- und Kontextnotizen bereitstellen. Änderungen an einer Fassung bleiben erkennbar.

Plan: [Prüfen und Abnehmen](../../verified-delivery/spec.md), [Bereich](../spec.md), Q19, Q24, Q29, Q45, Q57. [Übergabe und Prüfwege](../../verified-delivery/specs/uebergabe.md).

**Type:** task

**Blocked by:** 04

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Entwürfe bleiben lokal je Ordner und Ticket. Gespeicherte Notizen haben eine stabile Identität für den gemeinsamen Chat (`verified-delivery/08`). Valibot prüft gespeicherte Daten.
- [ ] Ändert sich der Inhalt der Zeilen, steht die Notiz als „veraltet“ da (Wort), bleibt aber lesbar und sendbar.
- [ ] Unit-Tests für Ablage, Veralten (reine Funktion) und Komponente.
- [ ] Prüfnotizen unterscheiden „Offen“, „Übergeben“, „In Bearbeitung“, „Bereit zur Prüfung“ und „Erledigt“. Eine Korrekturmeldung des Agenten führt zu „Bereit zur Prüfung“. Nur der Mensch bestätigt die Erledigung einzeln oder gesammelt (Q45).
- [ ] Ein veralteter Zeilenbezug ändert den Bearbeitungsstand der Notiz nicht. Der ursprüngliche Bezug bleibt für die Wiederprüfung erhalten (Q43, Q45).
- [ ] Das Modell trennt Entwurf, gewöhnliche Notiz und Beanstandung. Es speichert eindeutige ID, ursprüngliche Fassung, optional Pfad, Zeilenbereich, Seite und Zeilentext oder den typisierten Kontextschlüssel. Gleiche Zeilennummern auf verschiedenen Seiten bleiben getrennt.
- [ ] Tests mit temporärem Profil prüfen Neustart, ungültige Daten, parallele Änderungen, Trennung zweier Umgebungen und Erhalt nicht übernommener Entwürfe. Speichern schreibt weder Ticket noch Zustellung.

## Comments

- 2026-12-15 · Übergabe an den Autopilot nach Nutzerfreigabe. Die Blocker gelten bis zum Abschluss im Hauptordner.
- 2026-12-15 · 8036fe33b · gebaut in Welle 5, Prüfung am Ende.
