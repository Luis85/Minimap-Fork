# 15: Aufrufer erkennen: Token je Session und fremde Agenten

**What to build:** Minimap setzt in jede Session, die es startet, `MINIMAP_AGENT_TOKEN` (gebunden an Agent, Session und Umgebung), und das Tor der Agenten-API erkennt daraus den Aufrufer `minimap-agent`; fremde Clients kommen mit einem benannten Client-Token, das der Nutzer mit `minimap auth` erteilt (Q3).

**Type:** task

**Blocked by:** 02, 07

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Token je Session für Terminal-Sessions, Claude nativ und Codex, gebunden an `agentId`, `sessionId` und Umgebung; endet oder wechselt die Session, ist es ungültig (`access-revoked`).
  - Prüfung: standard · Test je Anbieter mit Fake-Session · manual
- [ ] Das Mini-Brain ruft das Tor ohne Session als `minimap-agent` mit `agentId`; Freigaben hängen am Agenten und an der Umgebung, alle Sessions des Agenten erben sie.
  - Prüfung: standard · Test: Freigabe des Agenten gilt in zwei Sessions, endet mit dem Widerruf in beiden · manual
- [ ] Dasselbe Token gilt für CLI, stdio-MCP und HTTP-MCP (Kopfzeile); alle drei ergeben denselben Aufrufer.
  - Prüfung: standard · Test über alle drei Wege · manual
- [ ] Benannte Client-Tokens: anlegen (Name, Umgebung), auflisten, widerrufen; gespeichert nur als Hash unter den Nutzerdaten (0600); der Token des Rechners allein ergibt keinen Aufrufer mit Zugriff. Anlegen geht nur in der Oberfläche oder mit Bestätigung dort, nie still aus der CLI.
  - Prüfung: review · Test: widerrufenes Token wird abgewiesen, zwei Clients gleichen Namens bleiben getrennt · manual
- [ ] Ein fremder Client reicht sein Client-Token als Kopfzeile `X-Minimap-Client: ${MINIMAP_CLIENT_TOKEN}` neben dem Token des Rechners; die CLI liest `MINIMAP_CLIENT_TOKEN` aus der Umgebung. Der Eintrag in `.mcp.json` bleibt ohne Geheimnis (ADR 0028), nur mit Variablen.
  - Prüfung: standard · Test beider Wege, Format-Test des Eintrags · manual
- [ ] Das Token erscheint nie in Protokoll, Überwachung oder Oberfläche, nur gekürzt.
  - Prüfung: standard · Test der Ausgaben · manual

## Comments

- 2026-12-20 (Prüfung: Spec-Review, Kriterium 2): Nur zum Teil erfüllt. Den Aufrufer des Mini-Brains (`minimapAgentCaller`) gibt es, aber im Produkt ruft ihn nichts, bis die Minimap-Agenten gebaut sind (aap/69–71).
- 2026-12-20 (Prüfung: Spec-Review): Verhalten: Das Token einer PTY überlebt `resume` und `clear` innerhalb der PTY; es endet erst mit ihr. Nach 4096 beendeten Tokens antworten die ältesten `no-caller` statt `access-revoked` (`ENDED_KEPT`).
- 2026-12-20 (Prüfung: Integrationsreview P2-7): Turns mit `claude -p` bekommen ihr Token je Session nur noch, wenn sie den Server `minimap` bekommen (`tokensWithServer` in `src/main/app/session-servers.ts`); Hintergrund-Turns (`AppParts.logged`) bekommen keins mehr. Ein vorab erteilter Zugriff deckt so keinen Lauf, der die Agenten-API nicht erreicht. Offen: Ein Turn, dem `--safe-mode` den Server wieder nimmt, hat trotzdem ein Token (agentenwerkzeuge/04 in #115).
