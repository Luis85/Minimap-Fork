# 06: Überwachung: Clients und Protokoll der Aufrufe

**What to build:** Der Endpunkt führt im Speicher die verbundenen Clients und die letzten rund 200 Aufrufe je Server und liefert sie über den Vertrag an die Einstellungen; dazu „Verbindungen trennen“.

**Type:** task

**Blocked by:** 03

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q4, Q5.

## Abnahmekriterien

- [ ] Je verbundenem Client: Name und Version aus `clientInfo` der Initialisierung (ohne `clientInfo` *unbekannter Client*), Server, seit wann verbunden, Zahl der Aufrufe.
  - Prüfung: standard · Unit-Test mit zwei Fake-Clients, einer ohne `clientInfo` · manual
- [ ] Je Server ein Ringpuffer der letzten 200 Aufrufe: Werkzeug, Zeit, Dauer, *ok* oder Grund aus der geschlossenen Menge. Ältestes fällt zuerst weg.
  - Prüfung: standard · Unit-Test mit 201 Aufrufen · manual
- [ ] Keine Argumente, keine Ergebnisse, keine Inhalte im Protokoll; nichts wird auf die Platte geschrieben.
  - Prüfung: critical · Test prüft die Form eines Eintrags; Review: kein Dateizugriff im Protokoll · manual
- [ ] Der Vertrag liefert Stand und Änderungen (Ereignis oder Abo), gebündelt, damit viele Aufrufe die Fenster nicht fluten.
  - Prüfung: standard · Unit-Test: 100 Aufrufe in kurzer Zeit ergeben gebündelte Meldungen · manual
- [ ] „Verbindungen trennen“ schließt alle Verbindungen eines Servers (oder alle); Clients dürfen sich danach mit gültigem Token neu verbinden.
  - Prüfung: standard · Unit-Test · manual
- [ ] Gestoppter Endpunkt: Clients leer; das Protokoll bleibt bis zum Ende der App lesbar.
  - Prüfung: standard · Unit-Test · manual

## Comments
