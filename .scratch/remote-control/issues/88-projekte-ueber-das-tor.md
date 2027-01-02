# 88: Nur freigegebene Projekte über das Gerätetor ausliefern

**What to build:** Der bestehende HTTPS-Server liefert die Handyseite und den berechtigten Ausschnitt des Operationskatalogs ohne Desktopfenster.

**Type:** task

**Blocked by:** 87, agenten-zugriff/49, agenten-zugriff/53, agenten-zugriff/63

**Status:** ready-for-agent

Plan: [Remote Control per CLI](../specs/cli-server.md) · Entscheidungen 2, 3, 4, 5

**Anforderungen:** A1, A3, A4

`remoteHost`, `shares`, `projects`, `visible-sessions` und den Adapter aus #372 mit der Geräteidentität von #369 verbinden. Keine alternative Implementierung der Katalogoperationen. Z229 und Z230 gelten.

**Zurückgestellt** bis die genannten Vorarbeiten aus [#369](https://github.com/MichaelKayos/Minimap/pull/369) vorliegen. Die Nachprüfung für Geräte am Tor bleibt maßgeblich (Z229/Z230).

## Abnahmekriterien

- [ ] Nur die bestehende LAN-Adresse mit geprüftem Zertifikat wird aktiv. Seite, Paarung und Gesundheit liefern vor Anmeldung keine Projektdaten. Client- und Maschinentoken gelten im LAN nicht.
  - Prüfung: critical · Bindefehler, fremdes Zertifikat und falsche Token führen zu keinem offenen Projektzugang. · manual
- [ ] `remote.projects`, Sessions, PRs und Zähler berücksichtigen die Projektgrenze vor Auswahl und Paginierung. Direkte Kennungen und geschlossene Projekte liefern keine fremden Daten oder Pfade.
  - Prüfung: critical · Zwei Geräte mit disjunkten Rechten sehen voneinander weder Treffer noch Ereignisse. · manual
- [ ] Entzug während eines Abrufs oder Abos beendet die Auslieferung. Nach Wiederverbindung gilt die neue Auswahl. Unklassifizierte Routen bleiben gesperrt.
  - Prüfung: critical · Verzögerte Antwort nach Entzug und ein gespeicherter Link zeigen keine alten Inhalte. · manual

## Comments

Bedienentwurf im [Clickdummy](../prototype/cli-server/README.md). Die Abnahme durch den Nutzer steht aus.
