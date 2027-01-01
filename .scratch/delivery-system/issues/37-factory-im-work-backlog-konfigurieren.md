# 37: Factory im Work Backlog konfigurieren

**What to build:** Ein klickbarer Entwurf zeigt am Rechner, wie der Nutzer im Work Backlog eine Factory mit Orchestrator, Inbox, lokalen Agents und lokalen wie entfernten Workern zusammenstellt, prüft, speichert und später ändert.

**Type:** prototype

**Status:** needs-triage

Plan: [Vom Konto bis zur laufenden Factory](../specs/work-backlog-factory-reise.md)

**Anforderungen:** A1

Setzt auf der [Einrichtung](../specs/work-backlog-factory-konfiguration.md) aus Ticket 36 auf und ergänzt, was dort fehlt: mehrere Worker, ihr Ort und die Agents. Die Angaben je Rolle folgen der Teamdatei aus [13](13-teamdatei-mit-ort-und-rechten.md), damit es nur ein Format gibt. Das Handy führt [14](14-clickdummy-factory.md).

**Zu entscheiden:** R1.

## Abnahmekriterien

- [ ] Der Nutzer stellt eine Factory mit einem lokalen Worker, einem entfernten Worker und einem lokalen Agent zusammen und hat den Entwurf abgenommen.
  - Prüfung: review · Nutzer klickt ihn durch · manual
- [ ] Je Rolle sind Ort, Anbieter, Konto, Vorlage und Rechte zu sehen. Was fehlt oder noch nicht laufen kann, steht als Satz an dieser Rolle.
  - Prüfung: review · Entwurf mit fehlendem Konto, fehlendem Recht und nicht erreichbarem Worker · manual
- [ ] Speichern und Vorschau starten nichts. Erst „Aktivieren“ tut das.
  - Prüfung: critical · Weg im Entwurf nachvollziehen · manual
- [ ] Ändern zeigt vor dem Bestätigen den Unterschied und was mit laufender Arbeit geschieht.
  - Prüfung: review · Worker entfernen, während er arbeitet · manual

## Comments

- 2027-01-01 · Aus dem Auftrag des Nutzers angelegt.
