# HTTP auf Loopback als Gesicht des Katalogs

24. Dezember 2026 · Vorgeschlagen, nach den Entscheidungen E4, E71, E148 bis E150, E167 bis E171, E187 und E188 im Plan [Zielarchitektur](../../.scratch/architecture/specs/zielarchitektur.md). Erhebung: [HTTP und Remote Control](../../.scratch/architecture/research/einordnung/f-http.md). Erste Prüfung: [Bericht](../../.scratch/architecture/research/einordnung/j-pruefung-http-remote-control.md); der Stand je Befund steht in Teil 18 der Erhebung. Tickets: agenten-zugriff/49, 51 bis 53 und 55 bis 63.

**Ausgangslage.** Der Katalog der Operationen hat drei Gesichter: das Fenster, die CLI über die lokale Tür und MCP. Ein Skript ohne die CLI erreicht ihn nicht. Auf `127.0.0.1:47615` läuft schon ein Endpunkt für MCP über HTTP, ab Werk aus ([Nachtrag zu ADR 0024](0024-ein-vertrag-ueber-jede-verbindung-kein-daemon.md)). Remote Control hat einen eigenen Server im privaten Netz; ihn regelt ADR `0053` aus Pull Request #358.

Was der Endpunkt heute schon gegen Browser tut:

- Er bindet nur `127.0.0.1`, exklusiv (`src/shared/mcp/endpoint.ts:8`, `src/main/adapters/mcp-http/http-host.ts:89`).
- `Host` muss `127.0.0.1:<Port>` oder `localhost:<Port>` sein; das schließt DNS-Rebinding aus (`src/shared/mcp/endpoint.ts:68-72`).
- Jede Anfrage mit `Origin` fällt heraus (`src/main/mcp-endpoint/guard.ts:33`), also auch jede Vorabanfrage eines Browsers.
- Das Token gilt nur als `Authorization: Bearer` und wird über Hashes in fester Zeit verglichen (`guard.ts:18-21`). Es gibt kein Cookie und keine Anmeldung, die ein Browser von selbst mitschickt.
- Die Folge ist `Host`, `Origin`, Token, Pfad (`guard.ts:31-38`): Wer kein Token hat, erfährt keine Pfade.
- Keine Antwort trägt eine Kopfzeile `Access-Control-*` (`http-host.ts:70-73`).

Er setzt keine Grenze für Rumpf, Zeit oder Zahl der Verbindungen (`http-host.ts:178-210`) und prüft `Sec-Fetch-Site` nicht.

**Entscheidung.**

- **Ein Listener, zwei Pfadfamilien.** Der bestehende Endpunkt trägt neben `/mcp/*` die Familie `/api/v1/*`. Er bindet nur an `127.0.0.1`.
- **Ein Gesicht als reine Funktion.** `src/shared/agent-api/http-face.ts` bildet eine Anfrage auf einen Aufruf des Katalogs ab und die Antwort des Tors auf Status und Rumpf. Der Rumpf ist dieselbe Hülle wie bei der CLI mit `--json`. Es gibt keinen Handler neben dem Katalog: Auch der Katalog selbst kommt über `catalog.list` und `catalog.describe`.
- **Anmeldung nur mit Tokens, die einen Aufrufer ergeben.** `Authorization: Bearer` mit einem Client-Token ergibt `external`, mit einem Token je Session `minimap-agent`. Maschinen-Token und Gerätetoken gelten für `/api/v1` nicht. `owner` und `device` kann dieser Listener nicht erzeugen.
- **Ströme als zeilenweises JSON** (`application/x-ndjson`), mit denselben Rahmen wie die CLI und einem Rahmen als Lebenszeichen. Endet Erteilung, Token oder Schalter, ist die letzte Zeile ein geschlossener Grund.
- **Eigener Schalter, ab Werk aus.** Die Familie `/api/v1` hat eine Einstellung, die Rechte trägt.
- **Was über HTTP nie geht:** Tokens verwalten, den Kern beenden, eine Stufe heben, alles mit dem Merkmal „nur der Mensch“.

**Regeln gegen Browser.** Für `/api/v1` gilt, in dieser Folge geprüft:

1. `Host` wie heute. `localhost:<Port>` bleibt erlaubt, gebunden wird nur `127.0.0.1`; Beispiele und Rezept nennen `127.0.0.1`.
2. Jede Anfrage mit `Origin` fällt heraus.
3. Jede Anfrage mit `Sec-Fetch-Site` fällt heraus: Ein Browser setzt die Kopfzeile auch dort, wo er keinen `Origin` schickt, ein Skript setzt sie nicht.
4. Dann das Token, dann Schalter und Pfad. Ohne gültiges Token ist die Antwort 401, gleich welcher Pfad und welcher Stand des Schalters.

Dazu:

- **Kein CORS.** Keine Antwort trägt eine Kopfzeile `Access-Control-*`; `OPTIONS` wird abgewiesen.
- **Nichts mit Wirkung über `GET`.** `GET` gilt nur für die zwei Pfade des Katalogs, alles andere ist `POST`.
- **Nichts in der Adresse.** Eine Abfragezeile wird abgewiesen; weder Token noch Eingabe stehen je in der Adresse.
- **`POST` nur mit `Content-Type: application/json`.** Ein Formular einer fremden Seite kann diesen Typ nicht ohne Vorabanfrage senden.
- **Antworten** tragen `Cache-Control: no-store` und `X-Content-Type-Options: nosniff`.

Für `/mcp/*` bleibt die Prüfung, wie sie ist. Ob MCP-Clients aus einer Browser-Hülle `Sec-Fetch-Site` senden, ist nicht erhoben.

**`minimap serve --http` (E170).**

- Der Befehl schaltet `/api/v1` nur ein, wenn er selbst den Kern startet, und nur für diesen Lauf. Er schreibt die Einstellung nicht.
- Läuft schon ein Kern, ändert er dort nichts. Er sagt das als Wort und endet mit einem Exitcode ungleich 0, damit ein Skript es merkt. Eine Session, die Minimap gestartet hat, kann HTTP so nie einschalten: Ihr Kern läuft schon.
- Er öffnet den einen Loopback-Listener mit beiden Familien: `/api/v1` und `/mcp/*`, dieses für jeden MCP-Server, dessen Schalter an ist. Er öffnet nie einen Listener im LAN und schaltet Remote Control nicht ein.
- Ist der Port belegt, läuft der Kern mit der lokalen Tür weiter, und HTTP bleibt aus.

**Schalter und Zustände (E171).**

- `/api/v1` hängt nur am eigenen Schalter. `mcpServerMinimap` schaltet weiter `/mcp/minimap` und die lokale Tür (`src/main/app/agent-api-parts.ts:41-43`), nicht `/api/v1` und nicht die Aufrufe eines Geräts.
- Der Schalter wirkt nur, solange der Endpunkt läuft, wie die Schalter der MCP-Server.
- Stoppen des Endpunkts, Ausschalten des Schalters und „Token erneuern“ beenden jeden laufenden Aufruf und jeden Strom von `/api/v1` mit einem geschlossenen Grund. Ein Strom endet mit `server-disabled` nach Stoppen und Ausschalten und mit `connection-reset` (neu) nach „Token erneuern“.
- Ein Aufruf, der das Tor schon erreicht hat, läuft dort zu Ende und endet für den Aufrufer mit `connection-reset`: Ob er gewirkt hat, sagt die Antwort nicht, und ein Skript wiederholt ihn nicht blind. `server-disabled` heißt weiter: nichts lief. Eine Schreibreservierung fällt mit dem Ende des Handlers, nicht mit der Verbindung.
- Ist der Port belegt, bleibt HTTP aus. Es gibt keinen Ausweichport.
- `core.status` und die Einstellungen nennen den Zustand von `/api/v1` als ein Wort aus der Menge des Endpunkts (`src/shared/mcp/endpoint.ts:39`):

| Endpunkt | Schalter `/api/v1` | `/api/v1` | Wort |
| --- | --- | --- | --- |
| jeder Zustand | aus | läuft der Endpunkt: mit gültigem Token `server-disabled`, sonst 401; läuft er nicht: keine Verbindung | `off` |
| läuft nicht | an | keine Verbindung | `stopped` |
| startet | an | noch keine Antwort | `starting` |
| läuft | an | bedient | `running` |
| Port belegt | an | keine; am Port antwortet ein fremder Prozess | `port-in-use` |
| anderer Fehler beim Binden | an | keine | `bind-failed` |

**Grenzwerte.** Startwerte, übernommen vom Server von Remote Control (`src/main/adapters/remote-control/index.ts`, `stream.ts`); der Loopback-Listener hat heute keine. Die Fundstelle jeder Zahl steht in Teil 17 der Erhebung.

| Grenze | Wert | Gilt auf Loopback für |
| --- | --- | --- |
| Rumpf einer Anfrage | 32 768 Bytes, nur mit `Content-Length` | `/api/v1` |
| Offene Aufrufe und Ströme zugleich | 64 | `/api/v1`; `/mcp/*` zählt nicht mit |
| Kopfzeilen einer Anfrage | 5 s | den Listener, also beide Familien |
| Ganze Anfrage | 10 s | den Listener, also beide Familien |
| Leerlauf einer Verbindung | 15 s | Verbindungen von `/api/v1` |
| Lebenszeichen im Strom | alle 5 s | Ströme von `/api/v1` |

- Die zwei Fristen des Listeners betreffen, wie lange eine Anfrage braucht, bis sie da ist, nicht die Dauer einer Antwort oder eines Stroms.
- Leerlauf und Zahl der Verbindungen gelten nicht für `/mcp/*`: Ein MCP-Strom ohne Ereignis hat kein Lebenszeichen und endete sonst nach 15 s.
- Eine Eingabe über 32 768 Bytes geht über die CLI; die lokale Tür nimmt Zeilen bis 8 MiB (`src/shared/agent-api/door-frames.ts:22`).
- Eine Überschreitung endet mit einem geschlossenen Grund oder dem Ende der Verbindung, nie mit einem halben Aufruf.

**Geräte im LAN.** Dieser ADR regelt, wie ein gekoppeltes Gerät am Tor ankommt. Server, Kopplung, Adressen und Seite regelt ADR `0053`.

- **Im LAN gelten nur Gerätetokens.** Ein Client-Token, ein Token je Session und das Maschinen-Token ergeben außerhalb von Loopback keinen Aufrufer. Der Server im LAN trägt kein `/api/v1`.
- **Remote Control behält seine Adressen (E149).** Dahinter ruft der Server durch das Tor als Aufrufer `device`, mit Register, Journal und Schreibreservierung.
- **Feste Liste je Gerät (E148, E168)** in drei Teilen: mit Kopplung, mit „Zusatzrechte“, mit „Sessions starten“. Unterbrechen verlangt eines der zwei Rechte; Strg+C im Terminal ist eine Taste und verlangt „Zusatzrechte“. Die Tabelle je Operation steht in Teil 13 der Erhebung. Ein Gerät liest überall und schreibt und startet nur in offenen Umgebungen.
- **Für `device` ist das Tor eine Sicherheitsgrenze, kein Gurt (E167).** Jede Operation der Liste hat einen Test, der sie ohne ihr Recht direkt ruft.
- **Benannte Folge (E167).** Ein Auftrag in eine freie Terminal-Session geht mit bloßer Kopplung. In einer Session ohne Rückfragen führt er Befehle im Konto des Nutzers aus; davor stehen der Einmalcode der Kopplung und das Gerätetoken. Er zählt als Eingabe des Nutzers, nicht als autonomer Lauf.
- **Schreibreservierung (E168).** Ein Gerät zählt wie der Besitzer.
- **Gerätebestand (E169).** Er liegt im Profil und wird beim Start gegen das Journal der Kopplungen abgeglichen: Ein Eintrag ohne Kopplung im Journal gilt nicht. Die Frist ist beim Lesen auf 90 Tage ab der Kopplung begrenzt. Der Abgleich liest auch die gedrehten Dateien des Journals.
- **Umzug des Bestands (E187).** Nach dem Umzug ins Profil wird jedes Gerät einmal neu gekoppelt; alte Einträge werden nicht ins Journal übernommen.
- **Protokoll und Zertifikat (E188).** Handlungen eines Geräts mit Wirkung stehen in einem eigenen Protokoll, nie ihr Inhalt. Wechselt das Zertifikat von Remote Control, ohne dass Minimap es erneuert hat, startet der Server erst nach der Bestätigung des Besitzers.
- **Grenzwerte des Servers im LAN** bleiben, wie sie sind: dieselben Zahlen wie oben, dazu 5 s für den TLS-Handschlag, fünf Fehlversuche je Einladung und 90 Tage je Kopplung (ADR `0053`).

**Warum.** HTTP ist der Weg, den jedes Skript und jede Sprache ohne Minimaps CLI spricht. Ein Listener hält Prüfungen, Zustand und Schalter an einer Stelle. Dieselbe Hülle wie die CLI hält den Leitsatz, dass ein Gesicht keinen eigenen Code neben dem Katalog braucht (E97). Die Rechte bleiben am Tor: HTTP bringt keinen Aufrufer, den es nicht schon gibt. Gegen Browser trägt vor allem, dass die Anmeldung nur eine Kopfzeile ist, die keine fremde Seite setzen kann; die übrigen Regeln schließen die Wege, auf denen ein Browser ohne `Origin` anfragt.

**Verworfen.**

- **Eigener Server neben dem MCP-Endpunkt:** zweiter Port, zweiter Schalter, zweite Kopie der Prüfungen.
- **Server-Sent Events für Ströme:** `EventSource` setzt keine `Authorization`-Kopfzeile; die Tür und die CLI sprechen schon Zeilen-JSON.
- **Das Maschinen-Token als Anmeldung:** Es liegt im Klartext auf der Platte und in der Umgebung jeder Session und ergibt keinen Aufrufer.
- **HTTP ab Werk an:** Ein offener Port ohne Wunsch des Nutzers widerspricht der Zurückhaltung aus `PRODUCT.md`.
- **Ein Ausweichport bei belegtem Port:** Feste Einträge wie `.mcp.json` und jedes Skript kennten ihn nicht.
- **`/api/v1` am Server im LAN:** Die Handyseite kommt aus demselben Build wie der Server; ihre Adressen bleiben (E149).
- **Leerlauf und Zahl der Verbindungen für den ganzen Listener:** bräche MCP-Ströme ohne Ereignis.
- **`serve --http` schaltet einen laufenden Kern um:** Ein Schalter, der Rechte trägt, ginge dann über ein Argument an, das jeder Prozess im Konto setzen kann.

**Folgen.**

- In [ADR 0024](0024-ein-vertrag-ueber-jede-verbindung-kein-daemon.md) gilt „Kein TCP im ausgelieferten Build“ für Loopback nicht mehr, über den Nachtrag zum MCP-Endpunkt hinaus auch für `/api/v1`. „Fernzugriff bleibt kein Ziel“ gilt für diesen Listener weiter; den Fernzugriff regelt ADR `0053`.
- Der Port `McpHttpHost` wird ein Host mit Familien; der MCP-Teil bleibt dahinter unverändert.
- Wer den Endpunkt für HTTP startet, öffnet damit auch `/mcp/*` für jeden MCP-Server, dessen Schalter an ist; die drei Schalter sind ab Werk an. Dort genügt das Maschinen-Token, das im Klartext auf der Platte und in der Umgebung jedes Terminals liegt.
- Loopback hat keinen Nachweis, wer antwortet. Hält ein fremder Prozess den Port, schickt ein Skript, das nicht prüft, sein Token an ihn. Das Rezept nennt die Regel: erst `minimap core status` über die lokale Tür, dann das Token. Ein Token, das so verloren ging, wird widerrufen.
- Der Abgleich des Gerätebestands macht einen einzelnen fremden Eintrag unwirksam. Vor einem Prozess im Konto, der Bestand und Journal zusammen fälscht, schützt er nicht (E84).

**Offen.** Diese Punkte stehen im Entwurf als Vorschlag; der Nutzer hat sie nicht eigens entschieden:

- der Exitcode von `serve --http` gegen einen laufenden Kern, die Wörter des Zustands und der neue Grund `connection-reset`;
- dass ein Aufruf nach dem Abbruch der Verbindung zu Ende läuft;
- die zwei Adressen `/projects` und `/offer` der Handyseite unter „Sessions starten“ (E148 nennt sie nicht);
- dass ein Recht ohne Zeile im Journal als aus gilt (Erhebung, Teil 14);
- eine Grenze für Aufträge und Starts je Gerät und Zeit; heute gibt es keine;
- welcher ADR E148 und E149 trägt. Vorschlag: dieser die Seite des Tors, ADR `0053` Server, Kopplung und Adressen.
