---
stage: build
---

# 58: M15 · Schreibziel wählen und Grundkontext aktivieren

**What to build:** Im Chat zwischen Vorschlag, Auswahl, Bestätigung und Übermittlung unterscheiden.

**Type:** task

**Blocked by:** 75

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] D47 · Bei nativem Standard öffnet „+ Neue Session“ ohne Zwischendialog den bestehenden rechten Seitenbereich. Die Arbeitsstand-Detailseite bleibt sichtbar. Eingabefokus und „Teile deine Gedanken“ lösen keinen Anbieterauftrag aus. Terminal-Standard und erweiterte Optionen bleiben erhalten.
- [ ] Name und Fassung des erlaubten Grundkontexts erscheinen als prüfbarer und entfernbarer Anhang. „Mit Kontext senden“ bestätigt und übermittelt ihn einmalig mit dem ersten Auftrag. Abbruch, leere Eingabe, Widerruf, geänderte Auswahl und mehrdeutige Worktree-Zuordnung verhindern ungeprüften Versand.
- [ ] D48 · Der Reiter „Sessions“ zeigt nur zugehörige Chats und Entwürfe mit verständlichem Titel, Agent, Arbeitskopie und Rolle. Auswahl öffnet die richtige Session direkt rechts. Wechsel zur Hauptansicht, leere Liste, Rückkehr und Neustart prüfen. Keine doppelte Session, keine erneute Übermittlung und kein Verlust offener Entwürfe.

- [ ] Ticket vor Feature vor Branch oder Worktree vor letzter Verwendung vorschlagen. Gleichstand begründet zur Wahl stellen. Schnellstart ohne Zuordnung bleibt möglich.
- [ ] Vorschau enthält nur freigegebene Ziele, Prioritäten, Entscheidungen, Aufgaben und Kurzfortschritt. Auswahl, Abbruch und Aktivierung allein senden nichts.
- [ ] Erst der nächste ausdrücklich gesendete Auftrag übergibt die bestätigte Fassung. Geänderte Fassung oder Identität verlangt neue Bestätigung. Unklares Ergebnis löst keine Wiederholung aus.
- [ ] Ein Wechsel erhält Chatentwurf und höchstens ein Schreibziel. Der Editor zeigt rechts Prüfbedarf und Verlauf, der Chat die vollständige Kurzansicht. Wechsel zu Git, Terminal und Studio erhält Fokus und Entwürfe.

- [ ] D50 und D51 · Bei einem Wechsel von Projekt A zu B darf keine Eingabe an A gehen. Innerhalb von A den Chat einer anderen Arbeitskopie offen lassen. Den tatsächlichen Sessionordner direkt am Eingabefeld in Seitenbereich und Hauptansicht zeigen. Bei Abweichung die aktuelle Arbeitskopie ergänzen, ohne Ordnerwechsel oder Pflichtdialog.
- [ ] D54 · Ursprung, aktuelle Zuordnung und verwendete Fassung getrennt prüfen. Vor Versand „Kontext angehängt“, bei entferntem Anhang „Hier gestartet · Ohne Kontext“, nach Versand „Verwendet · V…“. Beim Wechsel des Schreibziels die tatsächlich verwendete frühere Fassung belegen. Kein Verwendungsnachweis durch Öffnen oder Abbruch.

## Comments

Welle 2 · [Plan und Prüfumfang](../specs/m15-plan.md) · [Produktregel](../spec.md#m15--dauerhaft-bearbeitbare-arbeitsstände) · [D06, D07, D10, D12, D19, D22, D31, D47, D48](../specs/m15-entscheidungen.md) · Dachkriterien 39.03, 39.09, 39.10, 39.11, 39.12

Für die Prüfung betroffene Regressionstests und Ergebnisse im Ticket festhalten. Es gelten die gemeinsamen Prüfschritte im Plan.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).

18.12.2026 · Gebaut in Welle 7 (3552a3fcd bis 7efa021a5, Merge des Feature-Branchs 233976155, Merge c371946ba), Prüfung am Ende. Offen für die Gesamtprüfung: Vorschlagsreihenfolge nach Ticket/Feature hat keinen Aufrufer; neuer Worktree mit Kontext nicht gebaut; E2E-Journey Route 03 fehlt (kein Fake-Nativanbieter im E2E); Fokus und Entwürfe beim Wechsel Git/Terminal/Studio nicht nachgewiesen; nativer Zweig in use-quick-start-here.ts ohne eigenen Test.
