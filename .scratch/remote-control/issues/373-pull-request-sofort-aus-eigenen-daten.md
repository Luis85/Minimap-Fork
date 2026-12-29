# 373: Ein Pull Request öffnet sich am Handy erst nach vielen Sekunden

**What to build:** Beim Öffnen steht sofort da, was der Rechner über den Pull Request weiß. Neues von GitHub kommt an seinen Platz nach.

**Type:** bug

**Status:** ready-for-agent

Verwandt: 313, 374 (Ladeansicht)

Plan: [Eigene Daten zuerst](../specs/eigene-daten-zuerst.md)

## Ursache

**Gemessen** (Integration, 29.12.2026, 562 s am laufenden Server): `phone:pull-requests.inspect` braucht im Median 17,8 s, längstens 27,1 s, bei 17 Aufrufen.

**Belegt im Code:** Das Handy fragt schon zuerst nach dem, was der Rechner sofort hat (`use-pull.ts`, `readPullAtOnce`), danach nach dem vollen Stand. `pullClient` ruft `inspect` für Einzelheiten und für Sessions je einmal ganz auf (`device-pull-client.ts`), also doppelt, wenn das Handy beides fragt.

**Offen:** wie lange der sofortige Weg wirklich braucht, was er ohne früheren Stand liefert, und welcher Teil der 17,8 s auf GitHub, das Board oder den vollen Hauptthread entfällt.

## Abnahmekriterien

- [ ] Die Zeit ist nach eigenen Daten, GitHub und Warten auf den Hauptthread aufgeteilt; das Ergebnis steht hier.
  - Prüfung: critical · Messung
- [ ] Nach höchstens einer Sekunde stehen Titel, Stand, Branch, Ticket und verknüpfte Sessions da, soweit der Rechner sie kennt, auch wenn GitHub langsam ist oder nicht antwortet.
  - Prüfung: critical · Test mit verzögertem und mit ausgefallenem GitHub · Nutzer
- [ ] Prüfungen, Kommentare und Dateien kommen je für sich nach. Fehlt eines, sagt nur sein Bereich das und bietet einen neuen Versuch an.
  - Prüfung: critical · Komponententest
- [ ] Einmal Öffnen löst höchstens einen vollen Abruf aus.
  - Prüfung: standard · Unit-Test
- [ ] Ein älterer Stand nennt seine Zeit. Übergeben und Mergen prüfen weiter den frischen Stand.
  - Prüfung: critical · Vertragstest

## Comments

- 29.12.2026, Projektleitung: Angelegt für #372, gleicher Grund wie 371.
