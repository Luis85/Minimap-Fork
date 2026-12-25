# 04: Clickdummy für Übersicht, Editor und Notiz

**What to build:** Ein Clickdummy zeigt den Weg von der Notiz in der Session über die Übersicht bis zum verbesserten Skill, aus echten Komponenten der App.

**Type:** prototype

**Status:** ready-for-human

Plan: [Spezifikation](../spec.md) · [Nutzerweg](../research/nutzerweg/nutzerweg.md) · D2 bis D13

## Abnahmekriterien

- [x] Der Kreislauf Notiz, Übersicht, Editor, Speichern, Notiz erledigen lässt sich durchklicken.
  - Beleg: manuell · im Browser per Skript durchgeklickt, 14 Schritte ohne Fehler, 25.12.2026
- [x] Verweise, Freigaben, Abweichung, Workflow-Skill, Anlegen, Umbenennen und Löschen sind zu sehen.
  - Beleg: manuell · je Zustand Bilder bei 1280, 1030 und 700 px angesehen, 25.12.2026
- [x] Leere Übersicht, sehr lange Namen und rund 50 Skills sind als Randfälle dabei.
  - Beleg: manuell · Zustände `&leer`, `&lange-namen`, `&last` angesehen, 25.12.2026
- [x] Der Nutzer hat den Clickdummy angesehen und die Fragen aus dem Nutzerweg beantwortet.
  - Prüfung: critical · Antworten stehen als Entscheidungen in der Spezifikation · manual
  - Beleg: manuell · D14 bis D18 entschieden, zweite Runde vom Nutzer am 25.12.2026 abgenommen

## Comments

25.12.2026 · Erste Runde: [Anleitung und Hash-Links](../prototype/skills/README.md). Entschieden: eigener Ribbon-Bereich (D14), Vergleich vor und nach der letzten Änderung (D15, D16), abweichende Fassungen bis zur Entscheidung nur lesbar (D17), „Zu verbessern“ und „Zuletzt bearbeitet“ in der Seitenleiste (D18).

25.12.2026 · Zweite Runde: Ribbon und Seitenleiste ergänzt, der Link „‹ Skills“ über dem Namen entfällt (Entscheidung 17 in [seitenleiste.md](../../app-rahmen/specs/seitenleiste.md)).

25.12.2026 · Abgenommen: Die zweite Runde ist die Vorlage für die Umsetzung.
