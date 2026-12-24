# Einordnung F: HTTP als Gesicht und Remote Control auf dem Katalog

Zuarbeit für agenten-zugriff/51 (Schritt 11 des Plans `.scratch/architecture/specs/zielarchitektur.md`). Teil 1 bis 4 sind Fakten aus dem Code, Teil 5 bis 9 sind ein **Vorschlag**, über den ein Mensch entscheidet. Teil 11 bis 18 führen die Erhebung nach den Entscheidungen E148 bis E150 und E167 bis E171 und nach der ersten Prüfung nach.

- Stand: Worktree `feature-zielarchitektur-umbau-tickets`, Commit `8b1e8e39f`. Fundstellen als `Datei:Zeile` in diesem Stand.
- PR #351 (`origin/feature/ein-server-minimap`, `3e7f36104`) ist nur an zwei Dateien angesehen (Teil 3).
- Was nicht gelesen ist, steht in Teil 10.
- Nachgeführt am 24. Dezember 2026 auf `f0bb7a073`. Teil 1 bis 10 stehen, wie sie waren; was davon überholt ist, nennt Teil 11. Fundstellen mit `PR:` meinen Pull Request #358 (`origin/feature/remote-control-ausbauen`, `484a08d3a`).

## Kurzfassung

1. Remote Control ruft heute nichts durch das Tor. Es ist ein eigener HTTPS-Server im privaten Netz (Port 47831) mit sechs fachlichen Routen, einem eigenen Gerätebestand unter `~/.minimap-remote/` und eigenen Prüfungen.
2. Der Plan beschreibt den Ist-Stand an drei Stellen anders, als der Code ist. Jede braucht eine Entscheidung:
   - `/prompt` schreibt auch in eine **Terminal-Session**, und zwar ohne den Schalter je Gerät. E92 sagt „nur mit `control`, wie heute“.
   - Das Gerät liest den **Bildschirm** eines Terminals. E100 nennt den Bildschirm fensterprivat.
   - Es gibt keine Route, die eine Session **startet** oder einen nativen Lauf **unterbricht**. `sessions.start` und `sessions.interrupt` wären neue Rechte für ein Gerät, keine Abbildung.
3. Für HTTP auf Loopback ist fast alles da: der Listener auf `127.0.0.1:47615` mit Prüfung von `Host` und `Origin`, die Erkennung des Aufrufers aus Client-Token oder Token je Session, die Hülle der Tür. Es fehlen die Pfadfamilie, die Ströme (agenten-zugriff/38) und der Schalter.
4. Empfehlung in einem Satz: **ein** HTTP-Gesicht als reine Funktion (`Anfrage → Tor → Antwort`), eingehängt an zwei Listenern: am bestehenden Loopback-Endpunkt mit Client-Token und am Remote-Control-Server mit Gerätetoken und fester Liste.

## 1. Remote Control heute

### 1.1 Server und Netz

| Punkt | Ist | Fundstelle |
| --- | --- | --- |
| Protokoll | HTTPS, `minVersion: 'TLSv1.2'`; Fristen 10 s Anfrage, 5 s Kopfzeilen, 5 s Handschlag; Leerlauf 15 s | `src/main/adapters/remote-control/index.ts:170-177` |
| Port | 47831, fest | `index.ts:156` |
| Bindung | genau **eine** private IPv4-Adresse des Rechners, nie `0.0.0.0` | `index.ts:187`, `identity.ts:12-25` |
| „Privat“ | nur `10.`, `192.168.`, `172.16–31.`; kein IPv6, kein `100.64/10`, kein Link-Local; virtuelle Adapter zuletzt | `identity.ts:8-10`, `identity.ts:19-22` |
| Zertifikat | eigenes `cert.pem` und `key.pem` in `~/.minimap-remote/`, sonst selbstsigniert (RSA 2048, SAN mit der IP) in `local.pem`, Datei 0600; Gültigkeit 365 Tage (Vorgabe von `selfsigned`) | `identity.ts:27-57` |
| Absender | `remoteAddress` muss `127.0.0.1` oder privat sein | `index.ts:122-123` |
| `Host` | muss genau `<gebundene IP>:<Port>` sein; das schließt DNS-Rebinding aus | `index.ts:124`, `index.ts:137` |
| `Origin` | **nur bei POST** geprüft: genau `https://<IP>:<Port>` | `index.ts:125` |
| CORS | kein `Access-Control-*`, nirgends | `index.ts:28-40` |
| Kopfzeilen der Antwort | `Cache-Control: no-store`, `nosniff`, `Referrer-Policy: no-referrer`, strenge CSP (`default-src 'none'`, `connect-src 'self'`, `frame-ancestors 'none'`) | `index.ts:30-37` |
| Grenzen | Rumpf höchstens 32 768 Byte mit `Content-Length`; 64 Verbindungen | `index.ts:19-21`, `index.ts:176` |
| Einschalten | nur aus dem Fenster, je Lauf der App neu; der Zustand liegt im Speicher (`slot`), nicht in den Einstellungen | `src/main/ipc/routes/remote-control.ts:292-345`, `src/shared/contract/native.ts:120-123`, `src/renderer/src/components/sessions/RemoteControl.vue:42` (Abfrage des Stands: `:25`) |
| Zweiter Einstieg | Paketprobe `--test-remote-control`: ein eigenes kleines Fenster, das `RemoteChat` selbst erfüllt (eine Testsession, kein Projekt) und `remoteHost` ruft | `src/main/index.ts:35-36`, `src/main/app/test-remote-control.ts:9-45` |
| Ohne Fenster | nicht verdrahtet (`headless.ts` nennt weder Remote Control noch Tür noch Endpunkt) | `src/main/app/headless.ts` (Suche ohne Treffer) |

### 1.2 Routen

Jede Anfrage geht zuerst durch `trusted()` und `chat.current()` (`index.ts:138`), sonst 403.

| Route | Was sie tut | Ruf in den Kern | Anmeldung | Fenster nötig |
| --- | --- | --- | --- | --- |
| `HEAD /health` | Selbsttest vor dem QR-Code | – | keine | nein |
| `GET /`, `/phone.js`, `/manifest.webmanifest`, `/worker.js`, `/icon-192.png`, `/icon-512.png` | Seite, Skript, PWA-Teile | – | keine | nein |
| `POST /pair` | tauscht den Einmalcode gegen ein Gerätetoken (Klartext als `text/plain`) | `devices.exchange` (`identity.ts:116-129`) | Einmalcode als `Bearer` | nein |
| `GET /sessions` | Liste aller sichtbaren Sessions aller offenen Projekte | `chat.list()` → `sessions.overview.list(root)` und `list.environmentList(root)` (`remote-control.ts:211-229`) | Gerätetoken | **ja**: nur Umgebungen mit offener Seite (`remote-control.ts:178`) |
| `GET /chat/<id>` (nativ) | Status, letzte 12 Beiträge (4 000 / 16 000 Zeichen), `sequence`, `writable`, offene Anfragen | `nativeAccess.read` (`remote-control.ts:106-117`) | Gerätetoken; `requests` nur mit Schalter (`index.ts:88`) | ja (über `live()`) |
| `GET /chat/<id>` (Terminal) | **Bildschirm** mit Schreibmarke, sonst die letzten Nachrichten | `connection.screen()` (`remote-terminal.ts:52-61`) | Gerätetoken, **ohne** Schalter | ja: das Fenster muss das Terminal besitzen (`remote-terminal.ts:37-44`) |
| `GET /events/` und `/events/<id>` | SSE, meldet nur „geändert“ | `item.subscribe`, `terminals.observeOutput`, `overview.onChanged`, `list.onListed` (`remote-control.ts:257-276`) | Gerätetoken; endet, wenn Token oder Schalter sich ändern (`index.ts:79-80`) | ja |
| `POST /prompt` (nativ, frei) | neuer Lauf in einer **bestehenden** nativen Session | `startNative(item, …)` (`remote-control.ts:151-164`) | Gerätetoken, **kein** Schalter (`index.ts:108-118`) | ja |
| `POST /prompt` (nativ, läuft) | Nachricht in den laufenden Lauf | `item.steer({ sessionId, runId, text })` (`remote-control.ts:150`) | Gerätetoken, kein Schalter | ja |
| `POST /prompt` (Terminal) | Text in die leere Eingabe von Claude Code, mit Prüfung vor Enter | `deliverPrompt` → `connection.write` (`remote-terminal.ts:99-130`) | Gerätetoken, **kein** Schalter | ja |
| `POST /action` `approve`, `deny`, `reply` | Freigabe oder Antwort auf eine Rückfrage | `item.answer(…)` (`remote-control.ts:118-141`) | Gerätetoken **und** Schalter, sonst 403 (`index.ts:103-104`) | ja |
| `POST /action` `key`, `type` | Taste oder Text in ein Terminal | `connection.write(keys[…])`, `bracketedPaste` (`remote-terminal.ts:106`, `122-126`) | Gerätetoken und Schalter | ja |

Dazu:

- **Kein Start, kein Abbruch nativ.** `startNative` startet einen Lauf in einer vorhandenen Session (`src/main/ipc/routes/start-native.ts:8-41`), keine neue Session. Abbrechen geht nur als Taste `interrupt` (Strg+C) in einem Terminal, mit Schalter.
- **Vorbedingung `sequence`.** `/prompt` und `/action` tragen die zuletzt gelesene Fassung; passt sie nicht mehr, antwortet der Server 409 (`remote-control.ts:73-83`, `144-147`; `remote-terminal.ts:63-97`).
- **Regel für Optionen.** Das Gerät wählt nie Modell oder Profil. Der erste Auftrag und der erste nach einem unbeaufsichtigten Profil laufen im Lesemodus, sonst gelten Modell, Aufwand und Profil des letzten Laufs (`remote-control.ts:30-54`).
- **Kennungen.** Das Handy sieht je Session eine zufällige UUID, die nur für die Dauer der Freigabe gilt (`remote-control.ts:196-201`), nie die Kennung des Anbieters.
- **Schreibschutz.** Im Terminal reserviert `terminals.beginPrompt` / `endPrompt` (`remote-terminal.ts:101`, `119`); nativ entscheidet `writable()` (`remote-control.ts:99-104`). Ein Register dafür an einer Stelle gibt es nicht.

### 1.3 Kopplung und Gerätetoken (`identity.ts`)

| Punkt | Ist | Fundstelle |
| --- | --- | --- |
| Einmalcode | 16 Zufallsbytes als Hex (128 Bit), 30 Minuten, einmal verwendbar; entsteht beim Start, wenn kein Gerät gekoppelt ist, sonst über „Weiteres Gerät koppeln“ | `identity.ts:84-88`, `118` |
| Weg des Codes | QR-Code mit `https://<IP>:47831/#<Code>`; die Seite liest das Fragment und löscht es aus der Adresse | `RemotePanel.vue:16`, `page.ts:206-208` |
| Vergleich des Codes | `input !== invitation()`, nicht in fester Zeit | `identity.ts:117` |
| Versuche | **keine Grenze**, kein Zähler, kein Protokoll | `index.ts:69-74` |
| Gerätetoken | 32 Zufallsbytes als Hex (64 Zeichen); der Server hält nur `sha256` | `identity.ts:119-125` |
| Ablage am Rechner | `~/.minimap-remote/<sha256('minimap-app:' + Profil)>.json`, 0600, Liste aus `{ id, name, control, hash, until }` | `identity.ts:62-72`, `remote-control.ts:251` |
| Ablage am Handy | `localStorage` unter `minimap-<scope>` | `page.ts:178`, `191` |
| Ablauf | 90 Tage ab Kopplung, fest; keine Verlängerung, kein „zuletzt benutzt“ | `identity.ts:125`, `81` |
| Höchstzahl | 16 aktive Geräte | `identity.ts:117` |
| Schalter | `control: false` bei der Kopplung; das Fenster setzt ihn je Gerät; er gilt ohne Frist bis zum Ablauf des Tokens | `identity.ts:123`, `130-136` |
| Widerruf | je Gerät (`manage(id)`), alle (`forget()`), Pause (Server aus, Kopplungen bleiben) | `identity.ts:130-140`, `remote-control.ts:316-326` |
| Reihenfolge beim Widerruf | **erst die Datei, dann der Speicher** (`phones = next` nach dem Schreiben). Scheitert das Schreiben, gilt das Gerät in diesem Lauf weiter | `identity.ts:90-103` |
| Bindung | an das Profil, an **keinen** Ordner: alle offenen Projekte | `docs/remote-control.md:3` |
| Erkennung am Server | `Authorization: Bearer <32–64 Hex>` | `index.ts:141` |

### 1.4 Ströme zum Gerät

- **SSE von Hand**, ohne Daten: `data: changed` nach 120 ms Bündelung, alle 5 s ein Kommentar als Lebenszeichen; bei jedem Senden prüft der Strom Token und Schalter neu (`stream.ts:5-32`).
- Die Seite liest den Strom **nicht** mit `EventSource` (das kann keine `Authorization`-Kopfzeile), sondern mit `fetch` und einem eigenen Leser (`phone-controls.ts:46-74`).
- Nach jeder Meldung holt die Seite den Stand neu (`/sessions` oder `/chat/<id>`), dazu alle 15 s, ohne Strom alle 2,5 s (`page.ts:131-177`).
- Kein WebSocket.

## 2. MCP über HTTP heute

| Punkt | Ist | Fundstelle |
| --- | --- | --- |
| Adresse | `127.0.0.1`, exklusiv gebunden; Port 47615, einstellbar 1024–65535 | `src/shared/mcp/endpoint.ts:8-12`, `src/main/adapters/mcp-http/http-host.ts:89` |
| Schalter | Endpunkt ab Werk aus (`mcpEndpointAutoStart: false`), Start von Hand oder mit der App; je Server ein Schalter (`mcpServerMinimap` ab Werk an) | `src/shared/settings.ts:290-314`, `src/main/mcp-endpoint/switch.ts:24-46` |
| Pfade | `/mcp/extensions`, `/mcp/inbox`, `/mcp/minimap`; der Pfad muss **genau** passen | `endpoint.ts:32-36`, `78-81` |
| Prüfung je Anfrage | 1. `Host` ist `127.0.0.1:<Port>` oder `localhost:<Port>`; 2. **jeder** `Origin` wird abgewiesen; 3. Maschinen-Token als `Bearer`, Vergleich über `sha256` und `timingSafeEqual`; 4. Pfad | `src/main/mcp-endpoint/guard.ts:18-39`, `endpoint.ts:68-72` |
| Maschinen-Token | `mm_` + 32 Bytes base64url; **Klartext** in einer Datei 0600 in den Nutzerdaten; steht als `MINIMAP_MCP_TOKEN` in der Umgebung jedes Terminals und jeder Session | `src/main/mcp-endpoint/endpoint.ts:28`, `110-121`, `225-228`; `src/main/adapters/mcp-http/token-file.ts` |
| Aufrufer | Das Maschinen-Token ergibt **nie** einen Aufrufer. Dazu kommt `X-Minimap-Agent` (Token je Session → `minimap-agent`) oder `X-Minimap-Client` (Client-Token → `external`); das Token je Session hat Vorrang | `http-host.ts:128-137`, `src/main/agent-api/callers.ts:47-63` |
| Ordner | kommt aus dem Token; `X-Minimap-Folder` ändert ihn nicht | `callers.ts:10-11` |
| Tor | `minimapMcpServer.call` → `gate.answer({ operation, caller, input })` | `src/main/agent-api/mcp-server.ts:27-36` |
| Abweisung | Status und `{ reason }`, nie ein CORS-Header | `http-host.ts:70-73`, `endpoint.ts:50-56` |
| Transport | je MCP-Sitzung ein `StreamableHTTPServerTransport` des SDK; `handle()` gibt nach `admit` **alles** an das SDK | `http-host.ts:155`, `178-202` |
| Leerlauf | Sitzung endet nach 30 Minuten ohne Anfrage und Strom | `endpoint.ts:18` |

Was das für ein HTTP-Gesicht heißt: `admit` und der Port `McpHttpHost` kennen nur MCP-Server (`McpAdmission = { server, handler }`, `src/main/ports/mcp-endpoint.ts:103`). Eine zweite Pfadfamilie am selben Listener ändert Port, Prüfung und Adapter.

## 3. Die lokale Tür

| Punkt | Ist | Fundstelle |
| --- | --- | --- |
| Transport | Windows: benannte Pipe `\\.\pipe\minimap-agent-api-<uuid>` mit Zugriffsliste nur für das eigene Konto (das Verbot für NETWORK nennt ADR `0024`, Zeile 125; `pipe-access.ts` ist nicht gelesen); macOS, Linux: Socket 0600 in einem Ordner 0700 | `src/main/adapters/agent-api-door/host.ts:5-10`, `74-77` |
| Adresse finden | Datei `agent-api/door.json` (0600) in den Nutzerdaten oder `MINIMAP_AGENT_DOOR` | `src/shared/agent-api/door-frames.ts:19`, `src/main/adapters/agent-api-door/client.ts:95-102` |
| Rahmen | je Zeile ein JSON, je Anfrage eine Zeile Antwort; höchstens 8 MiB je Zeile | `src/main/adapters/pipe-lines.ts:1-4`, `door-frames.ts:22` |
| Anfrage | `{ apiVersion, operation, input, tokens: { agent?, client? }, folder? }` | `door-frames.ts:39-45` |
| Antwort | `{ apiVersion, ok: true, result, text?, images? }` oder `{ apiVersion, ok: false, reason }` | `door-frames.ts:65-75` |
| Fassung | andere Hauptnummer → `api-version-mismatch`, vor allem anderen | `door-frames.ts:54-60` |
| Ablauf | Rahmen lesen → Aufrufer aus den Tokens (`callerOfTokens`, Weg `cli`) → `gate.answer` → `doorReplyOf` | `src/main/agent-api/door.ts:24-35`, `src/main/app/agent-door-parts.ts:48-51` |
| CLI | liest Tokens aus der Umgebung, baut `doorRequest`, eine Verbindung je Aufruf, 30 s Frist; `--json` gibt nur die Hülle aus; Exitcode aus der Klasse des Grundes | `src/main/app/minimap-cli.ts:84-94`, `client.ts:19`, `60-85`, `src/shared/agent-api/define-operation.ts:53-63` |
| Schalter | `mcpServerMinimap` aus → jede Antwort der Tür ist `server-disabled` | `src/main/app/agent-api-parts.ts:41-43` |
| Ströme | **gibt es nicht**: eine Zeile hin, eine zurück. PR #351 bringt einen Rahmen `list` mit Warten (`known`), `detail?` in der Hülle und ein Abbruchsignal, aber keinen Strom; den bringt agenten-zugriff/38 | PR #351: `door-frames.ts`, `door.ts` |

**Was ein HTTP-Gesicht wiederverwenden kann, ohne Änderung:**

- `callerOfTokens(parts, { agentToken, clientToken }, connection)` (`callers.ts:47-63`): derselbe Aufrufer wie an Tür und MCP.
- `gate.answer(…)` und `doorReplyOf(answer)` (`door-frames.ts:98-109`): dieselbe Hülle, dieselbe Obergrenze `reply-too-large`.
- `reasonClass` (`define-operation.ts:56-63`): heute Exitcode, für HTTP der Status.
- `hostAllowed` und die Regel „jeder `Origin` fällt heraus“ (`guard.ts:31-34`).
- Die Rahmen des Stroms aus agenten-zugriff/38 (Momentaufnahme mit `seq`, Änderungen, `missed`), sobald es sie gibt.

Nicht wiederverwendbar ist der Zeilen-Transport selbst (`pipe-lines.ts`): Er ist an `node:net` gebunden.

## 4. Tokens

| | Client-Token | Token je Session | Maschinen-Token | Gerätetoken |
| --- | --- | --- | --- | --- |
| Form | `mmc_` + 43 Zeichen base64url | `mma_` + 43 Zeichen | `mm_` + 43 Zeichen | 64 Hex-Zeichen |
| Fundstelle | `src/shared/agent-api/caller-tokens.ts:27-42` | ebenda | `src/shared/mcp/endpoint.ts:24` | `identity.ts:119` |
| Gespeichert | nur `sha256` (hex) in `agent-api/clients.json`, 0600, mit `clientId`, `name`, `environment`, `hint`, `createdAt` | nur `sha256` im Speicher des Hauptprozesses, nie auf der Platte | **Klartext** in einer Datei 0600 | nur `sha256` in `~/.minimap-remote/` |
| Fundstelle | `src/main/ports/client-tokens.ts:11-22`, `src/main/app/agent-api-host-parts.ts:36` | `src/main/agent-api/callers-session-tokens.ts:42-59` | `token-file.ts` | `identity.ts:62-72` |
| Bindung | ein Ordner (`environment`), fest seit dem Anlegen | Agent, Session, innerste offene Umgebung des Startordners | keine; ergibt allein keinen Aufrufer | Profil, kein Ordner |
| Ende | Widerruf: **zuerst im Speicher**, dann die Datei, dann endet jeder Zugriff (`endAllOf`) | mit dem Prozess der Session; ein neues Token derselben Session beendet das alte; beendete bleiben als `access-revoked` erkennbar (4 096 Stück) | „Token erneuern“ trennt alle Verbindungen | 90 Tage oder Widerruf |
| Fundstelle | `callers-client-tokens.ts:106-113` | `callers-session-tokens.ts:39-66`, `src/main/mcp-endpoint/environment.ts:58-108` | `endpoint.ts:158-168` | `identity.ts:125-140` |
| Vergleich | `timingSafeEqual` über die Hashes | Suche in einer Map über den Hash | `timingSafeEqual` über die Hashes | `===` über die Hashes |
| Anlegen | heute nur eine Route des Fensters; agenten-zugriff/35 bringt `minimap token create` (höchstens `see`, E85) | Minimap beim Start einer Session | beim ersten Start des Endpunkts | `/pair` mit Einmalcode |

Die Stufe hängt nie am Token: Sie kommt aus dem Register (`src/main/agent-api/access-register.ts`, Fristen `15m`, `1h`, `app`) oder aus `agentApiAccess`. `Caller` kennt heute zwei Arten mit je **einem** Ordner (`src/shared/agent-api/caller.ts:31-33`); `accessFor` verlangt, dass Ordner des Aufrufers und Ordner des Ziels gleich sind (`src/shared/agent-api/access.ts:126`).

## 5. Vorschlag: HTTP auf Loopback

> Alles ab hier ist ein Vorschlag. Was der Nutzer davon angenommen und was er anders entschieden hat, steht in Teil 11.

### 5.1 Ein Listener oder zwei

| | Routen am bestehenden Endpunkt (47615) | Eigener Server |
| --- | --- | --- |
| Dafür | Ein Port, eine Prüfung von `Host` und `Origin` (`guard.ts`), ein Zustand mit Wort in den Einstellungen, eine Stelle im Nachtrag zu ADR `0024`. `MINIMAP_MCP_PORT` steht schon in jeder Session. `mountWhileOn` schaltet eine Familie über eine Einstellung (`switch.ts:24-46`). | Der Adapter bleibt, wie er ist: `handle()` reicht heute alles an das MCP-SDK (`http-host.ts:178-202`). Kein Umbau von `McpAdmission`. |
| Dagegen | Port und Adapter heißen und denken MCP: `admit` gibt `{ server, handler }` zurück, `serverOfPath` kennt nur drei Pfade. Das wird ein Umbau des Ports, nicht nur eine Zeile. Das Maschinen-Token ist heute Pflicht vor jedem Pfad. | Zweiter Port, zweiter Schalter, zweite Kopie der Prüfungen, zweiter Zustand in der Oberfläche; zwei Stellen, an denen ein fremdes Programm den Port vorher belegen kann. |

**Empfehlung:** ein Loopback-Listener mit zwei Pfadfamilien, `/mcp/*` und `/api/v1/*`. Der Kern prüft `Host` und `Origin` einmal für beide und danach je Familie die Anmeldung. Der Port `McpHttpHost` wird zu einem Host mit Familien; der MCP-Teil bleibt dahinter unverändert.

### 5.2 Das Gesicht als reine Funktion

Ein Modul `src/shared/agent-api/http-face.ts` (rein, wie `cli-face.ts` und `mcp-face.ts`):

- liest Methode, Pfad und Rumpf zu `{ operation, input }` oder einem Grund,
- bildet eine Antwort des Tors auf Status und Rumpf ab (`doorReplyOf`, `reasonClass`),
- kennt keinen Listener und kein Token.

Der Listener gibt ihm den erkannten Aufrufer. So trägt **dieselbe** Funktion Loopback (Client-Token) und Remote Control (Gerätetoken, Teil 6).

### 5.3 Pfade

| Zweck | Anfrage | Antwort |
| --- | --- | --- |
| Aufruf | `POST /api/v1/call/<bereich>.<verb>`, Rumpf: die Eingabe als JSON-Objekt | die Hülle `{ apiVersion, ok, result \| reason, detail? }`, dazu `text` und `images` wie an der Tür |
| Katalog | `GET /api/v1/catalog` und `GET /api/v1/catalog/<id>` | dieselbe Hülle; **kein eigener Handler**, sondern `catalog.list` und `catalog.describe` (agenten-zugriff/39) durch das Tor |
| Strom | `POST /api/v1/stream/<bereich>.<verb>`, Rumpf: Eingabe, darin `since` für die Wiedergabe | fortlaufend, eine Zeile JSON je Rahmen (5.5) |

- `v1` ist die Hauptnummer von `AGENT_API_VERSION`. Eine andere Hauptnummer im Pfad antwortet `api-version-mismatch`, wie an der Tür.
- Alles mit Wirkung ist `POST`. Kein Token, keine Eingabe in der Abfragezeile.
- Status aus der Klasse des Grundes, der Rumpf ist immer die Hülle: `ok` 200, `input` 400, `no-caller` 401, übrige `access` 403, `absent` 404, `conflict` 409, `app` 503, `other` 500. So arbeitet `curl --fail`, und wer nur den Rumpf liest, sieht dasselbe wie mit `minimap … --json` (Kriterium 1 von agenten-zugriff/52).

### 5.4 Anmeldung

- `Authorization: Bearer <mmc_…>` ergibt `external`, `Bearer <mma_…>` ergibt `minimap-agent`; die Vorsilbe entscheidet, erkannt wird mit `callerOfTokens`.
- **Kein Maschinen-Token** für `/api/v1`. Es liegt im Klartext auf der Platte und in der Umgebung jeder Session und ergibt nie einen Aufrufer; neben einem Client-Token (256 Bit, nur als Hash gespeichert, je Ordner) schützt es nichts zusätzlich. Für `/mcp/*` bleibt es, wie es ist.
- Reihenfolge wie in `guard.ts`: `Host`, `Origin`, Token, dann der Pfad. Wer kein gültiges Token hat, erfährt nicht, welche Pfade es gibt.
- Tokenverwaltung, `stop` und die Rückfrage zur Stufe gehen **nie** über HTTP (agenten-zugriff/35, Kriterium 4).
- `owner` und `device` kann dieser Listener nicht erzeugen.

### 5.5 Form der Ströme

**Empfehlung: zeilenweises JSON** (`application/x-ndjson`), je Zeile ein Rahmen aus agenten-zugriff/38.

- Die Tür spricht schon Zeilen-JSON (`pipe-lines.ts`), und 38 verlangt für die CLI „mit `--json` zeilenweise“. Mit derselben Form gilt „dieselbe Hülle wie die CLI“ auch für Ströme, und es gibt eine Beschreibung der Rahmen statt zweier.
- SSE bringt hier keinen Vorteil: `EventSource` kann keine `Authorization`-Kopfzeile setzen. Die Handyseite liest ihren Strom deshalb schon heute mit `fetch` und eigenem Leser (`phone-controls.ts:46-74`); für sie ist ein Zeilen-Leser kleiner als der SSE-Leser.
- Für Skripte: `curl -N … | jq -c`.
- Nötig über 38 hinaus: ein Rahmen als Lebenszeichen (heute der SSE-Kommentar alle 5 s, `stream.ts:25`), weil der Remote-Server Verbindungen nach 15 s Leerlauf schließt (`index.ts:177`).
- Das Tor beendet den Strom mit einem geschlossenen Grund als letzter Zeile, wenn Erteilung, Token oder Schalter enden (38, Kriterium 4).
- Der heutige Strom von Remote Control trägt absichtlich keine Daten (`stream.ts:4`). Mit Strömen des Katalogs fließen Daten im Strom; die Prüfung „noch berechtigt“ muss darum je Rahmen im Tor liegen, nicht in der Seite.

### 5.6 Schalter und Vorgabe

- Eine Einstellung für die Familie `/api/v1`, **ab Werk aus**, mit dem Merkmal „trägt Rechte“ (app-rahmen/119). Der Endpunkt selbst bleibt ab Werk aus (`mcpEndpointAutoStart`).
- **Ein Listener koppelt die Schalter.** `/api/v1` antwortet nur, solange der Endpunkt läuft. Wer ihn für HTTP startet, öffnet damit auch `/mcp/*` für jeden Server, dessen Schalter an ist; `mcpServerMinimap` ist ab Werk an (`settings.ts:314`). Das ist der Preis der Empfehlung aus 5.1.
- Ist `mcpServerMinimap` aus, antwortet heute die Tür `server-disabled` (`gateWhileOn`, `agent-api-parts.ts:41-43`). Ob das auch für `/api/v1` und für ein Gerät gelten soll, ist Frage 18. Vorschlag: für `/api/v1` ja (derselbe Kreis von Aufrufern wie CLI und MCP), für `device` und `owner` nein; sie rufen das Tor ohne diese Hülle, sonst schaltet der MCP-Schalter das Handy ab.
- Ohne Fenster: `minimap serve --http` schaltet die Familie für diesen Lauf ein, ohne die Einstellung zu schreiben. Das ist eine Handlung am Terminal im Sinn von A3.

### 5.7 Prüfungen

| Prüfung | Stand |
| --- | --- |
| Bindung nur an `127.0.0.1`, exklusiv | da (`http-host.ts:89`) |
| `::1` | nicht bedient; Vorschlag: so lassen und in Beispielen `127.0.0.1` schreiben |
| `Host` gegen DNS-Rebinding | da (`hostAllowed`) |
| Jeder `Origin` fällt heraus | da für `/mcp`, für `/api/v1` übernehmen |
| `Sec-Fetch-Site` vorhanden → abweisen | **fehlt**; ein Browser schickt bei einem einfachen `GET` ohne CORS keinen `Origin` |
| `POST` nur mit `Content-Type: application/json` | in Minimaps eigenem Code am Loopback-Endpunkt nicht geprüft (was der Transport des MCP-SDK prüft, ist nicht gelesen); Remote Control hat es (`index.ts:110`) |
| Kein `OPTIONS`, kein CORS-Header | da |
| Grenze für den Rumpf | fehlt für `/api/v1`; die Tür hat 8 MiB, Remote Control 32 KiB |
| Token vor Pfad | da |
| Token nie in Protokoll und Überwachung | für `/mcp` da (`ports/mcp-endpoint.ts:57-58`), für `/api/v1` als Kriterium |

## 6. Vorschlag: Remote Control auf dem Katalog

### 6.1 Aufbau

- Der Server bleibt: HTTPS auf der privaten Adresse, Port 47831, mit `trusted()`, Zertifikat, Seite, `/pair` und `/health`.
- Neu daran: dieselbe Pfadfamilie `/api/v1/call/…` und `/api/v1/stream/…` über das Gesicht aus 5.2, mit `Bearer <Gerätetoken>` → Aufrufer `device`.
- Die Pfade `/sessions`, `/chat`, `/prompt`, `/action`, `/events` **entfallen** (Plan, Zeile 311). Eine Übergangsschicht braucht es nicht: Seite und Server kommen aus demselben Build, mit `no-store` und ohne Cache im Service Worker (`install.ts:12-18`).
- Der Port `RemoteChat` (`src/main/ports/remote-control.ts:23-31`) und `directory()` in `remote-control.ts` entfallen mit ihnen.
- Die Paketprobe `--test-remote-control` erfüllt heute `RemoteChat` selbst. Fällt der Port weg, braucht sie einen Ersatz: einen kleinen Katalog mit einer Test-Operation hinter demselben Gesicht, oder sie prüft nur noch `/health`, Kopplung und Seite.
- `/pair`, `/health`, die Seite und die Verwaltung der Geräte im Fenster (`native.remote`) sind **keine** Operationen. Sie gehören in die Liste der Ausnahmen von agenten-zugriff/50 und, soweit sie etwas erteilen, ins Journal (agenten-zugriff/45).
- LAN-Listener nimmt nur Gerätetokens an, nie ein Client-Token; Client-Tokens gelten nur auf Loopback.

### 6.2 Heutige Route → Operation

| Heute | Ruf im Kern | Künftig | Anmerkung |
| --- | --- | --- | --- |
| `GET /sessions` | `overview.list`, `environmentList` | `sessions.list` | Filter „nicht archiviert, nicht beendet“ als Eingabe; über alle Ordner des Geräts (6.4) |
| `GET /chat/<id>` nativ: Status, `writable` | `nativeAccess.read` | `sessions.get` | `writable` wird aus `activity` und `writer` abgeleitet |
| `GET /chat/<id>` nativ: Beiträge | `history()` | `sessions.read` | mit Grenze; die Kürzung auf 12 Beiträge und 4 000 / 16 000 Zeichen wird Eingabe oder Sache der Seite |
| `GET /chat/<id>` nativ: offene Anfragen | `pendingRequests` | Zustand der Session in `sessions.get` / `sessions.timeline` | heute ohne Schalter verborgen (`index.ts:88`); Frage 11 |
| `GET /chat/<id>` Terminal: letzte Nachrichten | `session.recentMessages` | `sessions.read` | Verlauf aus der Datei des Anbieters (E100) |
| `GET /chat/<id>` Terminal: Bildschirm | `connection.screen()` | **keine** der neun Operationen; siehe 6.3 | braucht ein Fenster |
| `GET /events/` | `overview.onChanged`, `onListed` | `sessions.watch` (Strom, sessions/72) | steht nicht in der Liste der Aufgabe, wird aber gebraucht |
| `GET /events/<id>` nativ | `item.subscribe` | `sessions.timeline` (Strom mit Wiedergabe) | |
| `GET /events/<id>` Terminal | `terminals.observeOutput` | siehe 6.3 | |
| `POST /prompt` nativ, frei | `startNative` | `sessions.send` | nicht `sessions.start`; braucht eine Vorbedingung (erwartete Folgenummer) und die Regel für Optionen (6.5) |
| `POST /prompt` nativ, läuft | `item.steer` | `sessions.steer` | mit erwarteter Lauf-Kennung, wie im Plan |
| `POST /prompt` Terminal | `deliverPrompt` → `connection.write` | siehe 6.3 | heute **ohne** Schalter; `sessions.send` ist nur nativ (agent-harness/11). Frage 8 |
| `POST /action` `approve`, `deny`, `reply` | `item.answer` | `sessions.answer` | mit Schalter (E99) |
| `POST /action` `key`, `type` | `connection.write` | siehe 6.3 | mit Schalter (E92) |
| – | – | `sessions.interrupt` | **neu** für ein Gerät; Frage 10 |
| – | – | `sessions.start` | **neu** für ein Gerät; Frage 10 |
| `POST /pair`, `HEAD /health`, Seite | `devices.exchange` | bleibt außerhalb des Tors | Ausnahme mit Eintrag im Journal |
| `native.remote` (Fenster) | `remoteShares.change` | bleibt fensterprivat | „Geräte koppeln“ löst nur der Mensch aus (A23) |

### 6.3 Terminaleingabe

Lesen des Bildschirms und Schreiben gehören zusammen: Jede Taste trägt die Fassung des zuletzt gelesenen Bildschirms, und der Kern schreibt nur, wenn Bildschirm, Besitzer und Reservierung noch stimmen (`remote-terminal.ts:86-121`). Beides braucht ein Fenster, das das Terminal besitzt (`remote-terminal.ts:37-44`, `src/main/terminal/screen-requests.ts`).

| | A: zwei Operationen nur für `device` | B: eigener Weg neben dem Katalog |
| --- | --- | --- |
| Was | `remote.screen` (lesen) und `remote.input` (Taste, Text, je mit erwarteter Fassung), mit einem Merkmal „nur diese Arten“ am Eintrag | Routen im Adapter von Remote Control, die `terminals` direkt rufen, wie heute |
| Dafür | Ein Tor, ein Journal, eine Stelle für A24; die feste Liste ist dann nur eine Liste von Kennungen; die Regel aus agenten-zugriff/50 hält ohne Ausnahme. PR #351 hat das Muster schon (`callers: 'own-runs'`). | Kein Eintrag im Katalog, den CLI und MCP nie rufen dürfen; ADR `0034` und `contract/define.ts:53` („`terminal.*` bleibt `window`“) bleiben wörtlich wahr |
| Dagegen | Der Katalog bekommt zwei Einträge, die `catalog.list` für andere Arten verbergen muss; ADR `0034` braucht einen Satz dazu | Zweite Rechteprüfung außerhalb des Tors, eine dauerhafte Ausnahme in 50, kein gemeinsames Journal, A24 an zwei Stellen |

**Empfehlung: A.** Zwei Operationen `remote.screen` und `remote.input`, zulässig nur für `device`, Stand `experimental`, kein MCP-Werkzeug, für `minimap-agent` und `external` unsichtbar und mit `not-owner` abgewiesen. Das Merkmal „nur diese Arten von Aufrufern“ am Eintrag gibt es heute nicht: agenten-zugriff/40 bringt nur „nur der Mensch“, MCP-Werkzeug und `stability`; es kommt mit dem neuen Ticket zu `remote.*` (Teil 9) oder als Zusatz zu 40. Das Fenster nutzt weiter seinen privaten Vertrag. Ohne Fenster antworten beide `no-window`; das bleibt so, bis der Session-Kern Terminals selbst hält (Schritt 5) und einen Bildschirm ohne Fenster liefern kann. Kriterium 2 von agenten-zugriff/53 gilt damit für Liste, Lesen, Senden und Freigaben nativer Sessions, nicht für Terminals.

### 6.4 Feste Liste je Gerät

> Überholt durch E148 und E168. Die geltende Liste steht in Teil 13; ein Gerät ist an keinen Ordner gebunden.

Für `device` ersetzt die Liste die Stufenprüfung im Register: Steht die Operation nicht darin, weist das Tor mit einem geschlossenen Grund ab, auch mit Schalter (agenten-zugriff/49, Kriterium 2).

| Mit Kopplung | Zusätzlich mit Schalter |
| --- | --- |
| `sessions.list` | `sessions.answer` |
| `sessions.get` | `remote.input` (Taste, Text, Prompt in ein Terminal) |
| `sessions.read` | |
| `sessions.watch` (Strom) | |
| `sessions.timeline` (Strom) | |
| `sessions.send` (nur nativ) | |
| `sessions.steer` (nur nativ) | |
| `sessions.interrupt` (nur nativ; falls Frage 10 so entschieden wird) | |
| `remote.screen` (heute ohne Schalter lesbar) | |

Nicht in der Liste: `sessions.start`, `sessions.end`, `sessions.rename`, `catalog.*`, `settings.*`, `core.status`, alles andere.

**Bindung an Ordner.** Heute gilt eine Kopplung für alle offenen Projekte. Vorschlag: Der Aufrufer `device` trägt eine **Menge** von Ordnern (Vorgabe: alle offenen Umgebungen des Profils, im Fenster je Gerät einschränkbar). Das Tor prüft, ob der Ordner des Ziels in der Menge liegt, sonst `outside-scope`. `sessions.list` und `sessions.watch` antworten ohne Ordner über alle Ordner des Aufrufers; für die anderen Arten ist das genau einer, ihr Verhalten ändert sich nicht.

### 6.5 Was heute im Adapter entschieden wird und einen neuen Ort braucht

| Regel heute | Fundstelle | Vorschlag |
| --- | --- | --- |
| Erster Auftrag und der erste nach einem unbeaufsichtigten Profil laufen im Lesemodus; das Gerät wählt nie Modell oder Profil | `remote-control.ts:30-54` | Regel im Handler von `sessions.send` für die Art `device`; das Gesicht bleibt dünn. Zusatzkriterium für agent-harness/11 |
| Vorbedingung `sequence` | `remote-control.ts:73-83`, `144-147` | optionale erwartete Folgenummer in `sessions.send`, erwartete Lauf-Kennung in `sessions.steer` und `sessions.answer` |
| Kürzung auf 12 Beiträge, 4 000 / 16 000 Zeichen | `remote-control.ts:56-70` | Eingabe von `sessions.read` |
| `requests` ohne Schalter verborgen | `index.ts:88` | Frage 11 |
| Kein Steuern in einen unbeaufsichtigten Lauf: `optionsFor` gibt dann nichts zurück, die Session ist nicht schreibbar | `remote-control.ts:34-35`, `115` | Regel der Art `device` im Handler von `sessions.steer` |
| `canApprove`: „Erlauben“ nur im Profil `approval` und nur für Datei, Werkzeug oder Befehl mit Shell-Freigabe. Die Regel erreicht nur die Seite; `act` prüft sie nicht noch einmal | `remote-control.ts:85-95`, `118-141`, `phone-controls.ts:166` | `availableDecisions` am Zustand der Anfrage (Plan, Codex-Konzept 3), geprüft in `sessions.answer`. Im Kern gibt es eine verwandte Prüfung (`canGrant`, `src/main/sessions/native-recovery.ts:108`); ob sie jeden Weg von `item.answer` deckt, ist nicht geprüft |
| Prompt in ein Terminal: abgewiesen, wenn er mit `!`, `/` oder `#` beginnt oder Steuerzeichen enthält | `remote-terminal.ts:127-130` | Eingabeprüfung von `remote.input` |
| Zugang zu einem Terminal nur, wenn die Richtlinie des Anbieters es für Ordner und Modell erlaubt (`permitted`) und das Terminal nicht gerade wechselt | `remote-terminal.ts:45-46` | Handler von `remote.screen` und `remote.input` |
| Kennung je Session zufällig und kurzlebig | `remote-control.ts:196-201` | die stabile Kennung des `SessionRecord` |
| Reservierung vor dem Schreiben ins Terminal | `remote-terminal.ts:101`, `119` | Schreibreservierung des Registers (sessions/71), geprüft im Tor |
| Gerätebestand in `~/.minimap-remote/`, Widerruf erst nach dem Schreiben | `identity.ts:90-103` | ein Teil `DeviceTokens` im Kern wie `ClientTokens` (Widerruf zuerst im Speicher), Ablage im Profil mit Umzug |

## 7. Bedrohungsmodell

**Anderer Prozess im Benutzerkonto** (auch ein Agent in einer Terminal-Session)

- Erreicht Tür, Loopback-Endpunkt und alle Dateien des Profils. Die Stufen sind ein Gurt (E84).
- Hat `MINIMAP_MCP_TOKEN` und sein `mma_`-Token in der Umgebung; über HTTP bekäme er dieselbe Stufe wie über die CLI, nicht mehr.
- **Fehlt:** Er kann `~/.minimap-remote/<hash>.json` schreiben und dort ein Gerät mit `control: true` und selbst gewähltem Hash eintragen. Die Datei wird beim Einschalten ungeprüft übernommen (`identity.ts:73-78`); ein Journal oder Abgleich wie für `agentApiAccess` (agenten-zugriff/45, Kriterium 2) gibt es nicht. Ebenso kann er `cert.pem` und `key.pem` hinterlegen.
- **Fehlt:** Kein Eintrag hält fest, was ein Gerät getan hat (Prompt, Freigabe, Taste).

**Anderer Benutzer am selben Rechner**

- Kommt nicht an Pipe oder Socket und nicht an die Tokendateien (0600; unter Windows die Rechte des Profils).
- Erreicht aber Loopback-TCP. Ohne Token nützt ihm das nichts.
- **Fehlt:** Er kann Port 47615 belegen, solange der Endpunkt nicht läuft. Minimap meldet dann `port-in-use`, aber ein Skript schickt sein Client-Token an den fremden Prozess. Loopback-HTTP hat keinen Nachweis, wer antwortet; die Tür hat dieses Problem nicht.

**Webseite im Browser des Nutzers**

- Loopback: `Host`-Prüfung gegen DNS-Rebinding, jeder `Origin` fällt heraus, Token nur als Kopfzeile, kein CORS. Reicht für `POST`.
- **Fehlt:** Ein einfaches `GET` aus einer Seite (`<img>`, `fetch` mit `no-cors`) trägt keinen `Origin`. Heute harmlos, weil ohne Token nichts antwortet. Für `/api/v1` als Regel festhalten: nichts mit Wirkung über `GET`, kein Token in der Adresse, `Sec-Fetch-Site` abweisen.
- Remote-Server: `Host` muss die IP sein, `POST` verlangt den eigenen `Origin`, strenge CSP, die Seite setzt Inhalte nur über `textContent`.
- **Fehlt:** `Origin` wird nur bei `POST` geprüft (`index.ts:125`). Neue Wege müssen `POST` sein oder `Origin` für jede Methode prüfen.

**Gerät im selben Netz, nicht gekoppelt**

- Sieht ohne Anmeldung Seite, Skript, Manifest, Symbole und `/health`, also dass Minimap läuft, dazu den Hash des Profils im Feld `data-scope` (`page.ts:48`). Gering.
- Kopplung: 128 Bit, 30 Minuten, einmalig. Raten ist aussichtslos.
- **Fehlt:** keine Grenze und kein Protokoll für Fehlversuche an `/pair`, Vergleich nicht in fester Zeit (`identity.ts:117`). Bei 128 Bit geringes Risiko, aber billig zu schließen.
- **Fehlt:** Das Zertifikat ist selbstsigniert; die Echtheit hängt am Vergleich des Fingerabdrucks von Hand (`docs/remote-control.md:41`). Wer im Netz den Verkehr umleitet, während gekoppelt wird, und dessen Zertifikat der Nutzer wegklickt, bekommt den Einmalcode und damit ein eigenes Gerätetoken. Gegenmittel heute: Fingerabdruck und die sechs Zeichen der Gerätekennung vergleichen (`docs/remote-control.md:11`).
- **Fehlt:** „Privat“ heißt nur RFC 1918. Ein Hotel-WLAN zählt genauso wie das eigene. Der Server unterscheidet nicht nach dem Netzprofil des Systems.
- Remote Control ist nach jedem Start der App aus und wird nur im Fenster eingeschaltet. Das begrenzt die Zeit, in der der Port offen ist.

**Gestohlenes Gerätetoken**

- Gilt bis zu 90 Tage, von jedem Rechner im privaten Netz, solange Remote Control läuft. Es liest alle Sessions aller offenen Projekte und sendet Prompts in native Sessions; mit Schalter erteilt es Freigaben und tippt in Terminals, also Ausführung von Befehlen im Konto des Nutzers.
- Da: Entfernen je Gerät, „Alle Geräte entfernen“, Remote Control beenden; Ströme enden binnen 5 s.
- **Fehlt:** Der Widerruf wirkt im Speicher erst, wenn die Datei geschrieben ist (`identity.ts:90-103`); scheitert das Schreiben, gilt das Gerät weiter. Client-Tokens machen es umgekehrt (`callers-client-tokens.ts:106-113`).
- **Fehlt:** kein „zuletzt benutzt“ und keine Adresse je Gerät im Fenster, keine Verlängerung oder Verkürzung nach Nutzung, kein Wechsel des Tokens.
- **Fehlt:** Der Schalter hat keine Frist; das Register kennt Fristen (`15m`, `1h`, `app`), der Gerätebestand nicht.
- **Fehlt:** keine Bindung an Ordner.

**Übergreifend**

- **Fehlt:** Kein Aufruf von Remote Control geht durch das Tor: kein Register, kein Journal, keine gemeinsame Schreibreservierung (A24).
- **Abweichung vom Plan:** `/prompt` schreibt ohne Schalter in ein Terminal (1.2); E92 nimmt das Gegenteil an.

## 8. Fragen an den Menschen, mit Empfehlung

1. **Ein Loopback-Listener mit zwei Pfadfamilien oder ein eigener Server für `/api/v1`?** Empfehlung: ein Listener (47615), zwei Familien, je Familie ein Schalter.
2. **Womit meldet sich ein Skript an?** Empfehlung: nur `Authorization: Bearer` mit Client-Token (`mmc_`) oder Token je Session (`mma_`); kein Maschinen-Token für `/api/v1`.
3. **Ströme als zeilenweises JSON oder als SSE?** Empfehlung: zeilenweises JSON mit den Rahmen aus agenten-zugriff/38, auf Loopback und für das Handy.
4. **HTTP-Status aus dem Grund oder immer 200?** Empfehlung: Status aus der Klasse des Grundes, Rumpf immer die Hülle.
5. **Wie heißt der Schalter, und wie geht er ohne Fenster an?** Empfehlung: eigene Einstellung, ab Werk aus, trägt Rechte; ohne Fenster `minimap serve --http` für einen Lauf.
6. **Entfallen die alten Pfade von Remote Control oder bleiben sie als Hülle über den Operationen?** Empfehlung: entfallen; die Seite ruft `/api/v1`. Agenten-zugriff/53, Kriterium 1, wird entsprechend umformuliert.
7. **Terminaleingabe: Operationen nur für `device` oder ein eigener Weg neben dem Katalog?** Empfehlung: zwei Operationen `remote.screen` und `remote.input`, nur für `device`, mit einem Satz dazu im Nachtrag zu ADR `0034`.
8. **Darf ein gekoppeltes Gerät ohne Schalter weiter einen Prompt in eine Terminal-Session schreiben?** Heute ja (`docs/remote-control.md:32`), E92 und E95 lesen sich wie nein. Empfehlung: nur mit Schalter; alles, was in ein Terminal schreibt, hat dann eine Regel. Das ändert dokumentiertes Verhalten.
9. **Woran ist ein Gerät gebunden?** Empfehlung: an eine Menge von Ordnern, Vorgabe alle offenen Umgebungen wie heute, im Fenster je Gerät einschränkbar.
10. **Bekommt ein Gerät `sessions.interrupt` und `sessions.start`?** Beides kann es heute nicht. Empfehlung: `sessions.interrupt` ja, mit Kopplung und nur nativ (wer steuern darf, darf anhalten); `sessions.start` nein.
11. **Sieht ein Gerät ohne Schalter offene Freigaben?** Heute nein. Empfehlung: ja, lesend; die Anfrage ist Zustand der Session, den jeder Aufrufer mit `see` bekommt, und eine Ausnahme je Art in jedem Lese-Handler ist die teurere Lösung. Das ändert `docs/remote-control.md:31`.
12. **Wo liegt die Regel „erster Auftrag im Lesemodus, das Gerät wählt kein Profil“?** Empfehlung: im Handler von `sessions.send` für die Art `device`, als Kriterium in agent-harness/11.
13. **Wo liegt der Gerätebestand?** Empfehlung: im Profil als Einstellung, die Rechte trägt, mit Umzug aus `~/.minimap-remote/` und Abgleich gegen das Journal; Zertifikat und Schlüssel bleiben, wo sie sind.
14. **Laufzeit von Token und Schalter?** Empfehlung: 90 Tage bleiben; neu „zuletzt benutzt“ je Gerät im Fenster. Der Schalter bleibt ohne Frist, steht aber im Journal. Strenger wäre: Der Schalter endet mit der App.
15. **Nimmt der Server im LAN auch Client-Tokens an?** Empfehlung: nein. LAN nur mit Gerätetoken, Client-Tokens nur auf Loopback.
16. **Port vorher belegt durch einen anderen Benutzer des Rechners: hinnehmen oder absichern?** Empfehlung: hinnehmen und dokumentieren; für Heikles nennt die Dokumentation die CLI über die Tür. Absichern hieße ein zufälliger Port je Start in einer Datei 0600, und das bricht feste Einträge wie `.mcp.json`.
17. **Remote Control ohne Fenster (`minimap serve`)?** Empfehlung: nicht in diesem Schritt; Einschalten und Koppeln bleiben im Fenster (A23).
18. **Schaltet `mcpServerMinimap` auch HTTP und das Handy ab?** Heute hüllt der Schalter die Tür ein (`gateWhileOn`). Empfehlung: `/api/v1` auf Loopback ja, `device` und `owner` nein.

Keine Frage, aber ein Ergebnis von 51: ein ADR, der in `0024-ein-vertrag-ueber-jede-verbindung-kein-daemon` „Kein TCP im ausgelieferten Build“ (`docs/adr/0024-…:30`) und „Fernzugriff ist kein Ziel“ (`:30`, `:105`) ablöst. `docs/architecture.md:54` nennt den neuen Satz schon.

## 9. Vorschlag für den Schnitt

> Ersetzt durch die Tickets agenten-zugriff/52, 53 und 55 bis 63.

Als Änderung an den vorhandenen Tickets agenten-zugriff/49, 51, 52, 53. Jede Zeile ist in einer Session baubar.

| Ticket | Inhalt | Hängt an |
| --- | --- | --- |
| **51** (bleibt) | Entscheidung über die Fragen aus Teil 8, Tabellen im Plan, ADR, unabhängige Prüfung | – |
| **neu, sofort baubar** | Härtung der Kopplung ohne Entwurf: Widerruf zuerst im Speicher; Grenze und Protokoll für Fehlversuche an `/pair`; Vergleich in fester Zeit | – |
| **52a** | HTTP-Gesicht als reine Funktion (`http-face.ts`): Pfad, Status, Hülle; Test „gleiche Operation über CLI und HTTP“ | 51, 39, PR #351 |
| **52b** | Loopback-Listener mit zwei Pfadfamilien: Umbau von `McpHttpHost` und `admit`, Prüfungen aus 5.7, Schalter mit Merkmal, `minimap serve --http` | 52a, 43, app-rahmen/119 |
| **52c** | Ströme über HTTP: `/api/v1/stream/…`, Lebenszeichen, Ende bei Ende der Erteilung | 52b, **38** |
| **52d** | Doku und Durchstich: `curl` ruft `core.status` und einen Strom gegen `minimap serve`; Rezept in `docs/howto/` | 52c, 34, 35 |
| **49a** | Gerätetokens als Teil im Kern (aus `identity.ts` gelöst): Hash, Ablauf, Schalter, Ordnermenge, Ablage im Profil mit Umzug, Einträge im Journal | 51, **45** |
| **49b** | Art `device` am Tor: Aufrufer mit Ordnermenge, feste Liste als Daten, geschlossener Grund außerhalb der Liste, Schalter je Operation | 49a, 43 |
| **neu** | `remote.screen` und `remote.input` als Operationen nur für `device`, mit erwarteter Fassung und Schreibreservierung; dazu das Merkmal „nur diese Arten“ am Eintrag | 49b, 40, sessions/71 |
| **53a** | Remote-Control-Server trägt `/api/v1` mit Gerätetoken; `trusted()` für jede Methode; alte Pfade bleiben noch | 49b, 52a, 52c |
| **53b** | Handyseite liest über Operationen: `sessions.list`, `get`, `read`, `watch`, `timeline`; kein Fenster nötig | 53a, sessions/72, agent-harness/11 |
| **53c** | Handyseite schreibt über Operationen: `sessions.send`, `steer`, `answer`, `remote.input`; alte Pfade, `RemoteChat` und `directory()` entfallen; die Paketprobe `--test-remote-control` bekommt ihren Ersatz; `docs/remote-control.md` nachgezogen | 53b, agent-harness/11, agent-harness/12, das Ticket zu `remote.*` |

Berichtigungen an vorhandenen Tickets:

- **52** fehlen die Blocker 38 (Ströme) und 39 (`catalog.list`); Kriterium 1 verlangt beides.
- **53** fehlen die Blocker 52 (das Gesicht) und sessions/71 (Reservierung, Kriterium 4).
- **53**, Kriterium 1 („`/prompt` ruft `sessions.send`“) widerspricht dem Plan, Zeile 311 („statt eigener Pfade“). Je nach Frage 6 neu fassen; dazu `sessions.steer` für den laufenden Lauf nennen.
- **53**, Kriterium 3 („Das dokumentierte Verhalten bleibt“) verträgt sich nicht mit den Empfehlungen zu Frage 8 (Prompt in ein Terminal nur mit Schalter) und Frage 11 (offene Freigaben ohne Schalter sichtbar). Folgt der Mensch ihnen, nennt das Kriterium die zwei Änderungen; folgt er ihnen nicht, bleibt es, und `remote.input` für Prompts wandert in die Spalte „mit Kopplung“.
- **49** fehlt der Blocker 45 (Journal); „die Ordner, die das Fenster freigibt“ braucht Frage 9.
- **agent-harness/11** braucht je ein Kriterium für die erwartete Folgenummer in `sessions.send` und für die Regel der Art `device` (Frage 12).
- **agent-harness/12**, Kriterium 2 nennt nur Fenster und `external`; E99 nennt auch das Gerät mit Schalter. Entweder dort ergänzen oder ausdrücklich an 49b geben.
- **sessions/72**: `sessions.list` und `watch` über alle Ordner des Aufrufers (Frage 9).

## 10. Nicht oder nur teilweise gelesen

- `src/main/agent-api/access-register.ts` ab Zeile 110, `access-window.ts`, `images.ts`, `view/`.
- `src/main/adapters/agent-api-door/pipe-access.ts`, `src/main/adapters/agent-api-stdio/serve.ts`, `src/main/adapters/mcp-http/open-folder.ts`.
- `src/main/mcp-endpoint/monitor.ts` und `project/*`.
- `src/shared/agent-api/cli-face.ts` ab Zeile 80; `src/main/app/minimap-cli.ts` nur per Suche; `pipe-lines.ts` ab Zeile 140.
- `deliverPrompt`, `screen-requests.ts` und der Rest von `src/main/terminal/` nur per Suche.
- Die Vue-Komponenten `Remote*.vue` nur stellenweise; `src/shared/i18n/remote`; alle Tests.
- PR #351: nur `door-frames.ts` (Zeilen 1–75), `door.ts` (1–80), einzelne Zeilen von `define-operation.ts` und die Liste der geänderten Dateien. Dort ändern sich auch `callers-session-tokens.ts`, `caller.ts` und `http-host.ts`; diese Änderungen sind nicht gelesen.
- ADR `0034`, `0047`, `0030` und `0027` nicht gelesen, ADR `0024` nur an den Fundstellen der Suche.
- Vom Plan die Abschnitte „Operationskatalog und Tor“, „Ein Tor, ein Rechtemodell“, „Session-Kern“, „Ist-Stand für Katalog, Vertrag und HTTP“, „Prozess und Headless“, „Vorbild: der App-Server von Codex“, „Reihenfolge“, „Erstes Inkrement“ und die genannten Zeilen der Anforderungen und Entscheidungen; der Rest nicht.
- Nichts ist ausgeführt oder gemessen. Aussagen über das Verhalten von Browsern (`Origin` bei einfachem `GET`, `EventSource` ohne Kopfzeilen) stammen aus Wissen, nicht aus einem Versuch.

## 11. Was entschieden ist, und welche Vorschläge überholt sind

Stand: E148 bis E150 (Q138 bis Q140) und E167 bis E171 (Q157 bis Q161) im Plan. Der Entwurf des ADR ist `docs/adr/0054-http-auf-loopback-als-gesicht-des-katalogs.md`.

| Vorschlag dieser Erhebung | Entscheidung | Stand |
| --- | --- | --- |
| 5.1: ein Loopback-Listener, zwei Pfadfamilien | E150 | gilt |
| 5.2 bis 5.4: Gesicht als reine Funktion, Anmeldung nur mit Client-Token oder Token je Session | E150 | gilt |
| 5.5: Ströme als zeilenweises JSON | E150 | gilt für Loopback; die Handyseite behält ihren Strom (E149) |
| 5.6 und Frage 18: `/api/v1` antwortet `server-disabled`, wenn `mcpServerMinimap` aus ist | E171 | **überholt:** `/api/v1` hängt nur am eigenen Schalter |
| 5.6: `minimap serve --http` für einen Lauf | E170 | gilt, enger: nur wenn dieser Befehl den Kern startet |
| 6.1 und Frage 6: Der Server im LAN trägt `/api/v1`, die alten Pfade entfallen | E149 | **überholt:** Die Adressen der Handyseite bleiben; der Server im LAN trägt kein `/api/v1`. Dahinter ruft er durch das Tor |
| 6.3 und Frage 7: `remote.screen` und `remote.input` nur für Geräte | E149 | gilt |
| 6.4 und Frage 9: Liste je Gerät, Bindung an eine Menge von Ordnern | E148, E168 | **überholt:** Liste in Teil 13. Ein Gerät ist an keinen Ordner gebunden: Es liest überall, schreibt und startet nur in offenen Umgebungen |
| Frage 8: Auftrag in ein Terminal nur mit Schalter | E148, E167 | **überholt:** bleibt mit bloßer Kopplung, mit benannter Folge |
| Frage 10: `sessions.interrupt` mit Kopplung, `sessions.start` nie | E148, E168 | **überholt:** Unterbrechen mit „Zusatzrechte“ oder „Sessions starten“, Start mit „Sessions starten“ |
| Frage 11: offene Freigaben auch ohne Schalter sichtbar | keine | nicht entschieden; es bleibt beim Verhalten von #358: nur mit „Zusatzrechte“ (`PR:src/main/adapters/remote-control/index.ts:154-162`) |
| Frage 13: Gerätebestand im Profil, mit Abgleich | E149, E169 | gilt; Teil 14 |
| Frage 14: 90 Tage | E169 | gilt, beim Lesen begrenzt |
| Frage 15: im LAN nur Gerätetokens | E150 | gilt |
| Frage 16: belegter Port | E171 | HTTP bleibt aus, kein Ausweichport, `core.status` nennt den Zustand |
| Frage 17: Remote Control ohne Fenster | E87, E148 | nicht in diesem Schritt; ohne Fenster bleibt ein Gerät beim Lesen |

Berichtigung zu 5.7: Der Transport des MCP-SDK (Fassung 1.32.2) weist ein `POST` ohne `Content-Type: application/json` mit 415 ab (`node_modules/@modelcontextprotocol/sdk/dist/esm/server/webStandardStreamableHttp.js:475-478`). Für `/mcp/*` gibt es die Prüfung also schon, in Minimaps eigenem Code nicht.

## 12. Stand in Pull Request #358

Teil 1 beschreibt den Code dieses Branches. #358 ändert daran:

| Punkt | Teil 1 | #358 | Fundstelle |
| --- | --- | --- | --- |
| Einmalcode | 16 Zufallsbytes als Hex | sechs Ziffern, 30 Minuten, einmal | `PR:src/main/adapters/remote-control/identity.ts:91-96` |
| Fehlversuche | keine Grenze | Die Einladung endet nach fünf falschen Codes. Der Zähler gilt je Einladung, nicht je Absender; ein Protokoll gibt es nicht | `PR:identity.ts:61`, `:133-138` |
| Vergleich | `!==` | unverändert: `!==` für den Code, `===` über die Hashes der Tokens | `PR:identity.ts:135`, `:89` |
| Widerruf | erst die Datei, dann der Speicher | unverändert | `PR:identity.ts:100-113` |
| Rechte je Gerät | `control` | `control` („Zusatzrechte“) und `start` („Sessions starten“); fehlt `start` in einer alten Datei, gilt es als aus | `PR:identity.ts:66-73` |
| Frist | 90 Tage, beim Koppeln gesetzt; beim Lesen gilt jede Zahl | unverändert | `PR:identity.ts:147`, `:65` |
| Ende eines Stroms bei Entzug | beim nächsten Takt, also binnen 5 s | sofort | `PR:src/main/adapters/remote-control/stream.ts:33-36` |
| Adressen | sechs fachliche | dazu `/start`, `/projects`, `/offer/<id>`, `/history/<id>/<n>`, `/pulls`, `/pull/<id>`, `/pull-sessions/<id>` | `PR:src/shared/remote/index.ts:12-31` |
| Unterbrechen nativ | keine Route | `POST /action` mit `interrupt`, verlangt `control` oder `start` | `PR:index.ts:144`, `:258`; `PR:src/main/remote-control/native-chat.ts:83-84` |
| Strg+C im Terminal | Taste, mit `control` | unverändert: Art `key`, verlangt `control` | `PR:index.ts:258`; `PR:src/main/remote-control/terminal.ts:177` |
| Rumpf, Verbindungen, Fristen | 32 768 Bytes, 64, 10 s / 5 s / 5 s, Leerlauf 15 s | unverändert; neu: Angebot, Start und Pull Requests warten höchstens 6 s auf ihre Antwort, danach sagt 202, dass es noch läuft | `PR:index.ts:64`, `:346`, `:351-352`, `:47` |
| Gerät entfernen | nur bei laufender Freigabe | unverändert | `PR:src/main/remote-control/shares.ts:39-41` |
| Ablage | `~/.minimap-remote/<Prüfwert>.json` | unverändert | `PR:index.ts:323`, `PR:identity.ts:78` |

Was agenten-zugriff/58 nach #358 noch zu tun hat: Widerruf zuerst im Speicher, Vergleich in fester Zeit, Fehlversuche ins Protokoll, Obergrenze der Frist beim Lesen. Die Grenze von fünf Fehlversuchen bringt #358 selbst.

## 13. Feste Liste je Gerät (E148, E168)

Für `device` ersetzt die Liste die Stufenprüfung im Register. Steht eine Operation nicht darin, weist das Tor sie ab, mit jedem Recht. Für diese Art ist das Tor eine Sicherheitsgrenze (E167): Jede Zeile bekommt einen Test, der die Operation ohne ihr Recht direkt ruft (agenten-zugriff/49, Kriterium 3). Dieselbe Regel nennt ADR `0053` aus #358 für jede neue Fähigkeit des Handys.

„Zusatzrechte“ heißt im Code `control`, „Sessions starten“ `start`.

| Operation | Adresse der Handyseite in #358 | Kopplung | „Zusatzrechte“ | „Sessions starten“ | Prüfung in #358 |
| --- | --- | --- | --- | --- | --- |
| `sessions.list` | `GET /sessions` | genügt | – | – | `PR:index.ts:301` |
| `sessions.get`, `sessions.read` | `GET /chat/<id>`, `GET /history/<id>/<n>` | genügt | für offene Freigaben in der Antwort | für das Angebot „fortsetzen“ in der Antwort | `PR:index.ts:154-162`; die Kennung des Laufs steht nur mit einem der zwei Rechte darin |
| `sessions.watch`, `sessions.timeline` (Ströme) | `GET /events/`, `GET /events/<id>` | genügt | – | – | `PR:index.ts:128-141`; der Strom endet, wenn sich ein Recht ändert |
| Pull Requests lesen (lesende Operationen aus git/14) | `GET /pulls`, `/pull/<id>`, `/pull-sessions/<id>` | genügt | – | für das Angebot „hier starten“ in der Antwort | `PR:index.ts:183-203` |
| `remote.screen` | `GET /chat/<id>` einer Terminal-Session | genügt | – | – | `PR:src/main/remote-control/terminal.ts:74-89` |
| `sessions.send` (native Session, frei) | `POST /prompt` | genügt | – | – | `PR:index.ts:270-274` |
| `sessions.steer` (native Session, läuft) | `POST /prompt` | genügt | – | – | `PR:native-chat.ts:109-110` |
| `remote.input` mit einem Auftrag (freie Terminal-Session) | `POST /prompt` | genügt (E167) | – | – | `PR:terminal.ts:182-185` |
| `sessions.interrupt` (native Session) | `POST /action`, `interrupt` | genügt nicht | eines der beiden | eines der beiden | `PR:index.ts:144`, `:258` |
| `sessions.answer` | `POST /action`, `approve`, `deny`, `reply` | genügt nicht | verlangt | – | `PR:index.ts:258` |
| `remote.input` mit Taste (auch Strg+C) oder Text | `POST /action`, `key`, `type` | genügt nicht | verlangt | – | `PR:index.ts:258`, `PR:terminal.ts:176-181` |
| `sessions.start` (nur native Sessions) | `POST /start` | genügt nicht | – | verlangt | `PR:index.ts:205-215` |
| Lesen vor einem Start: offene Projekte, Angebot je Projekt (sessions/81) | `GET /projects`, `GET /offer/<id>` | genügt nicht | – | verlangt | `PR:index.ts:170-180` |

Dazu gilt:

- **Wo ein Gerät wirkt.** Lesen: alle Sessions, die der Kern kennt, auch aus Projekten ohne Fenster. Schreiben und Starten: nur in einer Umgebung, die in einem Fenster offen ist; sonst antwortet das Tor `no-window`. Unter `minimap serve` ohne Fenster bleibt es beim Lesen (E148).
- **Auftrag in eine freie Terminal-Session (E167).** Er geht mit bloßer Kopplung. In einer Session ohne Rückfragen ist das Ausführung von Befehlen im Konto des Nutzers; davor stehen der Einmalcode der Kopplung und das Gerätetoken. Der Auftrag zählt als Eingabe des Nutzers, nicht als autonomer Lauf: Eine Regel „keine autonomen Läufe“ der Richtlinie hält ihn nicht auf.
- **Schreibreservierung (E168).** Ein Gerät zählt wie der Besitzer: Das Register behandelt seinen Aufruf wie einen des Fensters. Hält ein `minimap-agent` oder ein `external` die Reservierung, bekommt das Gerät `session-busy`; mit einem der zwei Rechte unterbricht es den Lauf und übernimmt sie.
- **Felder nach Recht.** Was ein Gerät ohne ein Recht nicht sehen soll, fehlt schon in der Antwort des Tors (agenten-zugriff/53, Kriterium 4).
- **Außerhalb des Tors bleiben** `/pair`, `/health` und die Seite selbst. Die Liste der Ausnahmen in agenten-zugriff/50 (Kriterium 2) nennt sie noch nicht; ein Eintrag dort braucht eine Entscheidung im Plan.
- **Lücke in E148.** E148 nennt die zwei Adressen `/projects` und `/offer` nicht. Die Tabelle folgt #358: Sie gehören zum Recht „Sessions starten“. Das ist ein Vorschlag, bis der Nutzer ihn bestätigt.

Nicht in der Liste: `sessions.end`, `sessions.rename`, `catalog.*`, `settings.*`, `core.status`, alles andere.

## 14. Gerätebestand: Abgleich, Frist, Umzug (E169)

**Was der Code heute tut.** `pairing()` liest `~/.minimap-remote/<Prüfwert>.json` beim Einschalten und übernimmt jeden Eintrag, der dem Schema genügt (`src/main/adapters/remote-control/identity.ts:61-78`). Das Schema verlangt für `until` nur eine Zahl. Die Datei kennt keine Zeit der Kopplung. Ein Eintrag der alten Form (ein Gerät, ohne Kennung) bekommt bei jedem Lesen eine neue zufällige Kennung (`:78`). Ein Journal gibt es nicht.

**Was #358 daran ändert.** Nur das Feld `start` (`PR:identity.ts:66-73`). Abgleich, Zeit der Kopplung und Grenze für `until` fehlen dort ebenso.

**Was E169 verlangt, und wo es gebaut wird.**

| Regel | Ticket | Was dazu fehlt |
| --- | --- | --- |
| Ein `until` mehr als 90 Tage in der Zukunft wird beim Lesen auf 90 Tage ab dem Lesen gekürzt | agenten-zugriff/58, Kriterium 4 | nichts; geht ohne Journal. Ein ehrlicher Eintrag liegt nie darüber, weil die Frist beim Koppeln auf 90 Tage gesetzt wird (`identity.ts:125`). Die Regel gilt, bis 59 sie ersetzt |
| Koppeln, Widerrufen und jede Änderung eines Rechts stehen im Journal, mit Kennung und Hash des Geräts | agenten-zugriff/59, Kriterium 2 | das Journal (agenten-zugriff/45) |
| Abgleich beim Start und beim Einschalten: Ein Eintrag ohne Zeile seiner Kopplung gilt nicht | agenten-zugriff/59, Kriterium 3 | der Hash in der Zeile des Journals, sonst genügte es, an einem echten Eintrag den Hash zu tauschen |
| Die Frist ist auf 90 Tage ab der Kopplung begrenzt; ein späterer Ablauf wird gekürzt | agenten-zugriff/59, Kriterium 4 | die Zeit der Kopplung; sie kommt aus dem Journal, nicht aus der Datei |

**Abgeleitet, nicht eigens entschieden:** Ein Recht ohne Zeile seiner Erteilung im Journal gilt als aus. E169 nennt nur die Kopplung; ohne diese Regel bliebe der Weg offen, an einem echten Eintrag „Zusatzrechte“ von Hand zu setzen.

**Gedrehtes Journal.** Das Journal hat eine Grenze für seine Größe und wird gedreht; die alte Datei bleibt (agenten-zugriff/45, Kriterium 3). Der Abgleich liest deshalb auch die gedrehten Dateien. Sonst gälte ein ehrlich gekoppeltes Gerät nach dem Drehen nicht mehr.

**Grenze des Abgleichs.** Er macht einen einzelnen fremden Eintrag unwirksam und sichtbar. Vor einem Prozess im Konto, der Bestand und Journal zusammen fälscht, schützt er nicht (E84).

**Umzug und Verbleib der alten Datei.**

- Für die Einträge der alten Datei gibt es keine Kopplung im Journal. Nach E169 gilt deshalb keiner: Jedes Gerät koppelt nach dem Umzug einmal neu.
- Die andere Möglichkeit wäre, beim Umzug für jeden alten Eintrag eine Zeile ins Journal zu schreiben. Das machte genau die ungeprüfte Datei gültig, die der Befund P1-3 meint. **Empfehlung: neu koppeln.** Das ändert Verhalten für jeden Nutzer mit gekoppelten Geräten und braucht die Bestätigung des Nutzers.
- Die alte Datei wird im Profil gesichert (A28) und am alten Ort gelöscht. Bliebe sie dort, kennte ein älterer Build widerrufene Geräte weiter (P2-4). Die Sicherung im Profil liest kein älterer Build.
- Ein älterer Build, der später läuft, legt am alten Ort einen eigenen, leeren Bestand an. Zwei Bestände nebeneinander gibt es dann nur, wenn der Nutzer mit ihm neu koppelt.

## 15. Zertifikat und Schlüssel

- `identity()` nimmt `cert.pem` und `key.pem` aus `~/.minimap-remote/`, wenn es sie gibt, sonst das selbst erzeugte `local.pem` (`src/main/adapters/remote-control/identity.ts:27-57`). Das Fenster bekommt Fingerabdruck und das Merkmal „eigenes Zertifikat“ (`src/main/adapters/remote-control/index.ts:208`).
- Die drei Dateien bleiben unter `~/.minimap-remote/`. Sie tragen keine Rechte eines Geräts und wandern nicht mit dem Bestand ins Profil.
- **Offen (P1-3, letzter Satz).** Wer in diesen Ordner schreiben kann, kann den Schlüssel des Servers bestimmen. Mit dem Schlüssel und einer Stellung im Netz liest er ein Gerätetoken mit; das ist derselbe Weg vom Konto ins Netz wie beim Bestand. E169 deckt ihn nicht.
- **Empfehlung.** Der Fingerabdruck des zuletzt benutzten Zertifikats steht im Profil. Weicht er beim Einschalten ab, startet Remote Control nicht still: Das Fenster nennt den Zustand als Wort, und erst die Bestätigung des Besitzers übernimmt das neue Zertifikat. Ticket: agenten-zugriff/63, `needs-info` bis zur Entscheidung.

## 16. Protokoll der Handlungen eines Geräts; Entfernen ohne laufenden Server

**Protokoll (P2-2).** Heute hält nichts fest, was ein Gerät getan hat. Das Journal aus E84 schreibt Erteilungen, keine Aufrufe. Offen ist, ob es ein Protokoll geben soll und wo.

- **Empfehlung:** ein eigenes Protokoll im Profil neben dem Journal, mit denselben Regeln (nur anhängen, Grenze, nur vorwärts). Je Aufruf mit Wirkung eine Zeile: Zeit, Kennung des Geräts, Operation, Session, Ergebnis als Wort. Nie Text, Taste oder Token. Lesende Aufrufe schreiben nichts.
- **Warum nicht im Journal:** Tasten ins Terminal sind viele Zeilen; sie würden die Erteilungen aus der laufenden Datei drängen.
- Ticket: agenten-zugriff/62, `needs-info` bis zur Entscheidung.

**Entfernen, während Remote Control aus ist (P2-2).** Heute antwortet die Verwaltung ohne laufende Freigabe `off` (`src/main/ipc/routes/remote-control.ts:309-312`; `PR:src/main/remote-control/shares.ts:39-41`): Ein einzelnes Gerät lässt sich nur entfernen, während der Server läuft. Mit dem Bestand als Teil des Kerns fällt das weg: Auflisten, Entfernen und Rechte ändern gehen ohne Server (agenten-zugriff/59, Kriterium 7). Das ist aus E149 abgeleitet, nicht eigens entschieden.

## 17. Grenzwerte

Der Nutzer hat die Werte des heutigen Codes als Startwerte gesetzt. Alle stammen vom Server von Remote Control; der Loopback-Listener setzt heute keine (`src/main/adapters/mcp-http/http-host.ts:178-210`).

| Grenze | Wert | Fundstelle | Gilt künftig für |
| --- | --- | --- | --- |
| Rumpf einer Anfrage | 32 768 Bytes, nur mit `Content-Length` | `src/main/adapters/remote-control/index.ts:19-21` | Server im LAN wie heute; `/api/v1` auf Loopback |
| Offene Verbindungen | 64 | `index.ts:176` | Server im LAN wie heute; auf Loopback 64 offene Aufrufe und Ströme von `/api/v1`, `/mcp/*` zählt nicht mit |
| Ganze Anfrage | 10 s (`requestTimeout`) | `index.ts:171` | beide Listener |
| Kopfzeilen | 5 s (`headersTimeout`) | `index.ts:171` | beide Listener |
| TLS-Handschlag | 5 s (`handshakeTimeout`) | `index.ts:171` | nur der Server im LAN; Loopback spricht kein TLS |
| Leerlauf einer Verbindung | 15 s | `index.ts:177` | Server im LAN wie heute; auf Loopback nur Verbindungen von `/api/v1` |
| Lebenszeichen im Strom | alle 5 s | `src/main/adapters/remote-control/stream.ts:25` | beide; hält den Strom unter dem Leerlauf |
| Fehlversuche beim Koppeln | fünf je Einladung | `PR:identity.ts:61`, `:133-138` | Server im LAN, mit #358 |
| Einmalcode | 30 Minuten, einmal | `src/main/adapters/remote-control/identity.ts:86`, `:118` | Server im LAN wie heute |
| Lebensdauer eines Gerätetokens | 90 Tage ab der Kopplung | `identity.ts:125` | wie heute; neu auch beim Lesen begrenzt (E169) |
| Gekoppelte Geräte | 16 | `identity.ts:117` | wie heute |
| Zeile an der lokalen Tür, zum Vergleich | 8 MiB | `src/shared/agent-api/door-frames.ts:22` | unverändert |

- **Folge der Rumpfgrenze.** Eine Eingabe über 32 768 Bytes geht über die CLI, nicht über HTTP. „Dieselbe Operation über beide Wege“ gilt bis zu dieser Größe.
- **Warum Leerlauf und Zahl der Verbindungen auf Loopback nur für `/api/v1` gelten.** Beide wären sonst Grenzen des ganzen Listeners. Ein MCP-Strom ohne Ereignis hat kein Lebenszeichen und endete nach 15 s.
- **Ohne Zahl bleiben:** Aufträge und Starts je Gerät und Zeit (der Code hat keine Grenze; davor steht nur die Schreibreservierung je Session) und die Größe des Puffers für `missed` (agenten-zugriff/38).

## 18. Befunde der ersten Prüfung

Bericht: [Prüfung der Qualitätsmerkmale](j-pruefung-http-remote-control.md). „Vorschlag“ heißt: steht im Entwurf, der Nutzer hat es nicht eigens entschieden.

| Befund | Stand | Erledigt durch, oder offen mit Grund |
| --- | --- | --- |
| P1-1 Auftrag in Terminal-Sessions ohne benannte Folge | erledigt | E167; A11 und der Punkt „Auftrag von einem Gerät“ im Plan; ADR `0054`, „Geräte im LAN“. In `docs/remote-control.md` und ADR `0053` kommt der Satz mit agenten-zugriff/61, Kriterium 6, weil beide erst mit #358 in `main` stehen |
| P1-2 „Gurt“ gilt nicht für ein Gerät | erledigt | E167; agenten-zugriff/49, Kriterium 3 („jede Operation ohne ihr Recht direkt rufen“, `critical`) |
| P1-3 Gerätebestand als Weg vom Konto ins Netz | teils | Bestand: E169; agenten-zugriff/58, Kriterium 4, und 59, Kriterien 3 bis 5; Teil 14. Abgeleitet, nicht eigens entschieden: „ein Recht ohne Zeile gilt als aus“. **Offen:** `cert.pem` und `key.pem` (Teil 15, agenten-zugriff/63); der Nutzer hat dazu nichts entschieden |
| P1-4 A24 kennt `device` nicht | erledigt | E168; A24 im Plan; Teil 13; agenten-zugriff/60, Kriterien 3 und 5, und 61, Kriterien 3 und 4. **Nachzuziehen:** sessions/71, Kriterien 2 und 3, und agent-harness/11, Kriterium 4, nennen das Gerät noch nicht |
| P1-5 `minimap serve --http` unbestimmt | erledigt | E170; ADR `0054`, „`minimap serve --http`“; agenten-zugriff/55, Kriterium 6. Vorschlag: Exitcode ungleich 0, wenn schon ein Kern läuft |
| P1-6 Gekoppelte Schalter | erledigt | E171; ADR `0054`, „Schalter und Zustände“; agenten-zugriff/55, Kriterien 5 und 7, und 56, Kriterium 3. Vorschlag: die Wörter des Zustands und der neue Grund `connection-reset`, auch für einen Aufruf, der das Tor schon erreicht hat (`server-disabled` heißt weiter: nichts lief) |
| P1-7 Plan, Tickets und ADRs auf altem Stand | teils | Tickets 49, 51 bis 53 und 55 bis 61 berichtigt; ADR `0054` überarbeitet; im Plan A11, A24, die Zeile `device` und die Punkte darunter. **Offen:** einzelne Sätze im Plan (A2, A26, die Zeile der ADRs); welcher ADR E148 und E149 trägt. Vorschlag: `0054` die Seite des Tors, ADR `0053` Server, Kopplung und Adressen |
| P2-1 Grenzen ohne Zahl | teils | Teil 17; ADR `0054`, „Grenzwerte“; agenten-zugriff/55, Kriterium 4. **Offen:** Aufträge je Gerät und Zeit, Puffer für `missed`; „privat“ bleibt RFC 1918 |
| P2-2 Kein Protokoll der Handlungen; Entfernen nur bei laufendem Server | teils | Entfernen: agenten-zugriff/59, Kriterium 7. **Offen:** das Protokoll (Teil 16, agenten-zugriff/62) |
| P2-3 Regeln gegen Browser nur als Merkposten | erledigt | ADR `0054`, „Regeln gegen Browser“; agenten-zugriff/52, Kriterien 3 und 4, und 55, Kriterien 2 und 3 |
| P2-4 Umzug des Gerätebestands | teils | Verbleib der alten Datei: Teil 14; agenten-zugriff/59, Kriterium 5. **Offen:** Jedes Gerät koppelt einmal neu; das braucht die Bestätigung des Nutzers |
| P2-5 Zwei unbestimmte Fälle | offen | Abbruch der Verbindung: Vorschlag in ADR `0054` und agenten-zugriff/61, Kriterium 5 (der Aufruf läuft zu Ende, die Reservierung fällt mit dem Handler). Verworfene Tasten am Fenster: betrifft jeden automatischen Auftrag, nicht nur den vom Gerät (`src/shared/sessions/session-access.ts:418`), und gehört zu sessions/71; nicht entschieden |
| P2-6 Kompatibilität | teils | `localhost:<Port>` bleibt als `Host` erlaubt, Beispiele nennen `127.0.0.1` (ADR `0054`; agenten-zugriff/57, Kriterium 2). Kriterien je System: agenten-zugriff/55, Kriterium 8. **Offen:** Der Auftrag ins Terminal erkennt nur die Eingabe von Claude Code; agenten-zugriff/60, Kriterium 4, macht die Erkennung zu Daten je Anbieter, baut aber keinen weiteren |

**Stand nach Runde 18 (24. Dezember 2026).** Drei der offenen Punkte hat der Nutzer entschieden; die Zeilen oben nennen den Stand davor. P2-4: Jedes Gerät koppelt nach dem Umzug einmal neu (E187). P2-2: Handlungen eines Geräts stehen in einem eigenen Protokoll, nur mit Wirkung, nie mit Inhalt (E188, agenten-zugriff/62). P1-3: Ein fremder Wechsel des Zertifikats braucht die Bestätigung des Besitzers (E188, agenten-zugriff/63). `/projects` und `/offer` verlangen „Sessions starten“, und offene Freigaben sieht ein Gerät nur mit „Zusatzrechte“, wie Pull Request #358 es baut.

Nicht gelesen für diese Nachführung: die Handyseite von #358 (`src/renderer/src/phone/`), `src/main/remote-control/` außer `terminal.ts`, `native-chat.ts`, `shares.ts` und den ersten Zeilen von `session-start.ts` und `starts.ts`, alle Tests, Pull Request #351. Nichts ist ausgeführt.
