# 40: Eine Factory kann Subfactories haben

**What to build:** Entwurf, wie eine Factory einen abgegrenzten Teil ihrer Arbeit an eine eigene Factory gibt und deren Ergebnis zurückbekommt.

**Type:** grilling

**Blocked by:** 38

**Status:** needs-triage

Plan: [Vom Konto bis zur laufenden Factory](../specs/work-backlog-factory-reise.md)

**Anforderungen:** A4

Heute erlaubt [sessions/97](../../sessions/issues/97-hauptsession-orchestriert-weitere-sessions.md) nur eine Ebene geführter Sessions. Der Entwurf muss sagen, ob eine Subfactory diese Grenze ändert oder als eigene Factory daneben steht.

## Abnahmekriterien

- [ ] An einem Beispiel ist zu sehen, welche Epics oder Features die Subfactory übernimmt und dass kein Ticket zu zwei Factories gehört.
  - Prüfung: review · Beispiel mit dem Nutzer durchspielen · manual
- [ ] Rechte, Plätze und Kostengrenze der Subfactory liegen innerhalb derer der oberen Factory.
  - Prüfung: critical · Gegenprobe am Entwurf · manual
- [ ] Der Nutzer hat eine Inbox. Eine Frage aus der Subfactory erscheint dort genau einmal.
  - Prüfung: review · Frage über zwei Ebenen verfolgen · manual
- [ ] Pause und Ende der oberen Factory gelten auch für die Subfactory.
  - Prüfung: critical · Gegenprobe am Entwurf · manual

## Comments

- 2027-01-01 · Aus dem Auftrag des Nutzers angelegt.
