# HTTP auf Loopback als Gesicht des Katalogs

24. Dezember 2026, überarbeitet am 25. Dezember 2026 · Vorgeschlagen, nach den Entscheidungen E4, E71, E148 bis E150, E167 bis E171, E187, E188 und E195 bis E208 im Plan [Zielarchitektur](../../.scratch/architecture/specs/zielarchitektur.md). Erhebung: [HTTP und Remote Control](../../.scratch/architecture/research/einordnung/f-http.md). Erste Prüfung: [Bericht](../../.scratch/architecture/research/einordnung/j-pruefung-http-remote-control.md); zweite Prüfung: [Bericht](../../.scratch/architecture/research/einordnung/l-zweite-pruefung-http-remote-control.md); dritte Prüfung: [Bericht](../../.scratch/architecture/research/einordnung/n-dritte-pruefung-http-remote-control.md), nicht bestanden, offen sind dort nur Punkte zu Geräten am Tor. Der Stand je Befund steht in Teil 18 und 19 der Erhebung. Tickets: agenten-zugriff/49, 51 bis 53 und 55 bis 63, dazu mcp-server/18 und sessions/94.

**Ausgangslage.** Der Katalog der Operationen hat drei Gesichter: das Fenster, die CLI über die lokale Tür und MCP. Ein Skript ohne die CLI erreicht ihn nicht. Auf `127.0.0.1:47615` läuft schon ein Endpunkt für MCP über HTTP, ab Werk aus ([Nachtrag zu ADR 0024](0024-ein-vertrag-ueber-jede-verbindung-kein-daemon.md)). Remote Control hat einen eigenen Server im privaten Netz; ihn regelt ADR `0053` aus Pull Request #358.

Was der Endpunkt heute schon gegen Browser tut:

- Er bindet nur `127.0.0.1`, exklusiv (`src/shared/mcp/endpoint.ts:8`, `src/main/adapters/mcp-http/http-host.ts:89`).
- `Host` muss `127.0.0.1:<Port>` oder `localhost:<Port>` sein; das schließt DNS-Rebinding aus (`src/shared/mcp/endpoint.ts:68-72`).
- Jede Anfrage mit `Origin` fällt heraus (`src/main/mcp-endpoint/guard.ts:33`), also auch jede Vorabanfrage eines Browsers.
- Das Token gilt nur als `Authorization: Bearer` und wird über Hashes in fester Zeit verglichen (`guard.ts:18-21`). Es gibt kein Cookie und keine Anmeldung, die ein Browser von selbst mitschickt.
- Die Folge ist `Host`, `Origin`, Token, Pfad (`guard.ts:31-38`): Wer kein Token hat, erfährt keine Pfade.
- Keine Antwort trägt eine Kopfzeile `Access-Control-*` (`http-host.ts:70-73`).

Er setzt keine Grenze für Rumpf, Zeit oder Zahl der Verbindungen (`http-host.ts:178-210`) und prüft `Sec-Fetch-Site` nicht. Er bindet `::1` nicht: Unter Windows löst `localhost` zuerst auf `::1` auf, und dort lässt sich derselbe Port binden, während `127.0.0.1` gehalten wird (am 24. Dezember 2026 unter Windows 11 gemessen; macOS und Linux sind nicht gemessen).

**Entscheidung.**

- **Ein Endpunkt, zwei Pfadfamilien, beide Loopback-Adressen.** Der bestehende Endpunkt trägt neben `/mcp/*` die Familie `/api/v1/*`. Er bindet `127.0.0.1` und `::1` mit denselben Regeln, nie eine andere Adresse (E196).
- **Ein Gesicht als reine Funktion.** `src/shared/agent-api/http-face.ts` bildet eine Anfrage auf einen Aufruf des Katalogs ab, `{ operation, input, folder }`, und die Antwort des Tors auf Status und Rumpf. Der Rumpf ist dieselbe Hülle wie bei der CLI mit `--json`. Es gibt keinen Handler neben dem Katalog: Auch der Katalog selbst kommt über `catalog.list` und `catalog.describe`.
- **Anmeldung nur mit Tokens, die einen Aufrufer ergeben.** `Authorization: Bearer` mit einem Client-Token ergibt `external`, mit einem Token je Session `minimap-agent`. Maschinen-Token und Gerätetoken gelten für `/api/v1` nicht. `owner` und `device` kann dieser Listener nicht erzeugen.
- **Der Ordner des Aufrufs steht in der Kopfzeile `X-Minimap-Folder`** (E198), wie bei MCP über HTTP.
- **Ströme als zeilenweises JSON** (`application/x-ndjson`), mit denselben Rahmen wie die CLI und einem Rahmen als Lebenszeichen. Endet Erteilung, Token oder Schalter, ist die letzte Zeile ein geschlossener Grund.
- **Jeder Aufruf hat die Frist seiner Operation** (E197); der Leerlauf der Verbindung trennt keinen Aufruf, dessen Handler arbeitet.
- **Eigener Schalter, ab Werk aus.** Die Familie `/api/v1` hat eine Einstellung, die Rechte trägt.
- **Was über HTTP nie geht:** Tokens verwalten, den Kern beenden, eine Stufe heben, alles mit dem Merkmal „nur der Mensch“.

**Regeln gegen Browser.** Für `/api/v1` gilt, in dieser Folge geprüft:

1. `Host` ist `127.0.0.1:<Port>`, `localhost:<Port>` oder `[::1]:<Port>` (E196). Alle drei erreichen denselben Endpunkt, weil er beide Adressen hält; Beispiele und Rezept nennen `127.0.0.1`.
2. Jede Anfrage mit `Origin` fällt heraus.
3. Jede Anfrage mit `Sec-Fetch-Site` fällt heraus: Ein Browser setzt die Kopfzeile auch dort, wo er keinen `Origin` schickt, ein Skript setzt sie nicht. Die Regel hängt allein an dieser Kopfzeile. `fetch` von Node sendet `sec-fetch-mode`, aber weder `Sec-Fetch-Site` noch `Origin` (gemessen am 24. Dezember 2026 mit Node v24.20.0) und geht durch; ein Test hält das fest (agenten-zugriff/55, Kriterium 2).
4. Dann das Token, dann Schalter und Pfad. Ohne gültiges Token ist die Antwort 401, gleich welcher Pfad und welcher Stand des Schalters.

Dazu:

- **Kein CORS.** Keine Antwort trägt eine Kopfzeile `Access-Control-*`; `OPTIONS` wird abgewiesen.
- **Nichts mit Wirkung über `GET`.** `GET` gilt nur für die zwei Pfade des Katalogs, alles andere ist `POST`.
- **Nichts in der Adresse.** Eine Abfragezeile wird abgewiesen; weder Token noch Eingabe noch Ordner stehen je in der Adresse.
- **`POST` nur mit `Content-Type: application/json`.** Ein Formular einer fremden Seite kann diesen Typ nicht ohne Vorabanfrage senden.
- **Antworten** tragen `Cache-Control: no-store` und `X-Content-Type-Options: nosniff`.

Für `/mcp/*` bleibt die Prüfung, wie sie ist, bis auf die zweite Adresse und `[::1]:<Port>` als `Host` (mcp-server/18). Ob MCP-Clients aus einer Browser-Hülle `Sec-Fetch-Site` senden, ist nicht erhoben.

**Beide Loopback-Adressen (E196).**

- Der Endpunkt bindet `127.0.0.1:<Port>` und `[::1]:<Port>`. Für beide gelten dieselben Regeln für `Host`, `Origin`, Token und Pfad, für `/api/v1` wie für `/mcp/*`.
- Hält ein fremder Prozess eine der zwei Adressen, startet der Endpunkt nicht, meldet `port-in-use` und gibt die andere wieder frei.
- Kennt der Rechner kein IPv6, läuft der Endpunkt nur auf `127.0.0.1` und meldet `running`: Dort kann auch kein fremder Prozess `::1` halten.
- Minimaps eigene Einträge nennen weiter `127.0.0.1` (`src/main/mcp-endpoint/project/mcp-json.ts`).
- Für den ausgelieferten Endpunkt baut das mcp-server/18 als Fehlerticket, das an nichts aus dem Umbau hängt; agenten-zugriff/55 hängt daran und prüft dasselbe für `/api/v1` unter Windows, macOS und Linux (Kriterium 8).

**Ordner des Aufrufs (E198).**

- Ein Aufrufer nennt seinen Ordner in der Kopfzeile `X-Minimap-Folder`. Minimaps eigene MCP-Einträge setzen sie schon (`'X-Minimap-Folder': '${PWD}'`, `src/main/mcp-endpoint/project/mcp-json.ts`), und der Endpunkt liest sie für `/mcp/*` (`FOLDER_HEADER`, `src/main/adapters/mcp-http/http-host.ts`).
- Das Gesicht gibt den Wert unverändert als Ordner des Aufrufs ans Tor und prüft ihn nicht. Er ändert nie die Umgebung des Aufrufers; die kommt aus dem Token.
- Das Tor fragt den Ordner nur für ein Token je Session mit Lauf: Es gilt nur aus seinem Arbeitsordner. Ohne Kopfzeile oder mit einem Ordner außerhalb antwortet das Tor `outside-scope`. So verhält sich das Tor aus Pull Request #351 schon (`GateCall.folder` in `src/main/agent-api/gate.ts`, `inside` in `src/main/agent-api/token-hold.ts`).
- Ein Client-Token braucht die Kopfzeile nicht.
- Kriterien mit einem Token mit Lauf: agenten-zugriff/52, Kriterium 6, und 55, Kriterium 1.

**`minimap serve --http` (E170, E208).**

- Der Befehl schaltet `/api/v1` nur ein, wenn er selbst den Kern startet, und nur für diesen Lauf. Er schreibt die Einstellung nicht.
- Läuft schon ein Kern, ändert er dort nichts. Er sagt das als Wort und endet mit einem Exitcode ungleich 0, damit ein Skript es merkt (E208). `minimap serve` ohne `--http` endet in dieser Lage weiter mit 0 (agenten-zugriff/33). Eine Session, die Minimap gestartet hat, kann HTTP so nie einschalten: Ihr Kern läuft schon.
- Er öffnet den einen Loopback-Endpunkt mit beiden Familien: `/api/v1` und `/mcp/*`, dieses für jeden MCP-Server, dessen Schalter an ist. Er öffnet nie einen Listener im LAN und schaltet Remote Control nicht ein.
- Ist der Port belegt, läuft der Kern mit der lokalen Tür weiter, und HTTP bleibt aus.
- Vorschlag, nicht eigens entschieden: Der Lauf merkt sich „für diesen Lauf an“ neben der Einstellung. Das gilt, bis der Kern endet, auch nach Stoppen und Starten des Endpunkts; `core.status` und die Einstellungen eines später geöffneten Fensters nennen es als Wort. Schaltet der Besitzer `/api/v1` in einem Fenster aus, ist es für den Rest des Laufs aus; die gespeicherte Einstellung bleibt, wie sie war.

**Schalter und Zustände (E171, E202).**

- `/api/v1` hängt nur am eigenen Schalter. `mcpServerMinimap` schaltet weiter `/mcp/minimap` und die lokale Tür (`src/main/app/agent-api-parts.ts:41-43`), nicht `/api/v1` und nicht die Aufrufe eines Geräts (agenten-zugriff/49, Kriterium 1).
- Der Schalter wirkt nur, solange der Endpunkt läuft, wie die Schalter der MCP-Server. Unlesbar gilt er als aus (A28).
- **Stoppen des Endpunkts und Ausschalten des Schalters** nehmen nichts Neues an und lassen jeden begonnenen Aufruf mit seiner echten Antwort enden, längstens bis zu seiner Frist. Auf Neues antwortet `/api/v1` in dieser Zeit und nach dem Ausschalten `server-disabled`; nach dem Stoppen ist der Port zu. Ströme enden mit `server-disabled` als letzter Zeile.
- **„Token erneuern“ berührt `/api/v1` nicht.** Es erneuert das Maschinen-Token (`src/main/mcp-endpoint/endpoint.ts:158-167`), das dort nicht gilt; kein Aufruf und kein Strom von `/api/v1` endet dadurch.
- **Einen Grund `connection-reset` gibt es nicht.** `server-disabled` heißt: Dieser Aufruf lief nicht. Ein Aufruf, der lief, bekommt seine Antwort.
- Hält ein fremder Prozess eine der zwei Adressen, bleibt HTTP aus. Es gibt keinen Ausweichport.
- `core.status` und die Einstellungen nennen den Zustand von `/api/v1` als ein Wort aus der Menge des Endpunkts (`src/shared/mcp/endpoint.ts:39`):

| Endpunkt | Schalter `/api/v1` | `/api/v1` | Wort |
| --- | --- | --- | --- |
| jeder Zustand | aus | läuft der Endpunkt: mit gültigem Token `server-disabled`, sonst 401; läuft er nicht: keine Verbindung | `off` |
| läuft nicht | an | keine Verbindung | `stopped` |
| startet | an | noch keine Antwort | `starting` |
| läuft | an | bedient | `running` |
| eine der zwei Adressen belegt | an | keine; dort antwortet ein fremder Prozess | `port-in-use` |
| anderer Fehler beim Binden | an | keine | `bind-failed` |

**Dauer eines Aufrufs (E197).**

- Der Leerlauf von 15 s beendet eine Verbindung nur, solange auf ihr kein Handler arbeitet und kein Strom offen ist. Der Leerlauf von Node allein trennt auch einen arbeitenden Handler (gemessen: Ein Server mit 1,5 s Leerlauf trennt einen Aufruf, der nach 3 s geantwortet hätte); der Listener setzt ihn deshalb für die Dauer eines Aufrufs aus.
- Jeder Aufruf hat die Frist seiner Operation: `longestWaitMs` des Katalogeintrags, sonst eine Vorgabe. Die lokale Tür rechnet schon so: Ihr Client wartet `longestWaitMs` und 30 s (`doorAnswerWithin` in `src/shared/agent-api/door-connection.ts`, Pull Request #351).
- Läuft die Frist ab, bekommt das Tor das Abbruchsignal, und der Aufrufer bekommt einen geschlossenen Grund. Der Grund sagt nicht, dass nichts gewirkt hat; das Rezept nennt, dass nur lesende Aufrufe ungeprüft wiederholt werden.
- Schließt der Aufrufer die Verbindung, bekommt das Tor das Abbruchsignal wie an der lokalen Tür (`signal` in `OperationRequest`, `src/main/agent-api/gate.ts`). Kein Aufruf über `/api/v1` läuft danach unbemerkt weiter.
- Ein Strom hat keine Frist. Sein Lebenszeichen alle 5 s lässt den Aufrufer eine tote Verbindung erkennen.
- Das Muster des Servers im LAN, nach 6 s mit Status 202 zu antworten und weiterzuarbeiten, gilt für `/api/v1` nicht.
- Kriterium mit einer Operation über 15 s: agenten-zugriff/55, Kriterium 4.

**Grenzwerte.** Startwerte nach A26. Die ersten vom Server von Remote Control übernommen (`src/main/adapters/remote-control/index.ts`, `stream.ts`); der Loopback-Listener hat heute keine. Die Fundstelle jeder Zahl steht in Teil 17 der Erhebung.

| Grenze | Wert | Gilt auf Loopback für | Herkunft |
| --- | --- | --- | --- |
| Rumpf einer Anfrage | 32 768 Bytes, nur mit `Content-Length` | `/api/v1` | Server im LAN |
| Offene Aufrufe und Ströme zugleich | 64 | `/api/v1`; `/mcp/*` zählt nicht mit | Server im LAN |
| davon je Aufrufer | 16 | `/api/v1` | Vorschlag |
| Kopfzeilen einer Anfrage | 5 s | den Listener, also beide Familien | Server im LAN |
| Ganze Anfrage | 10 s | den Listener, also beide Familien | Server im LAN |
| Leerlauf einer Verbindung | 15 s, nur ohne arbeitenden Handler und ohne offenen Strom | Verbindungen von `/api/v1` | Server im LAN; E197 |
| Frist eines Aufrufs | `longestWaitMs` mit 30 s Zuschlag, sonst 30 s | Aufrufe von `/api/v1` | E197; Zahlen Vorschlag, wie die lokale Tür |
| Lebenszeichen im Strom | alle 5 s | Ströme von `/api/v1` | Server im LAN |
| Größe einer Antwort | 4 MiB, darüber `reply-too-large` | Aufrufe von `/api/v1` | Vorschlag, wie das MCP-Gesicht (`MCP_REPLY_MAX_BYTES`) |
| Ungesendete Zeilen je Strom | 1 MiB, darüber `missed` und eine neue Momentaufnahme | Ströme von `/api/v1` | Vorschlag |
| Aufträge je Gerät | 30 je Minute | Aufrufer `device` am Tor | E208 |
| Starts je Gerät | 6 je Minute | Aufrufer `device` am Tor | E208 |

- Die zwei Fristen des Listeners betreffen, wie lange eine Anfrage braucht, bis sie da ist. Die Dauer der Antwort regelt die Frist des Aufrufs.
- Leerlauf und Zahl der Verbindungen gelten nicht für `/mcp/*`: Ein MCP-Strom ohne Ereignis hat kein Lebenszeichen und endete sonst nach 15 s.
- Der Anteil je Aufrufer verhindert, dass ein Aufrufer mit 64 Strömen jeden anderen sperrt.
- Eine Eingabe über 32 768 Bytes geht über die CLI; die lokale Tür nimmt Zeilen bis 8 MiB (`src/shared/agent-api/door-frames.ts:22`).
- Eine Überschreitung der Grenzen einer Anfrage endet mit einem geschlossenen Grund oder dem Ende der Verbindung, bevor das Tor den Aufruf sieht.

**Geräte im LAN.** Dieser ADR trägt die Seite des Tors: wie ein gekoppeltes Gerät als Aufrufer ankommt und was es dort darf. Server, Kopplung, Adressen und Seite trägt ADR `0053` (E208).

- **Im LAN gelten nur Gerätetokens.** Ein Client-Token, ein Token je Session und das Maschinen-Token ergeben außerhalb von Loopback keinen Aufrufer. Der Server im LAN trägt kein `/api/v1`.
- **Remote Control behält seine Adressen (E149).** Dahinter ruft der Server durch das Tor als Aufrufer `device`, mit Register, Journal und Schreibreservierung.
- **Außerhalb des Tors bleiben `/pair`, `/health` und die Seite selbst (E206):** Sie laufen vor der Anmeldung, tragen keine Daten eines Ordners und lösen keine Operation aus. Hinter der Anmeldung ruft kein Weg einen Dienst am Tor vorbei (agenten-zugriff/61, Kriterium 1).
- **Für `device` ist das Tor eine Sicherheitsgrenze, kein Gurt (E167).** Jede Operation der Liste hat einen Test, der sie ohne ihr Recht direkt ruft. Was ein Gerät ohne ein Recht nicht sieht, fehlt schon in der Antwort des Tors und in jedem Rahmen seiner Ströme (agenten-zugriff/53, Kriterium 4).
- **Benannte Folge (E167).** Ein Auftrag in eine freie Terminal-Session geht mit bloßer Kopplung. In einer Session ohne Rückfragen führt er Befehle im Konto des Nutzers aus; davor stehen der Einmalcode der Kopplung und das Gerätetoken. Er zählt als Eingabe des Nutzers, nicht als autonomer Lauf.

*Umgebung eines Geräts (E199).*

- Ein Aufrufer `device` trägt keine eigene Umgebung. Das Tor nimmt sie je Aufruf aus der Session oder dem Projekt, das die Eingabe nennt, bevor es den Handler wählt; der Auflöser aus agenten-zugriff/54 liefert danach die Dienste.
- `sessions.list` und `sessions.watch` antworten einem Gerät ohne Umgebung, aus dem Verzeichnis der Sessions des Profils. So liest die Handyseite heute auch Sessions geschlossener Projekte (`src/main/remote-control/visible-sessions.ts`).
- Lesen geht für alle Sessions des Profils, ohne dass der Kern dafür einen Ordner öffnet (E80).
- Schreiben und starten geht nur in einer Umgebung, die in einem Fenster offen ist; sonst antwortet das Tor `no-window` und stellt nichts zu. Ohne Fenster, auch unter `minimap serve`, liest ein Gerät nur (E148, E203).

*Feste Liste je Gerät (E148, E168, E200).* Sie steht als Daten am Tor und im Ticket agenten-zugriff/49, Kriterium 2. Was nicht darin steht, weist das Tor für `device` ab, mit jedem Recht.

| Recht | Kennungen |
| --- | --- |
| Kopplung | `sessions.list`, `sessions.get`, `sessions.read`, `sessions.watch`, `sessions.timeline`, `sessions.send`, `sessions.steer`, `pullRequests.list`, `pullRequests.inspect`, `remote.screen`, `remote.input` mit einem Auftrag |
| „Zusatzrechte“ | `sessions.answer`, `remote.input` mit Taste oder Text; Strg+C ist eine Taste |
| „Zusatzrechte“ oder „Sessions starten“ | `sessions.interrupt` |
| „Sessions starten“ | `sessions.start` für native Sessions; `remote.projects` (Kennung und Name der offenen Projekte, ohne Pfad); die Operationen der Einträge `native.connection` (Anmeldung des Anbieters) und `native.capabilities` (Fähigkeiten, die die Regeln des Ordners erlauben) aus sessions/81 |

- `pullRequests.inspect` nennt Namen und Zustand der Checks. `pullRequests.workflows` steht in keiner Form in der Liste: Läufe und Protokolle der CI erreichen kein Gerät.
- Von den sieben Einträgen aus sessions/81 stehen fünf nicht in der Liste: `native.discover` (Titel und Auszüge anderer Threads des Kontos), `native.folderFiles`, `native.folderSkills`, `native.runtime` und `native.folders`.
- Pull Requests und was die Liste vor einem Start nennt, liest ein Gerät nur für offene Projekte, wie heute (`src/main/remote-control/pulls.ts`).
- Je Adresse der Handyseite nennt Teil 13 der Erhebung die Kennung und den Beleg am Code.

*Fenster und Gerät in derselben Session (E168, E201).* Fenster und Geräte sind in einer Session derselbe Schreiber, der Besitzer; zwei Geräte ebenso. Das Register führt für sie eine gemeinsame Reservierung. Zwischen ihnen gibt es kein `session-busy`.

Die Tabelle „Halter, Rufender, Operation“ hat zwei Teile. Native Session; Rufender ist das Fenster oder ein Gerät:

| Halter der Reservierung | Auftrag | `sessions.interrupt` | `sessions.answer` |
| --- | --- | --- | --- |
| niemand, die Session ist frei | zugestellt (`sessions.send`); der Besitzer hält danach | geschlossener Grund: kein Lauf | geschlossener Grund: keine Freigabe offen |
| der Besitzer: das Fenster oder ein Gerät, auch ein anderes als der Rufende | gelenkt (`sessions.steer`), wenn der Anbieter lenken kann; sonst vorgemerkt und nach dem Turn zugestellt (`sessions.send`) | unterbricht | die erste Antwort gilt |
| ein `minimap-agent` oder ein `external` | `session-busy`, für `sessions.send` wie für `sessions.steer` | unterbricht und übernimmt die Reservierung | die erste Antwort gilt |

- **Recht des Geräts.** Die Tabelle gilt für ein Gerät nur mit dem Recht der Liste: `sessions.interrupt` mit „Zusatzrechte“ oder „Sessions starten“, `sessions.answer` mit „Zusatzrechte“. Ohne das Recht weist das Tor ab, bevor das Register gefragt wird.
- **Lenken oder vormerken.** Die Seite sendet einen Auftrag; der Handler für `device` ruft `sessions.steer`, wenn der Anbieter lenken kann, sonst `sessions.send`, das vormerkt. Heute weist der Rechner im zweiten Fall ab (`src/main/remote-control/native-chat.ts`); E201 macht daraus Vormerken. Ruft jemand `sessions.steer` für einen Anbieter, der nicht lenken kann, antwortet die Operation mit einem geschlossenen Grund (agent-harness/11, Kriterium 2).
- **Unbeaufsichtigter Lauf.** Ein Gerät lenkt nie in einen unbeaufsichtigten Lauf (agenten-zugriff/61, Kriterium 2). Sein Auftrag wird dort mit einem geschlossenen Grund abgewiesen und nicht vorgemerkt, wie heute (`optionsFor` in `src/main/remote-control/native-chat.ts`).
- **Veralteter Stand.** Ein Auftrag vom Gerät trägt die Folgenummer, die die Seite zuletzt gelesen hat (`sequence` in `src/shared/remote/index.ts`), auch wenn er gelenkt wird. Die Kennung des Laufs sieht ein Gerät mit bloßer Kopplung nicht; der Handler für `device` prüft die Folgenummer und setzt die Kennung des laufenden Laufs selbst ein, wie heute (`send` in `src/main/remote-control/native-chat.ts`). Stimmt die Folgenummer nicht mehr, weil Fenster oder ein zweites Gerät dazwischen geschrieben haben, antwortet die Operation mit ihrem geschlossenen Grund für einen veralteten Stand und stellt nichts zu (agent-harness/11, Kriterium 5). Das ist nie `session-busy`: Der Rufende liest neu und sendet wieder. Unterbrechen und Antworten tragen die Kennung des Laufs, die die Seite mit ihrem Recht sieht.
- **Lenken und Antworten nehmen keine eigene Reservierung.** Lenken wirkt auf den Lauf des Besitzers, eine Antwort auf die offene Freigabe. Wer Freigaben beantworten darf, sagt E99.
- **Andere Rufende.** Für `minimap-agent` und `external` als Rufende gilt A24 unverändert: `session-busy`, solange ein anderer hält.

Terminal-Session; Rufender ist ein Gerät über `remote.input`:

| Lage im Terminal | Auftrag | Taste oder Text |
| --- | --- | --- |
| frei, die leere Eingabe ist erkannt | geschrieben | geschrieben |
| in der Eingabe steht ein Entwurf, oder der Kern erkennt die Eingabe nicht | geschlossener Grund, nichts geschrieben | geschrieben, solange die Fassung des Bildschirms stimmt |
| ein Lauf arbeitet | geschlossener Grund: nicht frei | geschrieben; Strg+C gilt dem Lauf |
| der Nutzer am Fenster oder ein zweites Gerät hat seit dem Lesen geschrieben | geschlossener Grund: Fassung veraltet | geschlossener Grund: Fassung veraltet |
| ein Auftrag des Besitzers wird gerade getippt, vom Fenster oder von einem anderen Gerät (zwischen Einfügen und Enter) | geschlossener Grund: Fassung veraltet | geschlossener Grund: Fassung veraltet |
| Anbieter, dessen Eingabe der Kern nicht erkennt (E205) | geschlossener Grund | geschrieben |

- Ein Auftrag verlangt die Kopplung, Taste und Text „Zusatzrechte“.
- **Kein `session-busy` in dieser Tabelle.** Am Tor tippen nur ein Aufrufer `owner` über `sessions.typePrompt` (E194, E211; einen gespeicherten Aufrufer gibt es nicht, ein eingereihter Auftrag bleibt nach einem Neustart zurückgehalten, bis der Mensch zustellt, E216) und Geräte über `remote.input` einen Auftrag in ein Terminal. Beide sind derselbe Schreiber (E201).
- **Während ein Auftrag getippt wird.** Heute antwortet der Rechner einem Gerät in dieser Lage `busy` (`exclusively` in `src/main/remote-control/terminal.ts`). Der Entwurf antwortet mit dem Grund für eine veraltete Fassung, schreibt nichts und merkt nichts vor: `remote.input` schreibt nur gegen den Bildschirm, den das Gerät gelesen hat. Tasten des Nutzers am Fenster werden in derselben Lage vorgemerkt (E204). Das ist ein Vorschlag, siehe „Offen“.
- Die Erkennung der Eingabe ist Daten je Anbieter (E205). Bis sessions/94 erkennt der Kern nur die Eingabe von Claude Code; für jeden anderen Anbieter antwortet der Auftrag ins Terminal mit einem geschlossenen Grund.
- Kriterien mit erwartetem Ergebnis je Zeile: agenten-zugriff/60, Kriterium 5, und 61, Kriterien 4 und 5. Das Register für die gemeinsame Reservierung: sessions/71, Kriterien 2 und 3; agent-harness/11, Kriterium 4.

*Grenze je Gerät (E208).* Je Gerät nimmt das Tor in einer Minute höchstens 30 Aufträge und 6 Starts an. Darüber weist es mit einem geschlossenen Grund ab und stellt nichts zu (agenten-zugriff/49, Kriterium 7).

*Sichtbarkeit (E203).*

- Je Gerät zeigt Minimap „zuletzt gesehen“, auch für lesende Aufrufe: nur den Zeitpunkt, keine Zeile im Protokoll (agenten-zugriff/62, Kriterium 4).
- Remote Control läuft, solange der Kern lebt und sein Schalter an ist, auch nachdem das letzte Fenster geschlossen ist. Ohne Fenster liest ein Gerät nur.

*Gerätebestand (E169, E207, E208).*

- Er liegt im Profil und wird beim Start und bei jedem Einschalten gegen das Journal der Erteilungen abgeglichen. Es gilt der Stand aus der Folge der Zeilen je Gerät.
- Ein Eintrag ohne Zeile seiner Kopplung gilt nicht. Ein Recht ohne Zeile seiner Erteilung gilt als aus (E208).
- Widerruf und Entzug gewinnen immer über eine ältere Zeile (E207): Ein widerrufenes Gerät und ein entzogenes Recht gelten nicht, auch wenn der Bestand sie wieder nennt.
- Die Frist ist beim Lesen auf 90 Tage ab der Kopplung begrenzt. Der Abgleich liest auch die gedrehten Dateien des Journals.
- **Umzug (E187).** Nach dem Umzug ins Profil wird jedes Gerät einmal neu gekoppelt; alte Einträge werden nicht ins Journal übernommen.

*Protokoll und Zertifikat (E188).*

- Handlungen eines Geräts mit Wirkung stehen in einem eigenen Protokoll, nie ihr Inhalt.
- Wechselt das Zertifikat von Remote Control, ohne dass Minimap es erneuert hat, startet der Server erst nach der Bestätigung des Besitzers. Fehlt der gespeicherte Fingerabdruck, während der Bestand Geräte nennt, gilt das ebenso (A28).

*Grenzwerte des Servers im LAN* bleiben, wie sie sind: dieselben Zahlen wie oben, dazu 5 s für den TLS-Handschlag, fünf Fehlversuche je Einladung und 90 Tage je Kopplung (ADR `0053`). Der Server zählt seine 64 Verbindungen vor der Anmeldung; agenten-zugriff/58, Kriterium 5, begrenzt sie je Absender.

**Warum.** HTTP ist der Weg, den jedes Skript und jede Sprache ohne Minimaps CLI spricht. Ein Listener hält Prüfungen, Zustand und Schalter an einer Stelle. Dieselbe Hülle wie die CLI hält den Leitsatz, dass ein Gesicht keinen eigenen Code neben dem Katalog braucht (E97). Die Rechte bleiben am Tor: HTTP bringt keinen Aufrufer, den es nicht schon gibt. Gegen Browser trägt vor allem, dass die Anmeldung nur eine Kopfzeile ist, die keine fremde Seite setzen kann; die übrigen Regeln schließen die Wege, auf denen ein Browser ohne `Origin` anfragt. Frist und Abbruchsignal halten den zweiten Leitsatz: Dieselbe Operation endet über HTTP wie über die CLI, auch wenn sie länger als der Leerlauf braucht.

**Verworfen.**

- **Eigener Server neben dem MCP-Endpunkt:** zweiter Port, zweiter Schalter, zweite Kopie der Prüfungen.
- **Server-Sent Events für Ströme:** `EventSource` setzt keine `Authorization`-Kopfzeile; die Tür und die CLI sprechen schon Zeilen-JSON.
- **Das Maschinen-Token als Anmeldung:** Es liegt im Klartext auf der Platte und in der Umgebung jeder Session und ergibt keinen Aufrufer.
- **HTTP ab Werk an:** Ein offener Port ohne Wunsch des Nutzers widerspricht der Zurückhaltung aus `PRODUCT.md`.
- **Ein Ausweichport bei belegtem Port:** Feste Einträge wie `.mcp.json` und jedes Skript kennten ihn nicht.
- **`/api/v1` am Server im LAN:** Die Handyseite kommt aus demselben Build wie der Server; ihre Adressen bleiben (E149).
- **Leerlauf und Zahl der Verbindungen für den ganzen Listener:** bräche MCP-Ströme ohne Ereignis.
- **`serve --http` schaltet einen laufenden Kern um:** Ein Schalter, der Rechte trägt, ginge dann über ein Argument an, das jeder Prozess im Konto setzen kann.
- **Nur `127.0.0.1` binden und `localhost` als `Host` erlauben:** Ein fremder Prozess auf `[::1]:<Port>` bekäme das Token eines Skripts, das `localhost` schreibt (E196).
- **Begonnene Aufrufe beim Stoppen trennen, mit einem Grund `connection-reset`:** Der Aufrufer wüsste nicht, ob ein schreibender Aufruf gewirkt hat (E202).
- **Status 202 nach einigen Sekunden, wie der Server im LAN:** Ein Skript bräuchte einen zweiten Aufruf für das Ergebnis; die CLI kennt das Muster nicht (E197).
- **Den Ordner im Rumpf oder in der Adresse:** Der Rumpf ist die Eingabe der Operation, und in der Adresse steht nichts (E198).

**Folgen.**

- In [ADR 0024](0024-ein-vertrag-ueber-jede-verbindung-kein-daemon.md) gilt „Kein TCP im ausgelieferten Build“ für Loopback nicht mehr, über den Nachtrag zum MCP-Endpunkt hinaus auch für `/api/v1`. „Fernzugriff bleibt kein Ziel“ gilt für diesen Listener weiter; den Fernzugriff regelt ADR `0053`.
- Der Port `McpHttpHost` wird ein Host mit Familien; der MCP-Teil bleibt dahinter unverändert.
- Wer den Endpunkt für HTTP startet, öffnet damit auch `/mcp/*` für jeden MCP-Server, dessen Schalter an ist; die drei Schalter sind ab Werk an. Dort genügt das Maschinen-Token, das im Klartext auf der Platte und in der Umgebung jedes Terminals liegt.
- Loopback hat keinen Nachweis, wer antwortet. Läuft der Endpunkt, hält er beide Adressen, und kein fremder Prozess antwortet unter `localhost`. Läuft er nicht, kann ein fremder Prozess den Port halten; ein Skript, das nicht prüft, schickt sein Token an ihn. Das Rezept nennt die Regel: erst `minimap core status` über die lokale Tür, dann das Token. Ein Token, das so verloren ging, wird widerrufen.
- Ein Token in der Befehlszeile lesen andere Benutzer des Rechners in der Prozessliste. Das Rezept zeigt deshalb kein Beispiel mit dem Token in der Befehlszeile (agenten-zugriff/57, Kriterium 2).
- **Grenze des Abgleichs (E207).** Journal und Bestand liegen im selben Profil. Der Abgleich macht einen einzelnen fremden Eintrag unwirksam und sichtbar. Vor einem Prozess im Konto, der Bestand und Journal zusammen fälscht, schützt er nicht (E84).
- **Grenze des Schutzes für das Zertifikat.** Die Bestätigung aus E188 erkennt einen Tausch, nicht das Lesen des Schlüssels: Wer `~/.minimap-remote/local.pem` lesen kann, braucht keinen Tausch, um mit einer Stellung im Netz ein Gerätetoken mitzulesen. Fingerabdruck und Zertifikat liegen im selben Konto; ein Prozess dort kann beide ändern (E84). Zwei Profile eines Kontos teilen `local.pem`, der Fingerabdruck liegt je Profil: Erneuert ein Profil das Zertifikat, fragt das andere beim nächsten Einschalten nach (agenten-zugriff/63, Kriterien 4 bis 6).
- Lesende Aufrufe eines Geräts stehen in keinem Protokoll. Ein gestohlenes Token, das nur liest, zeigt sich allein an „zuletzt gesehen“ (E203).
- Schritt 11 trägt A28 für den Bestand, das Protokoll und den Fingerabdruck (agenten-zugriff/59, 62 und 63).

**Offen.** Der Nutzer hat entschieden, was die erste Fassung hier als Vorschlag führte: den Exitcode von `serve --http`, „ein Recht ohne Zeile gilt als aus“, die Grenze je Gerät und die Aufteilung der zwei ADRs (E208); die Ausnahmen `/pair`, `/health` und die Seite (E206); was mit begonnenen Aufrufen geschieht (E197, E202). Als Vorschlag des Entwurfs, vom Nutzer nicht eigens entschieden, stehen noch:

- **Namen und Klassen der neuen Gründe:** für die abgelaufene Frist, „Rumpf zu groß“, „zu viele Aufrufe“ und die Grenze je Gerät. Der Grund für die abgelaufene Frist soll eine Klasse bekommen, deren Status ein Werkzeug nicht von selbst wiederholt. Für einen Aufruf in einen Ordner ohne Fenster nennt der Entwurf `no-window`; in Pull Request #351 ist das kein allgemeiner Grund des Tors.
- **Zahlen ohne Entscheidung** (Startwerte nach A26): 16 offene Aufrufe je Aufrufer; 30 s Zuschlag und 30 s Vorgabe für die Frist; 4 MiB je Antwort; 1 MiB ungesendeter Zeilen je Strom; 8 Verbindungen je Absender am Server im LAN. „Privat“ bleibt für den Server im LAN, was RFC 1918 nennt.
- **Der Schlüssel der Einstellung** für `/api/v1` (Vorschlag: `agentApiHttp`) und die sechs Wörter des Zustands.
- **`serve --http` und ein später geöffnetes Fenster:** der letzte Punkt im Abschnitt zu `serve --http`.
- **Ende des Kerns:** Es zählt für `/api/v1` wie ein Stoppen des Endpunkts. Begonnene Aufrufe enden mit ihrer Antwort, längstens bis zu ihrer Frist, Ströme mit `server-disabled`.
- **Abbruch der Verbindung im LAN:** Ein begonnener Auftrag der Handyseite läuft weiter, und die Reservierung fällt mit dem Handler (agenten-zugriff/61, Kriterium 6). E197 gilt für `/api/v1`.
- **Der Name `remote.projects`** für die offenen Projekte. E200 nennt den Inhalt, sessions/81 hat keinen Eintrag dafür.
- **Drei Angaben der heutigen Handyseite ohne Kennung in der Liste** (agenten-zugriff/53, Kriterium 6): die Sessions eines Pull Requests, Name und Spalte der Tickets in der Ansicht eines Pull Requests, und ob ein Start einen neuen Worktree anlegen kann. Vorschlag: Die ersten zwei werden Felder der Antwort von `pullRequests.inspect`, die dritte ein Feld von `remote.projects`; keine bringt einen Pfad.
- **Was ein Start vom Gerät anlegt:** Er kann heute einen neuen Worktree anlegen und die Session mit einem Pull Request verknüpfen. Vorschlag: Beides sind Eingaben von `sessions.start`, keine eigenen Operationen der Liste.
- **Pull Requests nur für offene Projekte:** wie heute; E199 nennt nur Sessions.
- **Reservierung:** dass Lenken und Antworten keine eigene nehmen.
- **Vorgemerkter Auftrag eines Geräts** (dritte Prüfung, B5): ob er noch zugestellt wird, wenn das Gerät inzwischen entfernt ist, sein Recht verloren hat oder das Fenster der Umgebung geschlossen ist, und ob die Folgenummer bei der Annahme oder beim Zustellen geprüft wird. Ein Auftrag in einen unbeaufsichtigten Lauf wird abgewiesen, wie heute.
- **Eingabe eines Geräts, während ein Auftrag in dasselbe Terminal getippt wird:** Heute bekommt das Gerät `busy`. E201 schließt `session-busy` zwischen Fenster und Geräten aus, E204 merkt Tasten am Fenster in dieser Lage vor. Der Entwurf weist mit dem Grund für eine veraltete Fassung ab; die andere Lösung wäre, auch die Eingabe des Geräts vorzumerken, obwohl es den Bildschirm nach dem Enter nicht gesehen hat.
- **Entwurf in der Eingabe eines Terminals:** Der Auftrag vom Gerät wird abgewiesen, wie heute (`apply` in `src/main/remote-control/terminal.ts`). Der Plan sagt im Abschnitt „Session-Kern“ noch, das Gerät warte.
- **Anfänge eines Auftrags als Daten je Anbieter** (`!`, `/` und `#` für Claude Code), neben der Erkennung der Eingabe (sessions/94).
- **„Zuletzt gesehen“:** wo der Zeitpunkt liegt und wie oft er gespeichert wird; ob `core.status` nennt, dass Remote Control ohne Fenster läuft.
