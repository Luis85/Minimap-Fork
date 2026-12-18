# 05: Inbox über HTTP im Koordinator der App, Prüfung „ein Schreiber“

**What to build:** Die Werkzeuge der Inbox sind am Endpunkt unter `/mcp/inbox` erreichbar und laufen im Koordinator der App; ein Test belegt „ein Schreiber je Inbox“, wenn ein HTTP-Client und ein stdio-Client gleichzeitig verbunden sind.

**Type:** task

**Blocked by:** 03

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q1, Q2, Q12, Q15, Q18. [ADR 0020](../../../docs/adr/0020-ein-koordinator-je-agent-inbox.md).

## Abnahmekriterien

- [ ] `/mcp/inbox` bietet die 12 Werkzeuge des stdio-Programms `minimap-inbox` mit denselben Schemas und Gründen; beide Wege nutzen denselben Kern (ADR 0020, „Gemeinsames Protokoll“).
  - Prüfung: standard · Unit-Test vergleicht Werkzeuglisten und Schemas · manual
- [ ] Die Umgebung kommt aus `X-Minimap-Folder` (Q18): fehlt der Header `folder-missing`, ist der Ordner keine offene Umgebung `folder-not-open`; nichts wird geschrieben. Ein Worktree wird über den bestätigten Stamm der Inbox zugeordnet, wie über stdio.
  - Prüfung: critical · Unit-Tests für fehlend, nicht offen, Worktree mit und ohne bestätigten Stamm · manual
- [ ] Clients melden sich wie heute mit `register_agent` an; der Absender ergibt sich aus der lokal genehmigten Verbindung, nicht aus dem Token des Endpunkts.
  - Prüfung: critical · Test: zwei HTTP-Clients mit demselben Token bekommen getrennte Identitäten; ein HTTP-Client ohne Freigabe schreibt nichts und steht mit Herkunft „HTTP“ in der Liste der Verbindungen · manual
- [ ] Ein Schreiber je Inbox: Mit laufender App schreibt der Koordinator der App ins Journal; ein gleichzeitig verbundener stdio-Prozess reicht seine Befehle an ihn weiter. Gleiche Idempotenzschlüssel von beiden Wegen ergeben dieselben IDs, kein doppelter Eintrag.
  - Prüfung: critical · Integrationstest mit einem HTTP- und einem stdio-Client gleichzeitig, parallele Veröffentlichung, Journal danach geprüft · manual
- [ ] Endet die App, enden die HTTP-Verbindungen; der stdio-Weg ohne App läuft unverändert weiter und kann den Besitz nach ADR 0020 übernehmen.
  - Prüfung: review · Test: App-Koordinator beendet, stdio-Client schreibt danach ohne Verlust · manual
- [ ] Ist der Server in den Einstellungen aus, antwortet `/mcp/inbox` mit 404 (`server-disabled`) und offene Verbindungen werden getrennt.
  - Prüfung: standard · Unit-Test · manual

## Comments

- 2026-12-18, Grilling: offen vor dem Bau ist, ob eine HTTP-Verbindung dieselbe Freigabe der Verbindung braucht wie ein stdio-Client (ADR 0020, „Identität und Herkunft“) und wie sie sich in der Liste der Verbindungen zeigt. Deshalb `needs-triage`.
- 2026-12-18, Triage: Entschieden „gleiche Freigabe“. Ein HTTP-Client durchläuft dieselbe lokale Freigabe der Verbindung wie ein stdio-Client (ADR 0020, „Identität und Herkunft“) und steht in derselben Liste der Verbindungen, mit der Herkunft „HTTP“. Das Token öffnet nur den Endpunkt und vergibt keine Identität.
