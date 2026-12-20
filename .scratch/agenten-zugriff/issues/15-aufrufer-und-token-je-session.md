# 15: Aufrufer erkennen: Token je Session und fremde Agenten

**What to build:** Minimap setzt in jede Session, die es startet, `MINIMAP_AGENT_TOKEN` (gebunden an Agent, Session und Umgebung), und das Tor der Agenten-API erkennt daraus den Aufrufer `minimap-agent`; alles mit dem Token des Rechners ist `external`, nach D3.

**Type:** task

**Blocked by:** 01, 02

**Status:** needs-triage

## Abnahmekriterien

- [ ] Token je Session für Terminal-Sessions, Claude nativ und Codex, gebunden an `agentId`, `sessionId` und Umgebung; endet oder wechselt die Session, ist es ungültig (`access-revoked`).
  - Prüfung: standard · Test je Anbieter mit Fake-Session · manual
- [ ] Das Mini-Brain ruft das Tor ohne Session als `minimap-agent` mit `agentId`; Freigaben hängen am Agenten und an der Umgebung, alle Sessions des Agenten erben sie.
  - Prüfung: standard · Test: Freigabe des Agenten gilt in zwei Sessions, endet mit dem Widerruf in beiden · manual
- [ ] Dasselbe Token gilt für CLI, stdio-MCP und HTTP-MCP (Kopfzeile); alle drei ergeben denselben Aufrufer.
  - Prüfung: standard · Test über alle drei Wege · manual
- [ ] Fremde Aufrufer nach D3 (Umgebung und Frist, Client-Token oder MCP-Sitzung); Name und Ordner gelten als Behauptung und werden nur gegen offene Ordner geprüft.
  - Prüfung: review · Test: zwei Clients gleichen Namens bleiben getrennt · manual
- [ ] Das Token erscheint nie in Protokoll, Überwachung oder Oberfläche, nur gekürzt.
  - Prüfung: standard · Test der Ausgaben · manual

## Comments
