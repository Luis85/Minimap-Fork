---
stage: build
---

# 49: M15 · Arbeitsstände projektbezogen speichern

**What to build:** Den privaten Bestand unabhängig von Quellchat und Git-Historie anlegen und wieder öffnen.

**Type:** task

**Blocked by:** 47, 48

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Zwei gleich benannte Stände in verschiedenen Projekten und zwei Stände im selben Projekt erhalten stabile, getrennte Identitäten.
- [ ] Zusammengehörige Worktrees teilen den Bestand. Unabhängige Klone bleiben getrennt. Bei unklarem Umzug wird nichts automatisch verbunden.
- [ ] Ohne Netzwerk, Teamkonto oder eigenes Repository anlegen und ändern. Nach Neustart und Schließen der Quellsession bleiben Inhalt und erste Revision lesbar.
- [ ] Ungültige Daten kontrolliert behandeln, unbekannte neuere Formate unverändert lassen. Keine Arbeitsstandsdatei im Projekt erzeugen.

## Comments

Welle 1 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D01, D02, D05, D24, D30, D31](../specs/m15-entscheidungen.md) · Dachkriterien 39.14, 39.37

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

Welle 0 · [Speicherprobe](../research/m15/47-speicher.md) und [Projektprobe](../research/m15/48-projekt.md) verlangen einen eigenen Bestand mit stabilen IDs, separater Zuordnung der Arbeitskopien und isolierter Rücksicherung. Eine frühere Datei darf keine aktuellen Löschungen aufheben.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

17.12.2026 · Gebaut in Welle 1 (1c9dec738, c4b7f8b68, c2ecf0afb), Prüfung am Ende. Offen: manuelle Wiederverknüpfung bei unklarer Bindung (`relink`) baut 57. Der Worker-Thread und mehrere Fenster sind nur über E2E oder ein Paket belegbar.
