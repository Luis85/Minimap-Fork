# 39: Entfernte Worker nehmen selbst vom Stapel

**What to build:** Ein Worker außerhalb dieses Rechners meldet sich bei der Factory an, nimmt die oberste ausführbare Arbeit und liefert sie als Branch zurück.

**Type:** task

**Blocked by:** 13, 37

**Status:** needs-triage

Plan: [Vom Konto bis zur laufenden Factory](../specs/work-backlog-factory-reise.md)

**Anforderungen:** A3

So arbeitet das heutige Team schon von Hand: über den Git-Kanal und die Auftragsliste. Der Anspruch über den Branch ist auch in [always-on-agents/23](../../always-on-agents/spec.md) geplant; es soll nur eine Regel geben. Den Anschluss des Kanals führen [27](27-inbox-liest-den-kanal.md) bis [30](30-lokale-session-nimmt-teil.md).

Ganze Factories verbindet [40](40-subfactories.md). Hier geht es um einzelne Worker einer Factory.

## Abnahmekriterien

- [ ] Greifen ein lokaler und ein entfernter Worker zugleich nach demselben Ticket, bekommt es genau einer. Der andere nimmt das nächste.
  - Prüfung: critical · Test gegen echtes Git mit zwei Klonen
- [ ] Meldet sich ein Worker nicht mehr, ist das mit Zeitpunkt zu sehen. Sein Ticket wird erst frei, wenn der Mensch oder eine vereinbarte Frist es freigibt.
  - Prüfung: critical · Test mit verstummtem Worker und später Lieferung
- [ ] Eine Nachricht von außen gilt nie als Freigabe und startet lokal nichts.
  - Prüfung: critical · Test
- [ ] Zugangsdaten und private Pfade gelangen nicht in den Kanal.
  - Prüfung: critical · Test mit erkennbaren Platzhaltern
- [ ] Ohne Netz arbeitet der lokale Teil der Factory weiter.
  - Prüfung: standard · Test

## Comments

- 2027-01-01 · Aus dem Auftrag des Nutzers angelegt.
- 2027-01-01 · Nach dem zweiten Auftrag später: Der 1. Release braucht es nicht, siehe [Reihenfolge](../specs/work-backlog-factory-reise.md#reihenfolge).
