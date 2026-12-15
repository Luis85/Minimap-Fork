# 16: Aufgaben verteilen und Ergebnisse übergeben

**What to build:** Aufgaben aus Karten oder Tickets zuweisen, Voraussetzungen zwischen Sessions zeigen und ausgewählte Ergebnisse an die nächste Session übergeben.

**Type:** task

**Blocked by:** 11, 15

**Status:** needs-triage

## Abnahmekriterien

- [ ] Die Zuweisung benennt Aufgabe und Empfänger. Eine Karte „implementiert“ das verknüpfte Ticket. Eine gezeichnete Linie allein löst keine Nachricht aus.
- [ ] Bei offenen Voraussetzungen nennt die wartende Session die betroffenen Vorgänger. Bei manueller Übergabe wechselt sie nach Erfüllung aller Voraussetzungen zu „Bereit“. Die Startregeln für andere Modi stehen in [17](17-uebergaberegeln.md). Aktive Sessions werden durch eine Kante nicht unterbrochen.
- [ ] Übergaben zeigen Empfänger und bearbeitbaren Inhalt vor der Bestätigung. Abbruch stellt nichts zu. Zustellung, Fehler und Wiederholung folgen dem bestehenden Inbox-Verfahren.
- [ ] Das Board respektiert die Freigabe und Steuerung bestehender Workflow-Läufe. Eine Session wird durch die Übergabe nicht doppelt gestartet.

## Comments

[Clickdummy](../../whiteboards/prototype/bibliothek/clickdummy.html#sessions) · [Inbox-Zustellung](../../../src/renderer/src/stores/inbox-delivery.ts) · [Workflow-Läufe](../../../src/renderer/src/stores/workflow-runs.ts)
