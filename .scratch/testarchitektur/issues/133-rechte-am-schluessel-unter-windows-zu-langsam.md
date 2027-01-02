# 133: Die Prüfung der Rechte am Schlüssel reißt unter Windows manchmal 15 Sekunden

**What to build:** Der Test „Ordner und Schlüssel ohne Eintrag für Jeder und Benutzer“ ist unter Windows verlässlich grün, oder es ist geklärt, welcher Schritt so lange braucht.

**Type:** bug

**Status:** needs-triage

Verwandt: agenten-zugriff/63

## Befund

- `tests/unit/main/adapters/remote-control/identity.platform.test.ts:47`, Lauf 53283654701 am 02.01.2027, „Plattform-Tests (windows, 2/2)“: Der Fall riss die Grenze von 15 Sekunden. Keine Aussage schlug fehl.
- Der Zweig dieses Laufs ändert nichts an Remote Control. Zur selben Zeit war derselbe Teil im Lauf 53283623076 grün.
- **Vermutet:** Der Fall ruft mehrere Windows-Befehle nacheinander auf, die auf einem vollen Rechner lange zum Starten brauchen. Nicht gemessen.

## Abnahmekriterien

- [ ] Die Dauer je Schritt ist gemessen und die Ursache benannt.
  - Prüfung: standard · CI-Lauf unter Windows
- [ ] 20 Durchgänge unter Windows sind grün, und der Fall prüft weiter Ordner und Schlüssel gegen beide Gruppen.
  - Prüfung: critical · CI-Lauf, Diff
- [ ] Dauert auch das Anlegen in der App so lange, steht das als eigener Befund da.
  - Prüfung: standard · review

## Comments

- 2027-01-02, angelegt von der Inbox der Factories.
