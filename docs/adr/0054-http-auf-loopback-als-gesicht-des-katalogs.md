# HTTP auf Loopback als Gesicht des Katalogs

24. Dezember 2026 · Vorgeschlagen, nach den Entscheidungen E4, E71 und E150 im Plan [Zielarchitektur](../../.scratch/architecture/specs/zielarchitektur.md). Erhebung: [HTTP und Remote Control](../../.scratch/architecture/research/einordnung/f-http.md). Tickets: agenten-zugriff/52 und die folgenden.

**Ausgangslage.** Der Katalog der Operationen hat drei Gesichter: das Fenster, die CLI über die lokale Tür und MCP. Ein Skript ohne die CLI erreicht ihn nicht. Auf `127.0.0.1:47615` läuft schon ein Endpunkt für MCP über HTTP, ab Werk aus, mit Prüfung von `Host` und `Origin` und einem Maschinen-Token ([Nachtrag zu ADR 0024](0024-ein-vertrag-ueber-jede-verbindung-kein-daemon.md)). Remote Control hat einen eigenen Server im privaten Netz; ihn regelt ADR `0053` aus Pull Request #358.

**Entscheidung.**

- **Ein Listener, zwei Pfadfamilien.** Der bestehende Endpunkt trägt neben `/mcp/*` die Familie `/api/v1/*`. Er bindet nur an `127.0.0.1`.
- **Ein Gesicht als reine Funktion.** `src/shared/agent-api/http-face.ts` bildet eine Anfrage auf einen Aufruf des Katalogs ab und die Antwort des Tors auf Status und Rumpf. Der Rumpf ist dieselbe Hülle wie bei der CLI mit `--json`. Es gibt keinen Handler neben dem Katalog: Auch der Katalog selbst kommt über `catalog.list` und `catalog.describe`.
- **Anmeldung nur mit Tokens, die einen Aufrufer ergeben.** `Authorization: Bearer` mit einem Client-Token ergibt `external`, mit einem Token je Session `minimap-agent`. Das Maschinen-Token gilt für `/api/v1` nicht. `owner` und `device` kann dieser Listener nicht erzeugen.
- **Ströme als zeilenweises JSON** (`application/x-ndjson`), mit denselben Rahmen wie die CLI. Endet Erteilung, Token oder Schalter, ist die letzte Zeile ein geschlossener Grund.
- **Eigener Schalter, ab Werk aus.** Die Familie `/api/v1` hat eine Einstellung, die Rechte trägt. `minimap serve --http` schaltet sie für einen Lauf ein, ohne die Einstellung zu schreiben.
- **Was über HTTP nie geht:** Tokens verwalten, den Kern beenden, eine Stufe heben, alles mit dem Merkmal „nur der Mensch“.
- **Im LAN gelten nur Gerätetokens.** Ein Client-Token ergibt außerhalb von Loopback keinen Aufrufer.

**Warum.** HTTP ist der Weg, den jedes Skript und jede Sprache ohne Minimaps CLI spricht. Ein Listener hält Prüfungen, Zustand und Schalter an einer Stelle. Dieselbe Hülle wie die CLI hält den Leitsatz, dass ein Gesicht keinen eigenen Code neben dem Katalog braucht (E97). Die Rechte bleiben am Tor: HTTP bringt keinen Aufrufer, den es nicht schon gibt.

**Verworfen.**

- **Eigener Server neben dem MCP-Endpunkt:** zweiter Port, zweiter Schalter, zweite Kopie der Prüfungen.
- **Server-Sent Events für Ströme:** `EventSource` setzt keine `Authorization`-Kopfzeile; die Tür und die CLI sprechen schon Zeilen-JSON.
- **Das Maschinen-Token als Anmeldung:** Es liegt im Klartext auf der Platte und in der Umgebung jeder Session und ergibt keinen Aufrufer.
- **HTTP ab Werk an:** Ein offener Port ohne Wunsch des Nutzers widerspricht der Zurückhaltung aus `PRODUCT.md`.

**Folgen.**

- In [ADR 0024](0024-ein-vertrag-ueber-jede-verbindung-kein-daemon.md) gilt „Kein TCP im ausgelieferten Build“ für Loopback nicht mehr, über den Nachtrag zum MCP-Endpunkt hinaus auch für `/api/v1`. „Fernzugriff bleibt kein Ziel“ gilt für diesen Listener weiter; den Fernzugriff regelt ADR `0053`.
- Der Port `McpHttpHost` wird ein Host mit Familien; der MCP-Teil bleibt dahinter unverändert.
- Neu zu prüfen: `Sec-Fetch-Site`, `Content-Type` bei `POST`, eine Grenze für den Rumpf.
- Wer den Endpunkt für HTTP startet, öffnet damit auch `/mcp/*` für jeden MCP-Server, dessen Schalter an ist.
